// Starts an M-Pesa STK Push for an order the signed-in customer has already
// placed (via the place_order database function). The amount is read from the
// order, never from the browser.
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { Buffer } from 'https://deno.land/std@0.177.0/node/buffer.ts';
import { corsHeaders, getCaller, json, mpesaBaseUrl, serviceClient } from '../_shared/common.ts';

function formatPhone(raw: string): string {
  let p = String(raw ?? '').replace(/[\s-]/g, '').replace(/^\+/, '');
  if (p.startsWith('0')) p = '254' + p.slice(1);
  return p;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);

  const db = serviceClient();

  try {
    const user = await getCaller(req, db);
    if (!user) return json({ error: 'Please sign in to pay' }, 401);

    let payload: { orderRef?: string; phoneNumber?: string };
    try {
      payload = await req.json();
    } catch {
      return json({ error: 'Invalid request' }, 400);
    }

    const phone = formatPhone(payload.phoneNumber ?? '');
    const orderRef = String(payload.orderRef ?? '');
    if (!orderRef) return json({ error: 'Missing order reference' }, 400);
    if (!/^254[17]\d{8}$/.test(phone)) return json({ error: 'Invalid M-Pesa phone number' }, 400);

    // The order must be this customer's own and still waiting for payment.
    const { data: order, error: orderError } = await db
      .from('orders')
      .select('id, order_ref, user_id, total_amount, status, payment_status, payment_method')
      .eq('order_ref', orderRef)
      .eq('user_id', user.id)
      .maybeSingle();
    if (orderError) {
      console.error('Order lookup error:', orderError);
      return json({ error: 'Could not load your order' }, 500);
    }
    if (!order) return json({ error: 'Order not found' }, 404);
    if (order.payment_method !== 'mpesa' || order.status !== 'pending' ||
        !['pending', 'failed', 'cancelled'].includes(order.payment_status)) {
      return json({ error: 'This order cannot be paid any more' }, 409);
    }

    // Do not send a second prompt while the first is still fresh.
    const since = new Date(Date.now() - 90_000).toISOString();
    const { data: recent } = await db
      .from('mpesa_transactions')
      .select('id')
      .eq('order_id', order.order_ref)
      .eq('status', 'pending')
      .gte('created_at', since)
      .limit(1);
    if (recent && recent.length > 0) {
      return json({ error: 'A payment request was just sent. Check your phone, or wait a minute and try again.' }, 409);
    }

    const amount = Math.round(Number(order.total_amount));
    if (!(amount >= 1)) return json({ error: 'Invalid order amount' }, 400);

    const key = Deno.env.get('MPESA_CONSUMER_KEY');
    const secret = Deno.env.get('MPESA_CONSUMER_SECRET');
    const shortcode = Deno.env.get('MPESA_SHORTCODE');
    const passkey = Deno.env.get('MPESA_PASSKEY');
    const callbackUrl = Deno.env.get('MPESA_CALLBACK_URL');
    const missing = Object.entries({
      MPESA_CONSUMER_KEY: key, MPESA_CONSUMER_SECRET: secret, MPESA_SHORTCODE: shortcode,
      MPESA_PASSKEY: passkey, MPESA_CALLBACK_URL: callbackUrl,
    }).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length > 0) {
      console.error('Missing secrets:', missing.join(', '));
      return json({ error: 'Payments are not set up yet. Please contact the shop.' }, 500);
    }

    const base = mpesaBaseUrl();

    // 1. Access token
    const authString = Buffer.from(`${key}:${secret}`).toString('base64');
    const tokenRes = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${authString}` },
    });
    if (!tokenRes.ok) {
      console.error('Safaricom token error:', tokenRes.status, await tokenRes.text());
      return json({ error: 'Could not reach M-Pesa. Please try again.' }, 502);
    }
    let accessToken: string | undefined;
    try {
      accessToken = (await tokenRes.json()).access_token;
    } catch {
      console.error('Unreadable Safaricom token response');
    }
    if (!accessToken) return json({ error: 'Could not reach M-Pesa. Please try again.' }, 502);

    // 2. STK Push
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');
    const pushRes = await fetch(`${base}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: Deno.env.get('MPESA_TRANSACTION_TYPE') || 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: phone,
        // Buy Goods: BusinessShortCode is the store/head-office number Safaricom issues for the API,
        // PartyB is the till customers pay to. Paybill and sandbox: same number, so leave unset.
        PartyB: Deno.env.get('MPESA_PARTY_B') || shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        // Safaricom limits these to 12 and 13 characters. Payments are matched by
        // CheckoutRequestID, so the order ref is not needed here.
        AccountReference: Deno.env.get('MPESA_ACCOUNT_REFERENCE') || 'Kitchenwish',
        TransactionDesc: Deno.env.get('MPESA_TRANSACTION_DESC') || 'Order payment',
      }),
    });
    const pushText = await pushRes.text();
    let push: any;
    try {
      push = JSON.parse(pushText);
    } catch {
      console.error('Unreadable Safaricom STK response:', pushText);
      push = { ResponseCode: '999', ResponseDescription: 'Empty response from Safaricom' };
    }
    if (push.ResponseCode !== '0') {
      console.error('STK push rejected:', push.ResponseCode, push.ResponseDescription);
      return json({ error: 'M-Pesa could not send the request. Check the number and try again.' }, 502);
    }

    // 3. Record the transaction so the callback can find the order.
    const { error: insertError } = await db.from('mpesa_transactions').insert({
      checkout_request_id: push.CheckoutRequestID,
      merchant_request_id: push.MerchantRequestID,
      phone_number: phone,
      amount,
      order_id: order.order_ref,
      user_id: user.id,
      status: 'pending',
      result_code: 0,
      result_desc: push.ResponseDescription,
    });
    if (insertError) {
      console.error('Transaction insert error:', insertError);
      return json({ error: 'The request was sent but could not be saved. Please contact the shop before paying again.' }, 500);
    }

    // A retry after a failed attempt makes the order payable again.
    if (order.payment_status !== 'pending') {
      await db.from('orders').update({ payment_status: 'pending' }).eq('id', order.id);
    }

    return json({
      success: true,
      message: 'STK Push initiated successfully',
      checkoutRequestId: push.CheckoutRequestID,
    });
  } catch (error) {
    console.error('Edge Function Error:', error);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});

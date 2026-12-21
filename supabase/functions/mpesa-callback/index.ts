// Receives Safaricom's payment result. Safaricom sends no login, so the URL
// carries a secret (MPESA_CALLBACK_SECRET) that must match, and the payment is
// only accepted for a transaction we started ourselves.
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { serviceClient } from '../_shared/common.ts';
import { notifyOrder } from '../_shared/notify.ts';

// Safaricom wants HTTP 200 with this body whatever happens.
const ack = () =>
  new Response(JSON.stringify({ ResultCode: 0, ResultDesc: 'Accepted' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const expected = Deno.env.get('MPESA_CALLBACK_SECRET');
  const given = new URL(req.url).searchParams.get('secret');
  if (!expected || given !== expected) {
    console.error('Callback rejected: missing or wrong secret');
    return new Response('Forbidden', { status: 403 });
  }

  const db = serviceClient();

  try {
    const payload = await req.json().catch(() => null);
    const stk = payload?.Body?.stkCallback;
    if (!stk?.CheckoutRequestID) {
      console.error('Callback ignored: no stkCallback in body');
      return ack();
    }

    const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stk;

    let receipt: string | null = null;
    let paidAmount: number | null = null;
    for (const item of CallbackMetadata?.Item ?? []) {
      if (item.Name === 'MpesaReceiptNumber') receipt = String(item.Value);
      if (item.Name === 'Amount') paidAmount = Number(item.Value);
    }

    const { data: tx, error: txError } = await db
      .from('mpesa_transactions')
      .select('id, status, order_id')
      .eq('checkout_request_id', CheckoutRequestID)
      .maybeSingle();
    if (txError) {
      console.error('Transaction lookup error:', txError);
      return ack();
    }
    if (!tx) {
      console.error('Callback for unknown transaction:', CheckoutRequestID);
      return ack();
    }
    if (tx.status !== 'pending') return ack(); // already processed

    const succeeded = Number(ResultCode) === 0;
    const cancelled = Number(ResultCode) === 1032; // customer dismissed the prompt

    const { error: updateError } = await db
      .from('mpesa_transactions')
      .update({
        status: succeeded ? 'completed' : cancelled ? 'cancelled' : 'failed',
        mpesa_receipt_number: receipt,
        result_code: Number(ResultCode),
        result_desc: ResultDesc,
      })
      .eq('id', tx.id);
    if (updateError) console.error('Transaction update error:', updateError);

    if (tx.order_id) {
      if (succeeded) {
        const { data, error } = await db.rpc('confirm_order_payment', {
          p_order_ref: tx.order_id,
          p_receipt: receipt,
          p_amount: paidAmount,
        });
        if (error) console.error('confirm_order_payment failed:', error);
        else {
          console.log('confirm_order_payment:', tx.order_id, data);
          try { await notifyOrder(db, tx.order_id, 'paid'); } catch (e) { console.error('notify failed:', e); }
        }
      } else {
        const { error } = await db.rpc('fail_order_payment', {
          p_order_ref: tx.order_id,
          p_cancelled: cancelled,
        });
        if (error) console.error('fail_order_payment failed:', error);
      }
    }
    return ack();
  } catch (error) {
    console.error('Callback error:', error);
    return ack();
  }
});

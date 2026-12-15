// Lets the signed-in customer read the state of their own payment.
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { corsHeaders, getCaller, json, serviceClient } from '../_shared/common.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);

  const db = serviceClient();
  try {
    const user = await getCaller(req, db);
    if (!user) return json({ error: 'Please sign in' }, 401);

    const body = await req.json().catch(() => ({}));
    const checkoutRequestId = String(body?.checkoutRequestId ?? '');
    if (!checkoutRequestId) return json({ error: 'Missing checkoutRequestId' }, 400);

    const { data, error } = await db
      .from('mpesa_transactions')
      .select('status, mpesa_receipt_number, amount, result_code, result_desc')
      .eq('checkout_request_id', checkoutRequestId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) {
      console.error('Status query error:', error);
      return json({ error: 'Failed to retrieve transaction status' }, 500);
    }
    if (!data) return json({ error: 'Transaction not found' }, 404);

    return json({
      success: true,
      status: data.status,
      mpesaReceiptNumber: data.mpesa_receipt_number,
      amount: data.amount,
      resultCode: data.result_code,
      resultDesc: data.result_desc,
    });
  } catch (error) {
    console.error('Edge Function Error:', error);
    return json({ error: 'Something went wrong' }, 500);
  }
});

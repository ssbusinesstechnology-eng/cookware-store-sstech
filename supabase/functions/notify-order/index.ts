// Called by the website to send order messages.
//  placed:  only the customer who owns the order
//  processing/shipped/delivered/cancelled: staff only
//  paid:    sent by mpesa-callback on the server, not accepted from browsers
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.86.0';
import { corsHeaders, getCaller, json, serviceClient } from '../_shared/common.ts';
import { NOTIFY_EVENTS, notifyOrder, type NotifyEvent } from '../_shared/notify.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const db = serviceClient();
  const caller = await getCaller(req, db);
  if (!caller) return json({ error: 'Please sign in' }, 401);

  const body = await req.json().catch(() => ({}));
  const orderRef = String(body?.orderRef ?? '');
  const event = String(body?.event ?? '') as NotifyEvent;
  if (!orderRef || !NOTIFY_EVENTS.includes(event) || event === 'paid') return json({ error: 'Bad request' }, 400);

  if (event === 'placed') {
    const { data: order } = await db.from('orders').select('user_id').eq('order_ref', orderRef).maybeSingle();
    if (!order || order.user_id !== caller.id) return json({ error: 'Not your order' }, 403);
  } else {
    const userClient = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
      auth: { persistSession: false },
    });
    const { data: isStaff } = await userClient.rpc('is_staff');
    if (isStaff !== true) return json({ error: 'Staff only' }, 403);
  }

  const result = await notifyOrder(db, orderRef, event);
  return json({ success: true, ...result });
});

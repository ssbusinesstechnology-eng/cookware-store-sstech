// Sends order messages by email (Resend) and SMS (Africa's Talking).
// Each channel is skipped quietly when its secrets are not set, and every
// message is logged in order_notifications so it is never sent twice.
import type { serviceClient } from './common.ts';

type Db = ReturnType<typeof serviceClient>;

const SITE_URL = () => (Deno.env.get('SITE_URL') ?? 'https://cookware-store-sstech.vercel.app').replace(/\/+$/, '');
const money = (n: number) => `Ksh ${Math.round(Number(n)).toLocaleString('en-KE')}`;

export const NOTIFY_EVENTS = ['placed', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
export type NotifyEvent = typeof NOTIFY_EVENTS[number];

function customerText(event: NotifyEvent, o: { name: string; ref: string; total: number }) {
  const first = o.name.split(' ')[0] || 'there';
  const track = `${SITE_URL()}/track`;
  switch (event) {
    case 'placed':
      return { subject: `We received your order ${o.ref}`, body: `Hi ${first}, we received your order ${o.ref} (${money(o.total)}). Enter your M-Pesa PIN on the prompt to confirm it. Track it: ${track}` };
    case 'paid':
      return { subject: `Payment received for ${o.ref}`, body: `Hi ${first}, we received your M-Pesa payment of ${money(o.total)} for order ${o.ref}. Thank you. We will prepare it now. Track it: ${track}` };
    case 'processing':
      return { subject: `We are preparing ${o.ref}`, body: `Hi ${first}, we are preparing your order ${o.ref}. Track it: ${track}` };
    case 'shipped':
      return { subject: `Your order ${o.ref} is on the way`, body: `Hi ${first}, your order ${o.ref} is on its way to you. Track it: ${track}` };
    case 'delivered':
      return { subject: `Your order ${o.ref} was delivered`, body: `Hi ${first}, your order ${o.ref} has been delivered. Thank you for shopping with Advenco Kitchenware. Questions? Call or WhatsApp 0726 380 266.` };
    case 'cancelled':
      return { subject: `Your order ${o.ref} was cancelled`, body: `Hi ${first}, your order ${o.ref} was cancelled. If you did not expect this, call or WhatsApp 0726 380 266.` };
  }
}

async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key || !to) return false;
  const from = Deno.env.get('NOTIFY_FROM_EMAIL') ?? 'Advenco Kitchenware <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  if (!res.ok) console.error('Email failed:', res.status, await res.text());
  return res.ok;
}

function toE164(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.startsWith('254')) return `+${d}`;
  if (d.startsWith('0')) return `+254${d.slice(1)}`;
  return `+254${d}`;
}

async function sendSms(phone: string, message: string): Promise<boolean> {
  const username = Deno.env.get('AT_USERNAME');
  const apiKey = Deno.env.get('AT_API_KEY');
  if (!username || !apiKey || !phone) return false;
  const sandbox = Deno.env.get('AT_SANDBOX') === 'true';
  const body = new URLSearchParams({ username, to: toE164(phone), message });
  const sender = Deno.env.get('AT_SENDER_ID');
  if (sender) body.set('from', sender);
  const res = await fetch(
    `https://api${sandbox ? '.sandbox' : ''}.africastalking.com/version1/messaging`,
    { method: 'POST', headers: { apiKey, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body },
  );
  if (!res.ok) console.error('SMS failed:', res.status, await res.text());
  return res.ok;
}

export async function notifyOrder(db: Db, orderRef: string, event: NotifyEvent) {
  const { data: order, error } = await db
    .from('orders')
    .select('id, order_ref, user_id, customer_name, customer_email, customer_phone, total_amount, delivery_address')
    .eq('order_ref', orderRef)
    .maybeSingle();
  if (error || !order) return { sent: [], skipped: 'order not found' };

  // Claim the message first so two quick calls cannot both send it.
  const { error: claimError } = await db.from('order_notifications').insert({ order_id: order.id, event });
  if (claimError) return { sent: [], skipped: 'already sent' };

  let email = order.customer_email as string | null;
  if (!email && order.user_id) {
    const { data } = await db.auth.admin.getUserById(order.user_id);
    email = data?.user?.email ?? null;
  }

  const text = customerText(event, { name: order.customer_name, ref: order.order_ref, total: Number(order.total_amount) })!;
  const sent: string[] = [];
  if (email && await sendEmail(email, text.subject, text.body)) sent.push('email');
  if (await sendSms(order.customer_phone, text.body)) sent.push('sms');

  // Tell the shop when a paid order arrives.
  if (event === 'paid') {
    const { data: items } = await db.from('order_items').select('product_name, quantity').eq('order_id', order.id);
    const list = (items ?? []).map((i: { product_name: string; quantity: number }) => `${i.quantity} x ${i.product_name}`).join(', ');
    const ownerMsg = `New paid order ${order.order_ref}: ${money(Number(order.total_amount))}. ${list}. ${order.customer_name}, ${order.customer_phone}. Deliver to: ${order.delivery_address}`;
    const ownerEmail = Deno.env.get('OWNER_EMAIL');
    const ownerPhone = Deno.env.get('OWNER_PHONE');
    if (ownerEmail && await sendEmail(ownerEmail, `New paid order ${order.order_ref}`, ownerMsg)) sent.push('owner-email');
    if (ownerPhone && await sendSms(ownerPhone, ownerMsg.slice(0, 300))) sent.push('owner-sms');
  }

  await db.from('order_notifications').update({ channels: sent }).eq('order_id', order.id).eq('event', event);
  return { sent };
}

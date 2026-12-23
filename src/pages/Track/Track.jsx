import { useState } from 'react';
import { Check } from 'lucide-react';
import { supabase } from '../../utils/supabaseClient';
import { useCurrency } from '../../context/CurrencyContext';
import { usePageMeta } from '../../utils/usePageMeta';
import { business, whatsappLink } from '../../config/business';
import './Track.css';

const STEPS = [
  ['placed', 'Order placed'],
  ['paid', 'Payment received'],
  ['processing', 'Being prepared'],
  ['shipped', 'On the way'],
  ['delivered', 'Delivered'],
];

function stepIndex(o) {
  if (o.status === 'delivered') return 4;
  if (o.status === 'shipped') return 3;
  if (o.status === 'processing') return 2;
  if (o.payment_status === 'paid') return 1;
  return 0;
}

export function Track() {
  usePageMeta({ title: 'Track your order', description: 'Check the status of your Advenco Kitchenware order with your order number and phone number.' });
  const { formatPrice } = useCurrency();
  const [ref, setRef] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState({ status: 'idle', order: null, error: '' });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'loading', order: null, error: '' });
    const { data, error } = await supabase.rpc('track_order', { p_ref: ref.trim(), p_phone: phone.trim() });
    if (error) { setState({ status: 'idle', order: null, error: 'Something went wrong. Please try again.' }); return; }
    const order = Array.isArray(data) ? data[0] : data;
    if (!order) {
      setState({ status: 'idle', order: null, error: 'We could not find that order. Check the order number and the phone number you used at checkout.' });
      return;
    }
    setState({ status: 'done', order, error: '' });
  };

  const o = state.order;
  const cancelled = o && (o.status === 'cancelled' || o.payment_status === 'failed' || o.payment_status === 'cancelled');
  const idx = o ? stepIndex(o) : 0;

  return (
    <div className="page">
      <header className="page-head">
        <h1>Track your order</h1>
        <p>Enter the order number from your message or Order History, and the phone number you used at checkout.</p>
      </header>

      <form className="track-form" onSubmit={submit}>
        <label>Order number
          <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="ORD-241219-A1B2C3" required autoCapitalize="characters" />
        </label>
        <label>Phone number
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="0712 345 678" required />
        </label>
        {state.error && <p className="track-error" role="alert">{state.error}</p>}
        <button className="page-cta track-btn" type="submit" disabled={state.status === 'loading'}>
          {state.status === 'loading' ? 'Looking' : 'Track order'}
        </button>
      </form>

      {o && (
        <section className="track-result" aria-live="polite">
          <h2>{o.order_ref}</h2>
          <p className="track-meta">{new Date(o.created_at).toLocaleDateString('en-KE', { dateStyle: 'long' })} · {formatPrice(o.total_amount)}</p>
          {cancelled ? (
            <p className="track-error">
              This order was {o.status === 'cancelled' ? 'cancelled' : 'not paid'}. If that is unexpected,{' '}
              <a href={whatsappLink(`Hello Advenco Kitchenware, I need help with order ${o.order_ref}.`)} target="_blank" rel="noopener noreferrer">message us</a>.
            </p>
          ) : (
            <ol className="track-steps">
              {STEPS.map(([key, label], i) => (
                <li key={key} className={i < idx ? 'done' : i === idx ? 'current' : ''}>
                  <span className="track-dot">{i <= idx && <Check size={14} />}</span>
                  {label}
                </li>
              ))}
            </ol>
          )}
          <ul className="track-items">
            {(o.items || []).map((i, n) => <li key={n}>{i.quantity} x {i.name}</li>)}
          </ul>
          <p className="track-meta">Questions? Call {business.phoneDisplay}.</p>
        </section>
      )}
    </div>
  );
}

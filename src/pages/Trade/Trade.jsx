import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, X, MessageCircle } from 'lucide-react';
import { useQuote } from '../../context/QuoteContext';
import { supabase } from '../../utils/supabaseClient';
import { business, whatsappLink } from '../../config/business';
import { usePageMeta } from '../../utils/usePageMeta';
import './Trade.css';

const empty = { name: '', business_name: '', phone: '', email: '', message: '', website: '' };

export function Trade() {
  usePageMeta({
    title: 'Trade and bulk orders',
    description: 'Hotels, restaurants and caterers: list what you need and get a quote from Advenco Kitchenware, Nairobi.',
  });
  const { items, setQuantity, remove, clear } = useQuote();
  const [form, setForm] = useState(empty);
  const [state, setState] = useState({ status: 'idle', error: '' });
  const [sentItems, setSentItems] = useState([]);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.website) return; // hidden field: only bots fill it
    const phone = form.phone.replace(/[^\d+]/g, '');
    if (phone.replace(/\D/g, '').length < 9) {
      setState({ status: 'idle', error: 'Enter a phone number we can reach, for example 0712 345 678.' });
      return;
    }
    if (items.length === 0 && form.message.trim().length < 10) {
      setState({ status: 'idle', error: 'Add products to your list, or tell us what you need in the message.' });
      return;
    }
    setState({ status: 'sending', error: '' });
    const { error } = await supabase.from('leads').insert({
      kind: 'quote',
      name: form.name.trim(),
      business_name: form.business_name.trim() || null,
      phone,
      email: form.email.trim() || null,
      message: form.message.trim() || null,
      items: items.map(i => ({ id: i.id, name: i.name, quantity: i.quantity })),
    });
    if (error) {
      setState({ status: 'idle', error: 'We could not send your request. Please try again, or message us on WhatsApp.' });
      return;
    }
    setSentItems(items);
    clear();
    setState({ status: 'done', error: '' });
  };

  if (state.status === 'done') {
    const text = `Hello Advenco Kitchenware, I just sent a quote request${form.business_name ? ` for ${form.business_name}` : ''}. `
      + (sentItems.length ? `Items: ${sentItems.map(i => `${i.quantity} x ${i.name}`).join(', ')}.` : '');
    return (
      <div className="page trade-done">
        <header className="page-head">
          <h1>Request received</h1>
          <p>Thank you, {form.name.split(' ')[0]}. We will call or message you on {form.phone} with your quote, usually the same working day.</p>
        </header>
        <a className="page-cta" href={whatsappLink(text)} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={18} />&nbsp;Message us on WhatsApp
        </a>
        <p className="trade-note"><Link to="/">Back to shop</Link></p>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Trade desk</h1>
        <p>
          For hotels, restaurants, caterers, events and offices. List what you need and how many,
          and we will send you a price for the whole order.
        </p>
      </header>

      <div className="trade-layout">
        <section className="trade-list" aria-labelledby="trade-items">
          <h2 id="trade-items">Your list</h2>
          {items.length === 0 ? (
            <p className="trade-empty">
              Nothing here yet. Open any product and choose <strong>Add to trade list</strong>, or just describe what you need in the message.
              <br /><Link to="/#shop" className="page-link">Browse products</Link>
            </p>
          ) : (
            <ul>
              {items.map(i => (
                <li key={i.id}>
                  {i.image_url && <img src={i.image_url} alt="" width="56" height="56" loading="lazy" />}
                  <span className="trade-item-name">{i.name}</span>
                  <span className="trade-qty">
                    <button type="button" onClick={() => setQuantity(i.id, i.quantity - 1)} aria-label={`Fewer ${i.name}`} disabled={i.quantity <= 1}><Minus size={14} /></button>
                    <input type="number" min="1" max="9999" value={i.quantity} onChange={(e) => setQuantity(i.id, e.target.value)} aria-label={`Quantity of ${i.name}`} />
                    <button type="button" onClick={() => setQuantity(i.id, i.quantity + 1)} aria-label={`More ${i.name}`}><Plus size={14} /></button>
                  </span>
                  <button type="button" className="trade-remove" onClick={() => remove(i.id)} aria-label={`Remove ${i.name}`}><X size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form className="trade-form" onSubmit={submit} noValidate>
          <h2>Your details</h2>
          <label>Your name
            <input required minLength={2} maxLength={120} value={form.name} onChange={set('name')} autoComplete="name" />
          </label>
          <label>Business name <span>(optional)</span>
            <input maxLength={160} value={form.business_name} onChange={set('business_name')} autoComplete="organization" />
          </label>
          <label>Phone or WhatsApp number
            <input required type="tel" inputMode="tel" maxLength={20} value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="0712 345 678" />
          </label>
          <label>Email <span>(optional)</span>
            <input type="email" maxLength={160} value={form.email} onChange={set('email')} autoComplete="email" />
          </label>
          <label>Anything else we should know
            <textarea rows={4} maxLength={2000} value={form.message} onChange={set('message')} placeholder="Event date, delivery area, budget, items not listed" />
          </label>
          <input className="trade-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} name="website" />
          {state.error && <p className="trade-error" role="alert">{state.error}</p>}
          <button type="submit" className="page-cta trade-submit" disabled={state.status === 'sending' || !form.name.trim() || !form.phone.trim()}>
            {state.status === 'sending' ? 'Sending' : 'Request a quote'}
          </button>
          <p className="trade-note">Prefer to talk? Call {business.phoneDisplay} or <a href={whatsappLink('Hello Advenco Kitchenware, I would like a trade quote.')} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a>.</p>
        </form>
      </div>
    </div>
  );
}

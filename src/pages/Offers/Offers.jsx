import { Link } from 'react-router-dom';
import { business, whatsappLink } from '../../config/business';

export function Offers() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Offers</h1>
        <p>
          Prices on the site are our everyday prices. For larger orders and for hotels, restaurants and
          caterers, we agree a better price directly.
        </p>
      </header>

      <div className="info-grid three">
        <section className="info-card">
          <h2>Trade and bulk pricing</h2>
          <p>Ordering sets for a hotel, restaurant, event or gift run? Tell us what you need and how many, and we will quote you.</p>
        </section>
        <section className="info-card">
          <h2>Pay with M-Pesa</h2>
          <p>Checkout sends an M-Pesa prompt to your phone. Enter your PIN and your order is confirmed.</p>
        </section>
        <section className="info-card">
          <h2>Ask for today's deals</h2>
          <p>New stock and special prices are shared first with customers who message us. Say hello on WhatsApp.</p>
        </section>
      </div>

      <a
        className="page-cta"
        href={whatsappLink('Hello, I would like a quote or to know about current offers.')}
        target="_blank"
        rel="noopener noreferrer"
      >
        Ask on WhatsApp
      </a>
      <p className="page-head" style={{ marginTop: '1rem' }}>
        <span style={{ color: 'var(--muted)', fontSize: 14 }}>
          Or call {business.phoneDisplay}. <Link to="/" style={{ color: 'var(--pine)' }}>Back to shop</Link>
        </span>
      </p>
    </div>
  );
}

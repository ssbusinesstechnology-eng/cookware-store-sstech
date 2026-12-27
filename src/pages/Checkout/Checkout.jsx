import { useCart } from '../../context/CartContext';
import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { Smartphone, Loader } from 'lucide-react';
import {
  MpesaService,
  placeOrder,
  notifyOrder,
  getOrderPaymentStatus,
  validatePhoneNumber,
  formatCurrency,
} from '../../utils/paymentService';
import { supabase } from '../../utils/supabaseClient';
import { TillTag } from '../../components/TillTag/TillTag';
import './Checkout.css';

const POLL_EVERY_MS = 3000;
const GIVE_UP_AFTER_MS = 120000;

export function Checkout() {
  const navigate = useNavigate();
  const { cart, getTotalPrice, clearCart } = useCart();
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [step, setStep] = useState(1); // 1: delivery, 2: payment, 3: confirmed
  const [isProcessing, setIsProcessing] = useState(false);
  // 'idle' | 'waiting' (prompt sent, waiting for M-Pesa) | 'timeout' (no answer yet)
  const [phase, setPhase] = useState('idle');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({ name: '', phone: '', address: '', mpesaNumber: '' });
  const [order, setOrder] = useState(null); // { orderRef, total } once created on the server
  const [paidSummary, setPaidSummary] = useState(null);
  const pollStartedAt = useRef(0);

  // Customers must be signed in to order.
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (!session) {
        navigate('/login', { state: { from: '/checkout' } });
        return;
      }
      setUser(session.user);
      setFormData(prev => ({ ...prev, name: prev.name || session.user.user_metadata?.full_name || '' }));
      setCheckingSession(false);
    });
    return () => { active = false; };
  }, [navigate]);

  const cartTotal = getTotalPrice();
  const totalPrice = order ? order.total : cartTotal;

  // After the prompt is sent, watch the order until M-Pesa answers.
  useEffect(() => {
    if (phase !== 'waiting' || !order) return undefined;
    pollStartedAt.current = Date.now();
    const timer = setInterval(async () => {
      try {
        const status = await getOrderPaymentStatus(order.orderRef);
        if (status === 'paid') {
          clearInterval(timer);
          setPaidSummary({ ...order, address: formData.address, phone: formData.phone, name: formData.name });
          clearCart();
          setPhase('idle');
          setMessage({ type: '', text: '' });
          setStep(3);
        } else if (status === 'failed' || status === 'cancelled') {
          clearInterval(timer);
          setPhase('idle');
          setMessage({
            type: 'error',
            text: status === 'cancelled'
              ? 'The payment was cancelled on your phone. You can try again.'
              : 'The payment did not go through. You can try again.',
          });
        } else if (Date.now() - pollStartedAt.current > GIVE_UP_AFTER_MS) {
          clearInterval(timer);
          setPhase('timeout');
        }
      } catch (error) {
        console.error('Could not read order status:', error);
      }
    }, POLL_EVERY_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, order]);

  const validateDeliveryForm = () => {
    if (!formData.name.trim()) {
      setMessage({ type: 'error', text: 'Please enter your name' });
      return false;
    }
    if (!validatePhoneNumber(formData.phone)) {
      setMessage({ type: 'error', text: 'Please enter a valid phone number (e.g., 0712345678)' });
      return false;
    }
    if (formData.address.trim().length < 5) {
      setMessage({ type: 'error', text: 'Please enter your delivery address' });
      return false;
    }
    return true;
  };

  const handleContinueToPayment = () => {
    if (validateDeliveryForm()) {
      setMessage({ type: '', text: '' });
      setFormData(prev => ({ ...prev, mpesaNumber: prev.mpesaNumber || prev.phone }));
      setStep(2);
    }
  };

  const handleMpesaPayment = async () => {
    if (!validatePhoneNumber(formData.mpesaNumber)) {
      setMessage({ type: 'error', text: 'Please enter a valid M-Pesa phone number' });
      return;
    }

    setIsProcessing(true);
    setMessage({ type: '', text: '' });

    try {
      // 1. Create the order on the server (once). Prices come from the database.
      let current = order;
      if (!current) {
        const created = await placeOrder(cart, {
          name: formData.name,
          phone: formData.phone,
          address: formData.address,
        });
        current = { orderRef: created.orderRef, total: created.total };
        setOrder(current);
        notifyOrder(created.orderRef, 'placed');
        if (Math.round(created.total) !== Math.round(cartTotal)) {
          setMessage({
            type: 'info',
            text: `Some prices have changed. Your total is now ${formatCurrency(created.total)}. Press Pay to continue.`,
          });
          return;
        }
      }

      // 2. Send the M-Pesa prompt.
      const result = await MpesaService.initiateStkPush(formData.mpesaNumber, current.orderRef);
      if (result.success) {
        setMessage({ type: 'success', text: result.message });
        setPhase('waiting');
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCheckAgain = async () => {
    try {
      const status = await getOrderPaymentStatus(order.orderRef);
      if (status === 'paid') {
        setPaidSummary({ ...order, address: formData.address, phone: formData.phone, name: formData.name });
        clearCart();
        setPhase('idle');
        setMessage({ type: '', text: '' });
        setStep(3);
      } else {
        setMessage({ type: 'info', text: 'Still waiting for M-Pesa to confirm. Please check again in a minute.' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    }
  };

  if (checkingSession) {
    return <div className="checkout-container"><p>Loading…</p></div>;
  }

  if (cart.length === 0 && step !== 3) {
    return (
      <div className="checkout-container">
        <div className="empty-cart-message">
          <h2>Your cart is empty</h2>
          <p>Add some products before checking out</p>
          <Link to="/" className="btn-primary">Continue Shopping</Link>
        </div>
      </div>
    );
  }

  const waiting = phase === 'waiting';

  return (
    <div className="checkout-container">
      <div className="checkout-steps">
        <div className={`step ${step >= 1 ? 'active' : ''} ${step === 1 ? 'current' : ''}`}>
          <span>1</span>
          <p>Delivery</p>
        </div>
        <div className={`step ${step >= 2 ? 'active' : ''} ${step === 2 ? 'current' : ''}`}>
          <span>2</span>
          <p>Payment</p>
        </div>
        <div className={`step ${step >= 3 ? 'active' : ''} ${step === 3 ? 'current' : ''}`}>
          <span>3</span>
          <p>Confirm</p>
        </div>
      </div>

      <div className="checkout-content">
        {step === 1 && (
          <div className="checkout-form">
            <h2>Delivery Details</h2>
            {message.text && <div className={`message message-${message.type}`}>{message.text}</div>}

            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input type="email" value={user?.email || ''} readOnly disabled />
            </div>

            <div className="form-group">
              <label>Phone Number *</label>
              <input
                type="tel"
                placeholder="0712345678"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Delivery Address *</label>
              <textarea
                placeholder="Your complete delivery address"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                rows="4"
              />
            </div>

            <div className="form-actions">
              <Link to="/cart" className="btn-secondary">Back to Cart</Link>
              <button className="btn-primary" onClick={handleContinueToPayment}>
                Continue to Payment
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="payment-section">
            <h2>Pay with M-Pesa</h2>
            <p className="total-amount">Total: {formatCurrency(totalPrice)}</p>
            <p><small>Delivery is free.</small></p>

            <div className="payment-methods">
              <div className="payment-method selected">
                <div className="method-icon">
                  <Smartphone size={32} color="#07a41e" />
                </div>
                <div className="method-info">
                  <h3>M-Pesa</h3>
                  <p>Payment prompt sent to your phone</p>
                </div>
              </div>
            </div>

            <div className="till-aside">
              <p>Paying in person or by phone at the shop? Use our till.</p>
              <TillTag variant="inline" />
            </div>

            <div className="mpesa-payment">
              <div className="form-group">
                <label>M-Pesa Phone Number *</label>
                <input
                  type="tel"
                  placeholder="0712345678"
                  value={formData.mpesaNumber}
                  onChange={e => setFormData({ ...formData, mpesaNumber: e.target.value })}
                  disabled={isProcessing || waiting}
                />
                <small>Enter your M-Pesa PIN on your phone when the prompt appears.</small>
              </div>
            </div>

            {message.text && (
              <div className={`message message-${message.type}`}>{message.text}</div>
            )}

            {waiting && (
              <div className="message message-info">
                <Loader size={16} style={{ display: 'inline', marginRight: '8px' }} />
                Waiting for M-Pesa to confirm your payment. Please don't close this page.
              </div>
            )}

            {phase === 'timeout' && (
              <div className="message message-info">
                We haven't received M-Pesa's confirmation yet. If money left your account, please
                don't pay again: your order will update shortly and appear in your profile.
                <div style={{ marginTop: '8px' }}>
                  <button className="btn-secondary" onClick={handleCheckAgain}>Check again</button>
                </div>
              </div>
            )}

            <div className="payment-actions">
              {!order && (
                <button className="btn-secondary" onClick={() => setStep(1)} disabled={isProcessing}>
                  Back
                </button>
              )}
              <button
                className="btn-primary"
                aria-busy={isProcessing}
                onClick={handleMpesaPayment}
                disabled={isProcessing || waiting}
              >
                {isProcessing ? (
                  <>
                    <Loader size={16} style={{ display: 'inline', marginRight: '8px' }} />
                    Processing...
                  </>
                ) : phase === 'timeout' || (order && message.type === 'error') ? (
                  'Send payment request again'
                ) : (
                  `Pay ${formatCurrency(totalPrice)}`
                )}
              </button>
            </div>
          </div>
        )}

        {step === 3 && paidSummary && (
          <div className="order-confirmation">
            <div className="success-icon">✓</div>
            <h2>Payment received. Thank you!</h2>
            <p className="customer-name">Thank you, {paidSummary.name.split(' ')[0]}!</p>
            <p>Your order has been placed successfully.</p>

            <div className="order-details">
              <div className="detail-row">
                <span>Order Reference:</span>
                <strong>{paidSummary.orderRef}</strong>
              </div>
              <div className="detail-row">
                <span>Total Paid:</span>
                <strong>{formatCurrency(paidSummary.total)}</strong>
              </div>
              <div className="detail-row">
                <span>Delivery Address:</span>
                <strong>{paidSummary.address}</strong>
              </div>
              <div className="detail-row">
                <span>Contact:</span>
                <strong>{paidSummary.phone}</strong>
              </div>
            </div>

            <div className="next-steps">
              <h3>What's Next?</h3>
              <ul>
                <li>✓ We'll contact you on {paidSummary.phone} to arrange delivery</li>
                <li>✓ You can follow this order under Profile → Order History</li>
              </ul>
            </div>

            <Link to="/" className="btn-primary">Continue Shopping</Link>
          </div>
        )}
      </div>

      {step !== 3 && (
        <aside className="order-summary">
          <h3>Order Summary</h3>
          <div className="summary-items">
            {cart.map(item => (
              <div key={item.id} className="summary-item">
                <span>{item.name} × {item.quantity}</span>
                <span>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="summary-total">
            <span>Total:</span>
            <strong>{formatCurrency(totalPrice)}</strong>
          </div>
        </aside>
      )}
    </div>
  );
}

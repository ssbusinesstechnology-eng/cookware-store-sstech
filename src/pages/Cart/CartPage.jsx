import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { Link } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingCart, ArrowLeft } from 'lucide-react';
import { whatsappLink } from '../../config/business';
import './CartPage.css';

export function CartPage() {
  const { cart, updateQuantity, removeFromCart, getTotalPrice, getTotalItems } = useCart();
  const { formatPrice } = useCurrency();

  if (cart.length === 0) {
    return (
      <div className="empty-cart-container">
        <ShoppingCart size={48} />
        <h2>Your cart is empty</h2>
        <p>Add some products to get started!</p>
        <Link to="/" className="shop-btn">
          <ArrowLeft size={20} /> Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="cart-container">
      <h1>Your cart ({getTotalItems()} {getTotalItems() === 1 ? 'item' : 'items'})</h1>
      
      <div className="cart-content">
        <div className="cart-items">
          {cart.map(item => (
            <div key={item.id} className="cart-item">
              <img src={item.image_url} alt={item.name} className="item-image" />
              
              <div className="item-details">
                <h3>{item.name}</h3>
                <p className="item-price">{formatPrice(item.price)}</p>
              </div>
              
              <div className="quantity-controls">
                <button onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label="Decrease quantity">
                  <Minus size={16} />
                </button>
                <span>{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  disabled={item.stock_quantity > 0 && item.quantity >= item.stock_quantity}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
              
              <div className="item-total">
                {formatPrice(item.price * item.quantity)}
              </div>
              
              <button 
                className="remove-btn"
                onClick={() => removeFromCart(item.id)}
                aria-label="Remove item"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>

        <div className="cart-summary">
          <h2>Order Summary</h2>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatPrice(getTotalPrice())}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>Free</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>{formatPrice(getTotalPrice())}</span>
          </div>
          
          <Link to="/checkout" className="checkout-btn">
            Proceed to Checkout
          </Link>
          
          <a
            className="continue-shopping"
            href={whatsappLink(`Hello Advenco Kitchenware, I would like to order:\n${cart.map(i => `${i.quantity} x ${i.name}`).join('\n')}\nTotal: ${formatPrice(getTotalPrice())}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Order on WhatsApp instead
          </a>

          <Link to="/" className="continue-shopping">
            <ArrowLeft size={16} /> Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
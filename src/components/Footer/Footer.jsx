import { Link } from 'react-router-dom';
import { 
  Phone, Mail, MapPin, Instagram, Youtube, MessageCircle, Shield, 
  Truck, RefreshCw, Star, Heart, Clock, Headphones, Info, FileText
  , Package
} from 'lucide-react';
import { business, whatsappLink } from '../../config/business';
import { TillTag } from '../TillTag/TillTag';
import './Footer.css';

export function Footer() {
  return (
    <>
      <footer className="footer">
        <div className="footer-main">
          <div className="container">
            {/* Trust Signals Section */}
            

            {/* Footer Content */}
            <div className="footer-content">
              {/* Brand Section */}
              <div className="footer-section brand-section">
                <Link to="/" className="footer-logo">
                  <img 
                    src="/Image/advenco-logo-white.png" 
                    alt="Advenco Kitchenware" 
                    className="footer-logo-img"
                    onError={(e) => e.src = '/placeholders/logo-placeholder.svg'}
                  />
                </Link>
                <p className="tagline">{business.tagline}</p>
                <p className="address">
                  <MapPin size={16} />
                  <span>{business.address}</span>
                </p>
              </div>

              {/* Customer Service with Working Links */}
              <div className="footer-section">
                <h3>Customer Service</h3>
                <ul>
                  <li>
                    <Link to="/shipping">
                      <Truck size={16} />
                      <span>Shipping & Delivery</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/returns">
                      <RefreshCw size={16} />
                      <span>Returns Policy</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/warranty">
                      <Shield size={16} />
                      <span>Warranty & Support</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/track">
                      <Truck size={16} />
                      <span>Track your order</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/trade">
                      <Package size={16} />
                      <span>Trade & bulk orders</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/faq">
                      <Headphones size={16} />
                      <span>FAQ & Help</span>
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Resources with Correct Social Links */}
              <div className="footer-section">
                <h3>Resources</h3>
                <ul>
                  <li>
                    <a href="https://instagram.com/kitchen_wish" target="_blank" rel="noopener noreferrer">
                      <Instagram size={16} />
                      <span>Instagram: @kitchen_wish</span>
                    </a>
                  </li>
                  <li>
                    <a href="https://youtube.com/@cookwarekichenwish" target="_blank" rel="noopener noreferrer">
                      <Youtube size={16} />
                      <span>YouTube: cookwarekichenwish</span>
                    </a>
                  </li>
                  <li>
                    <Link to="/care-tips">
                      <Heart size={16} />
                      <span>Care Tips & Guides</span>
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Contact with Correct Info */}
              <div className="footer-section">
                <h3>Contact Us</h3>
                <ul className="contact-list">
                  <li>
                    <Phone size={16} />
                    <a href={business.phoneHref}>{business.phoneDisplay}</a>
                  </li>
                  <li>
                    <Mail size={16} />
                    <a href={`mailto:${business.email}`}>{business.email}</a>
                  </li>
                  <li>
                    <MessageCircle size={16} />
                    <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">WhatsApp: {business.phoneDisplay}</a>
                  </li>
                  <li>
                    <MapPin size={16} />
                    <span>{business.hours}</span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="footer-till">
              <TillTag variant="hanging" />
            </div>
          </div>
        </div>

        {/* Bottom Bar with Policy Links */}
        <div className="footer-bottom">
          <div className="container">
            <p>&copy; 2026 Advenco Kitchenware. Hotel supplies, kitchenware and decor. All rights reserved.</p>
            <div className="footer-links">
              <Link to="/returns">Returns</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* WhatsApp Float Button */}
      <a 
        href={whatsappLink('Hello Advenco Kitchenware, I need help choosing kitchenware')}
        target="_blank" 
        rel="noopener noreferrer" 
        className="whatsapp-float"
      >
        <MessageCircle size={24} />
        <span>Chat with Us</span>
      </a>
    </>
  );
}
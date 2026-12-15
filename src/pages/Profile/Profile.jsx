import { useState, useEffect } from "react";
import { supabase } from "../../utils/supabaseClient";
import { User, Package, MapPin, Heart, LogOut, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCurrency } from "../../context/CurrencyContext";
import "./Profile.css";

const emptyAddress = {
  full_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  postal_code: ''
};

export function Profile() {
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [addressMessage, setAddressMessage] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
      }
      setUser(session.user);
      
      // Fetch user data
      fetchOrders(session.user.id);
      fetchWishlist(session.user.id);
      fetchAddresses(session.user.id);
      setLoading(false);
    }
    getProfile();
  }, [navigate]);

  const fetchOrders = async (userId) => {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error) setOrders(data || []);
  };

  const fetchWishlist = async (userId) => {
    const { data, error } = await supabase
      .from('wishlist')
      .select('*, products(*)')
      .eq('user_id', userId);
    if (!error) setWishlist(data || []);
  };

  const fetchAddresses = async (userId) => {
    const { data, error } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', userId);
    if (!error) setAddresses(data || []);
  };

  const handleAddressChange = (e) => {
    setAddressForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddressMessage('');
    if (!addressForm.full_name.trim() || !addressForm.address_line1.trim() || !addressForm.city.trim()) {
      setAddressMessage('Please enter your name, address and city.');
      return;
    }
    setSavingAddress(true);
    const { error } = await supabase.from('user_addresses').insert([{
      user_id: user.id,
      full_name: addressForm.full_name.trim(),
      phone: addressForm.phone.trim() || null,
      address_line1: addressForm.address_line1.trim(),
      address_line2: addressForm.address_line2.trim() || null,
      city: addressForm.city.trim(),
      state: addressForm.state.trim() || null,
      postal_code: addressForm.postal_code.trim() || null,
      country: 'Kenya',
      is_default: addresses.length === 0
    }]);
    setSavingAddress(false);
    if (error) {
      setAddressMessage('Could not save the address: ' + error.message);
      return;
    }
    setAddressForm(emptyAddress);
    setShowAddressForm(false);
    fetchAddresses(user.id);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (loading) return <div className="loading-spinner">Loading profile...</div>;

  return (
    <div className="profile-page">
      <div className="profile-container">
        <aside className="profile-sidebar">
          <div className="user-info">
            <div className="user-avatar">
              <User size={40} />
            </div>
            <div className="user-details">
              <h3>{user?.user_metadata?.full_name || 'User'}</h3>
              <p>{user?.email}</p>
            </div>
          </div>

          <nav className="profile-nav">
            <button 
              className={activeTab === 'orders' ? 'active' : ''} 
              onClick={() => setActiveTab('orders')}
            >
              <Package size={20} /> Order History
            </button>
            <button 
              className={activeTab === 'wishlist' ? 'active' : ''} 
              onClick={() => setActiveTab('wishlist')}
            >
              <Heart size={20} /> Wishlist
            </button>
            <button 
              className={activeTab === 'addresses' ? 'active' : ''} 
              onClick={() => setActiveTab('addresses')}
            >
              <MapPin size={20} /> My Addresses
            </button>
            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={20} /> Logout
            </button>
          </nav>
        </aside>

        <main className="profile-content">
          {activeTab === 'orders' && (
            <div className="orders-section">
              <h2>Order History</h2>
              {orders.length === 0 ? (
                <div className="empty-state">
                  <Package size={48} />
                  <p>You haven't placed any orders yet.</p>
                  <button onClick={() => navigate('/')}>Start Shopping</button>
                </div>
              ) : (
                <div className="order-list">
                  {orders.map(order => (
                    <div key={order.id} className="order-card">
                      <div className="order-header">
                        <div>
                          <span className="order-id">Order #{order.id.slice(0, 8)}</span>
                          <span className="order-date">{new Date(order.created_at).toLocaleDateString()}</span>
                        </div>
                        <span className={`order-status ${order.status}`}>
                          {order.payment_status === 'paid' ? order.status : `${order.status} · payment ${order.payment_status}`}
                        </span>
                      </div>
                      <div className="order-items">
                        {order.order_items.map(item => (
                          <div key={item.id} className="order-item">
                            <img src={item.product_image_url || '/placeholders/image-placeholder.svg'} alt={item.product_name} />
                            <div className="item-info">
                              <h4>{item.product_name}</h4>
                              <p>Qty: {item.quantity}</p>
                            </div>
                            <span className="item-price">{formatPrice(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="order-footer">
                        <strong>Total: {formatPrice(order.total_amount)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="wishlist-section">
              <h2>My Wishlist</h2>
              {wishlist.length === 0 ? (
                <div className="empty-state">
                  <Heart size={48} />
                  <p>Your wishlist is empty.</p>
                  <button onClick={() => navigate('/')}>Explore Products</button>
                </div>
              ) : (
                <div className="wishlist-grid">
                  {wishlist.map(item => (
                    <div key={item.id} className="wishlist-card">
                      <img src={item.products.image_url} alt={item.products.name} />
                      <h4>{item.products.name}</h4>
                      <p>{formatPrice(item.products.price)}</p>
                      <button onClick={() => navigate(`/product/${item.products.id}`)}>View Product</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="addresses-section">
              <h2>My Addresses</h2>
              <div className="address-grid">
                {addresses.map(addr => (
                  <div key={addr.id} className={`address-card ${addr.is_default ? 'default' : ''}`}>
                    <h4>{addr.full_name}</h4>
                    <p>{addr.address_line1}</p>
                    {addr.address_line2 && <p>{addr.address_line2}</p>}
                    <p>{addr.city}, {addr.state} {addr.postal_code}</p>
                    <p>{addr.country}</p>
                    {addr.is_default && <span className="default-tag">Default</span>}
                  </div>
                ))}
                {showAddressForm ? (
                  <form className="address-form" onSubmit={handleSaveAddress}>
                    <h4>New address</h4>
                    <input name="full_name" placeholder="Full name" aria-label="Full name" value={addressForm.full_name} onChange={handleAddressChange} />
                    <input name="phone" placeholder="Phone (optional)" aria-label="Phone" value={addressForm.phone} onChange={handleAddressChange} />
                    <input name="address_line1" placeholder="Address line 1" aria-label="Address line 1" value={addressForm.address_line1} onChange={handleAddressChange} />
                    <input name="address_line2" placeholder="Address line 2 (optional)" aria-label="Address line 2" value={addressForm.address_line2} onChange={handleAddressChange} />
                    <input name="city" placeholder="Town / City" aria-label="Town or city" value={addressForm.city} onChange={handleAddressChange} />
                    <input name="state" placeholder="County (optional)" aria-label="County" value={addressForm.state} onChange={handleAddressChange} />
                    <input name="postal_code" placeholder="Postal code (optional)" aria-label="Postal code" value={addressForm.postal_code} onChange={handleAddressChange} />
                    {addressMessage && <p className="address-form-error">{addressMessage}</p>}
                    <div className="address-form-actions">
                      <button type="submit" disabled={savingAddress}>{savingAddress ? 'Saving...' : 'Save address'}</button>
                      <button type="button" onClick={() => { setShowAddressForm(false); setAddressMessage(''); }}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <button className="add-address-card" onClick={() => setShowAddressForm(true)}>+ Add New Address</button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
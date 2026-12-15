import { useParams, Link, useNavigate } from 'react-router-dom';
import { useProducts } from '../../context/ProductContext';
import { useCart } from '../../context/CartContext';
import { ShoppingCart, ArrowLeft, Minus, Plus, CreditCard } from 'lucide-react';
import { useState, useEffect } from 'react';
import { ImageGallery } from '../../components/ImageGallery';
import './ProductDetail.css';

export function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  useEffect(() => {
    if (!loading) {
      const foundProduct = products.find(p => p.id === id);
      setProduct(foundProduct);
    }
  }, [id, products, loading]);

  // "Buy Now" adds the item to the cart and goes straight to checkout, so every
  // purchase is saved as an order and paid the same way.
  const handleBuyNow = () => {
    addToCart(product, quantity);
    navigate('/checkout');
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  
  if (!product) return (
    <div className="not-found">
      <h1>Product Not Found</h1>
      <Link to="/" className="back-btn"><ArrowLeft />Back to Products</Link>
    </div>
  );

  const totalPrice = product.price * quantity;

  return (
    <div className="product-detail-container">
      <Link to="/" className="back-button">
        <ArrowLeft size={20} />Back to Products
      </Link>

      <div className="product-detail-content">
        <div className="product-image-section">
          {product.image_urls && product.image_urls.length > 0 ? (
            <ImageGallery 
              images={product.image_urls} 
              selected={selectedImageIndex} 
              onSelect={setSelectedImageIndex} 
            />
          ) : (
            <img 
              src={product.image_url} 
              alt={product.name}
              className="main-image"
              onError={(e) => e.target.src = '/placeholders/image-placeholder.svg'}
            />
          )}
        </div>

        <div className="product-info-section">
          <h1 className="product-title">{product.name}</h1>
          
          <div className="product-meta">
            <span className="category-badge">{product.category_slug}</span>
            {product.in_stock ? (
              <span className="stock-badge in-stock">In Stock</span>
            ) : (
              <span className="stock-badge out-of-stock">Out of Stock</span>
            )}
          </div>

          <div className="product-price">KES {product.price.toLocaleString()}</div>

          <div className="product-description">
            <h3>Description</h3>
            <p>{product.description || 'No description available.'}</p>
          </div>

          <div className="add-to-cart-section">
            <div className="quantity-selector">
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={!product.in_stock}
              >
                <Minus size={16} />
              </button>
              <span className="quantity-display">{quantity}</span>
              <button 
                onClick={() => setQuantity(quantity + 1)}
                disabled={!product.in_stock}
              >
                <Plus size={16} />
              </button>
            </div>

            <div className="price-total">
              Total: <strong>KES {totalPrice.toLocaleString()}</strong>
            </div>

            <div className="action-buttons">
              <button 
                className="add-to-cart-btn"
                onClick={() => addToCart(product, quantity)}
                disabled={!product.in_stock}
              >
                <ShoppingCart size={20} />
                Add to Cart
              </button>

              <button 
                className="pay-now-btn"
                onClick={handleBuyNow}
                disabled={!product.in_stock}
              >
                <CreditCard size={20} />
                Buy Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import { useParams, Link, useNavigate } from 'react-router-dom';
import { categoryLabel } from '../../utils/categories';
import { useProducts } from '../../context/ProductContext';
import { useCart } from '../../context/CartContext';
import { ArrowLeft, Minus, Plus, Smartphone, Truck, RefreshCw, MessageCircle } from 'lucide-react';
import { ProductCard } from '../../components/ProductCard/ProductCard';
import { whatsappLink } from '../../config/business';
import { useCurrency } from '../../context/CurrencyContext';
import { useState, useEffect } from 'react';
import { ImageGallery } from '../../components/ImageGallery';
import { ZoomImage } from '../../components/ZoomImage/ZoomImage';
import { careFor } from '../../utils/careNotes';
import { CompleteSet } from '../../components/CompleteSet/CompleteSet';
import { useQuote } from '../../context/QuoteContext';
import { usePageMeta } from '../../utils/usePageMeta';
import './ProductDetail.css';

export function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const { addToCart } = useCart();
  const quote = useQuote();
  const [addedToQuote, setAddedToQuote] = useState(false);
  const { formatPrice } = useCurrency();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  useEffect(() => {
    if (!loading) {
      const foundProduct = products.find(p => p.id === id);
      setProduct(foundProduct);
    }
  }, [id, products, loading]);

  usePageMeta(product ? {
    title: product.name,
    description: `${product.name}, ${formatPrice(product.price)}. ${(product.description || '').slice(0, 110)} Pay with M-Pesa.`.trim(),
    image: product.image_url,
    product: { ...product, inStock: product.in_stock && Number(product.stock_quantity) > 0 },
  } : {});

  // "Buy Now" adds the item to the cart and goes straight to checkout, so every
  // purchase is saved as an order and paid the same way.
  const handleBuyNow = () => {
    addToCart(product, quantity);
    navigate('/checkout');
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;

  if (!product) return (
    <div className="not-found">
      <h1>Product not found</h1>
      <Link to="/" className="back-btn"><ArrowLeft size={18} /> Back to shop</Link>
    </div>
  );

  const stock = Number(product.stock_quantity) || 0;
  const soldOut = !product.in_stock || stock <= 0;
  const lowStock = !soldOut && stock <= (product.low_stock_threshold || 5);
  const maxQty = Math.max(1, Math.min(stock || 1, 99));
  const totalPrice = product.price * quantity;

  // Same category first, then anything else with a photo.
  const others = products.filter(p => p.id !== product.id);
  const related = [
    ...others.filter(p => p.category_slug === product.category_slug),
    ...others.filter(p => p.category_slug !== product.category_slug),
  ].slice(0, 4);

  return (
    <div className="product-detail-container">
      <Link to="/" className="back-button">
        <ArrowLeft size={18} /> Back to shop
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
            <div className="gallery-main">
              <ZoomImage
                src={product.image_url}
                alt={product.name}
                priority
                onError={(e) => { e.target.src = '/placeholders/image-placeholder.svg'; }}
              />
            </div>
          )}
        </div>

        <div className="product-info-section">
          <span className="detail-category">{categoryLabel(product.category_slug)}</span>
          <h1 className="product-title">{product.name}</h1>

          <div className="detail-price-row">
            <span className="product-price">{formatPrice(product.price)}</span>
            {soldOut && <span className="stock-note stock-out">Sold out</span>}
            {lowStock && <span className="stock-note stock-low">Only {stock} left</span>}
            {!soldOut && !lowStock && <span className="stock-note stock-in">In stock</span>}
          </div>

          <div className="product-description">
            <h2>About this item</h2>
            <p>{product.description || 'No description yet.'}</p>
          </div>

          <div className="detail-panels">
            <details>
              <summary>Care</summary>
              <ul>{careFor(product.category_slug).map(t => <li key={t}>{t}</li>)}</ul>
              <Link to="/care-tips">More care tips</Link>
            </details>
            <details>
              <summary>Delivery and returns</summary>
              <p>Pay with M-Pesa at checkout. Unused items in their original packaging can be returned within 7 days of delivery.</p>
              <Link to="/shipping">Delivery details</Link> <Link to="/returns">Returns policy</Link>
            </details>
          </div>

          <ul className="detail-assurance">
            <li><Smartphone size={18} /> Pay with M-Pesa</li>
            <li><Truck size={18} /> Free delivery</li>
            <li><RefreshCw size={18} /> 7-day returns</li>
          </ul>

          <div className="buy-panel">
            <div className="quantity-selector" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={soldOut || quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={16} />
              </button>
              <span className="quantity-display" aria-live="polite">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Math.min(maxQty, quantity + 1))}
                disabled={soldOut || quantity >= maxQty}
                aria-label="Increase quantity"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              className="add-to-cart-btn"
              onClick={() => addToCart(product, quantity)}
              disabled={soldOut}
            >
              Add to cart
            </button>
            <button
              type="button"
              className="pay-now-btn"
              onClick={handleBuyNow}
              disabled={soldOut}
            >
              {quantity > 1 ? `Buy now · ${formatPrice(totalPrice)}` : 'Buy now'}
            </button>
          </div>

          <button
            type="button"
            className="ask-whatsapp trade-add"
            onClick={() => { quote.add(product, quantity); setAddedToQuote(true); }}
          >
            {addedToQuote ? 'Added to your trade list' : 'Add to trade list'}
          </button>
          {addedToQuote && <Link to="/trade" className="trade-open">Open trade list</Link>}

          <a
            className="ask-whatsapp"
            href={whatsappLink(`Hello Advenco Kitchenware, I would like to ask about: ${product.name}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} /> Ask about this item on WhatsApp
          </a>
        </div>
      </div>

      {!soldOut && <CompleteSet key={product.id} product={product} products={products} />}

      {related.length > 0 && (
        <section className="related" aria-labelledby="related-title">
          <h2 id="related-title">You may also like</h2>
          <div className="related-grid">
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

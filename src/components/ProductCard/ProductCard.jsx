import { Link } from 'react-router-dom';
import { categoryLabel } from '../../utils/categories';
import { Plus } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useCart } from '../../context/CartContext';
import './ProductCard.css';

/**
 * Product card: photo, name, price, and a quick "add to cart" button.
 * The whole card links to the product page.
 */
export function ProductCard({ product }) {
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();

  const handleImageError = (e) => {
    e.target.src = '/placeholders/image-placeholder.svg';
  };

  const soldOut = !product.in_stock || product.stock_quantity <= 0;
  const lowStock = !soldOut && product.stock_quantity <= (product.low_stock_threshold || 5);

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
  };

  return (
    <Link to={`/product/${product.id}`} className="product-card" aria-label={`View details for ${product.name}`}>
      <div className="product-image">
        <img src={product.image_url} alt={product.name} loading="lazy" onError={handleImageError} />
        <span className="product-view">View product</span>
        {soldOut && <span className="product-tag product-tag-out">Sold out</span>}
        {lowStock && <span className="product-tag product-tag-low">Only {product.stock_quantity} left</span>}
      </div>

      <div className="product-info">
        <span className="product-category">{categoryLabel(product.category_slug)}</span>
        <h3 className="product-name">{product.name}</h3>
        <div className="product-bottom">
          <p className="product-price">{formatPrice(product.price)}</p>
          {!soldOut && (
            <button type="button" className="product-add" onClick={handleAdd} aria-label={`Add ${product.name} to cart`}>
              <Plus size={18} />
            </button>
          )}
        </div>
      </div>
    </Link>
  );
}

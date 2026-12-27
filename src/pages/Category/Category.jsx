import { useParams, Link } from 'react-router-dom';
import { useProducts } from '../../context/ProductContext';
import { ProductCard } from '../../components/ProductCard/ProductCard';
import { ArrowLeft } from 'lucide-react';
import { categoryLabel } from '../../utils/categories';
import { usePageMeta } from '../../utils/usePageMeta';
import './Category.css';

export function Category() {
  const { category } = useParams();
  usePageMeta({ title: categoryLabel(category), description: `Shop ${categoryLabel(category)} at Advenco Kitchenware, Nairobi. Pay with M-Pesa.` });
  const { getProductsByCategory } = useProducts();
  const products = getProductsByCategory(category);


  if (products.length === 0) {
    return (
      <div className="category-empty">
        <h1>{categoryLabel(category)}</h1>
        <p>No products found in this category.</p>
        <Link to="/" className="back-link">
          <ArrowLeft size={20} /> Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="category-container">
      <div className="category-header">
        <Link to="/" className="back-button">
          <ArrowLeft size={20} /> Back
        </Link>
        <h1>{categoryLabel(category)}</h1>
        <p>{products.length} product{products.length !== 1 ? 's' : ''} found</p>
      </div>

      <div className="products-grid">
        {products.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
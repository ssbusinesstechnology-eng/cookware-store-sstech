import { useEffect } from 'react';

const SITE = 'Advenco Kitchenware';
const DEFAULT_TITLE = 'Advenco Kitchenware | Hotel supplies, kitchenware and decor in Nairobi';

function setMeta(selector, attr, value) {
  const el = document.head.querySelector(selector);
  if (el && value) el.setAttribute(attr, value);
}

// Sets the browser tab title, search description and share preview for a page.
// Optional product data adds structured data so Google can show price and stock.
export function usePageMeta({ title, description, image, product } = {}) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : DEFAULT_TITLE;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title ? `${title} | ${SITE}` : DEFAULT_TITLE);
    setMeta('meta[property="og:description"]', 'content', description);
    if (image) setMeta('meta[property="og:image"]', 'content', new URL(image, window.location.origin).href);

    let ld;
    if (product) {
      ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description: product.description || undefined,
        image: product.image_url ? new URL(product.image_url, window.location.origin).href : undefined,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'KES',
          price: String(product.price),
          availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          url: window.location.href,
        },
      });
      document.head.appendChild(ld);
    }
    return () => { if (ld) ld.remove(); };
  }, [title, description, image, product?.name, product?.price, product?.inStock]); // eslint-disable-line react-hooks/exhaustive-deps
}

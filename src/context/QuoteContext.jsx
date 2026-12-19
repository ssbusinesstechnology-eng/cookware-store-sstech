import { createContext, useContext, useEffect, useState } from 'react';

const QuoteContext = createContext(null);
const KEY = 'quote-list';

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.slice(0, 50) : [];
  } catch { return []; }
}

// The trade quote list: items a business wants priced, kept on this device.
export function QuoteProvider({ children }) {
  const [items, setItems] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage full or blocked */ }
  }, [items]);

  const add = (product, quantity = 1) => setItems(prev => {
    const found = prev.find(i => i.id === product.id);
    if (found) return prev.map(i => i.id === product.id ? { ...i, quantity: Math.min(i.quantity + quantity, 9999) } : i);
    return [...prev, { id: product.id, name: product.name, image_url: product.image_url || '', quantity }].slice(0, 50);
  });
  const setQuantity = (id, quantity) => setItems(prev => prev.map(i => i.id === id ? { ...i, quantity: Math.max(1, Math.min(9999, Number(quantity) || 1)) } : i));
  const remove = (id) => setItems(prev => prev.filter(i => i.id !== id));
  const clear = () => setItems([]);

  return <QuoteContext.Provider value={{ items, add, setQuantity, remove, clear }}>{children}</QuoteContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useQuote() {
  const ctx = useContext(QuoteContext);
  if (!ctx) throw new Error('useQuote must be used inside QuoteProvider');
  return ctx;
}

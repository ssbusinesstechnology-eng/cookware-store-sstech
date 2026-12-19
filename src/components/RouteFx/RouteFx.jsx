import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Scrolls to the top on every page change and fades the new page in.
export function RouteFx({ children }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return <div key={pathname} className="route-fx">{children}</div>;
}

import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { RouteFx } from './components/RouteFx/RouteFx';
import { Analytics } from '@vercel/analytics/react';
import { ProductProvider } from './context/ProductContext';
import { CartProvider } from './context/CartContext';
import { LoyaltyProvider } from './context/LoyaltyContext';
import { QuoteProvider } from './context/QuoteContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { Header } from './components/Header/Header';
import { Footer } from './components/Footer/Footer';
import PWAInstall from './components/PWAInstall/PWAInstall';
import { Home } from './pages/Home/Home';
import { ProductDetail } from './pages/ProductDetail/ProductDetail';
import { CartPage } from './pages/Cart/CartPage';
const Checkout = lazy(() => import('./pages/Checkout/Checkout').then(m => ({ default: m.Checkout })));
import { Login } from './pages/Login/Login';
const Register = lazy(() => import('./pages/Register/Register').then(m => ({ default: m.Register })));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword/ForgotPassword').then(m => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('./pages/ResetPassword/ResetPassword').then(m => ({ default: m.ResetPassword })));
const AdminPanel = lazy(() => import('./pages/Adminpanel/AdminPanel').then(m => ({ default: m.AdminPanel })));
import { AdminGuard } from './components/AdminGuard/AdminGuard';
const Track = lazy(() => import('./pages/Track/Track').then(m => ({ default: m.Track })));
const Trade = lazy(() => import('./pages/Trade/Trade').then(m => ({ default: m.Trade })));
const CareTips = lazy(() => import('./pages/CareTips/CareTips').then(m => ({ default: m.CareTips })));
const Shipping = lazy(() => import('./pages/Shipping/Shipping').then(m => ({ default: m.Shipping })));
const Returns = lazy(() => import('./pages/Returns/Returns').then(m => ({ default: m.Returns })));
const Warranty = lazy(() => import('./pages/Warranty/Warranty').then(m => ({ default: m.Warranty })));
const FAQ = lazy(() => import('./pages/FAQ/FAQ').then(m => ({ default: m.FAQ })));
import { Category } from './pages/Category/Category'
import { Offers } from "./pages/Offers/Offers";
const SeasonBundling = lazy(() => import('./pages/SeasonBundling/SeasonBundling').then(m => ({ default: m.SeasonBundling })));
const SearchResults = lazy(() => import('./pages/SearchResults/SearchResults').then(m => ({ default: m.SearchResults })));
const LoyaltyProgram = lazy(() => import('./pages/LoyaltyProgram/LoyaltyProgram').then(m => ({ default: m.LoyaltyProgram })));
const Profile = lazy(() => import('./pages/Profile/Profile').then(m => ({ default: m.Profile })));
import './App.css';

function App() {
  return (
    <ProductProvider>
      <CurrencyProvider>
        <CartProvider>
          <LoyaltyProvider>
          <QuoteProvider>
            <BrowserRouter>
            <div className="app">
              <Header />
              <main className="main-content">
                <RouteFx>
                <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/category/:category" element={<Category />} />
                  <Route path="/season-bundling" element={<SeasonBundling />} />
                  <Route path="/search" element={<SearchResults />} />
                  <Route path="/loyalty" element={<LoyaltyProgram />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/track" element={<Track />} />
                  <Route path="/trade" element={<Trade />} />
                  <Route path="/care-tips" element={<CareTips />} />
                  <Route path="/shipping" element={<Shipping />} />
                  <Route path="/returns" element={<Returns />} />
                  <Route path="/warranty" element={<Warranty />} />
                  <Route path="/faq" element={<FAQ />} />
                  <Route path="/offers" element={<Offers />} />
                  <Route path="/admin/add-product" element={<AdminGuard><AdminPanel /></AdminGuard>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                </Suspense>
                </RouteFx>
              </main>
              <Footer />
              <PWAInstall />
              <Analytics />
            </div>
          </BrowserRouter>
        </QuoteProvider>
        </LoyaltyProvider>
      </CartProvider>
    </CurrencyProvider>
  </ProductProvider>
  );
}

export default App;
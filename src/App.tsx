import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { CartProvider } from './contexts/CartContext';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { WishlistProvider } from './contexts/WishlistContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { NetworkStatus } from './components/NetworkStatus';
import Layout from './components/Layout';
import Home from './pages/Home';
import { NotFound } from './pages/NotFound';

// Lazy loading for less critical routes
const Cart = React.lazy(() => import('./pages/Cart'));
const Checkout = React.lazy(() => import('./pages/Checkout'));
const Wishlist = React.lazy(() => import('./pages/Wishlist'));
const TrackOrder = React.lazy(() => import('./pages/TrackOrder'));
const AdminLayout = React.lazy(() => import('./components/admin/AdminLayout'));
const AdminDashboard = React.lazy(() => import('./pages/admin/Dashboard'));
const AdminProducts = React.lazy(() => import('./pages/admin/Products'));
const AdminSettings = React.lazy(() => import('./pages/admin/Settings'));
const AdminLogin = React.lazy(() => import('./pages/admin/Login'));

const Loader = () => (
  <div className="flex items-center justify-center min-h-[50vh]">
    <div className="animate-spin rounded-full h-12 w-12 border-4 border-pink-200 border-t-pink-500"></div>
  </div>
);

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <ThemeProvider>
          <CartProvider>
            <WishlistProvider>
              <BrowserRouter>
                <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-sans selection:bg-pink-200 dark:selection:bg-pink-900/50 selection:text-pink-900 dark:selection:text-pink-200">
                  <NetworkStatus />
                  <Toaster position="top-center" richColors dir="rtl" expand={true} />
                  <Suspense fallback={<Loader />}>
                    <Routes>
                      <Route path="/" element={<Layout />}>
                        <Route index element={<Home />} />
                        <Route path="cart" element={<Cart />} />
                        <Route path="checkout" element={<Checkout />} />
                        <Route path="wishlist" element={<Wishlist />} />
                        <Route path="track" element={<TrackOrder />} />
                        <Route path="*" element={<NotFound />} />
                      </Route>
                      <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboard />} />
                        <Route path="products" element={<AdminProducts />} />
                        <Route path="settings" element={<AdminSettings />} />
                        <Route path="login" element={<AdminLogin />} />
                        <Route path="*" element={<NotFound />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </div>
              </BrowserRouter>
            </WishlistProvider>
          </CartProvider>
        </ThemeProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

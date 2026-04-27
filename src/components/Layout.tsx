import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { ShoppingBag, LayoutDashboard, Heart, Home, ArrowUp, Sun, Moon, Truck, Instagram } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import InstallPWA from './InstallPWA';

const MelodyLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M 28,60 C 28,40 72,40 72,60 C 72,75 58,82 50,72 C 42,82 28,75 28,60 Z" fill="currentColor" />
    <ellipse cx="18" cy="40" rx="8" ry="13" fill="currentColor" transform="rotate(-40, 18, 40)" />
    <ellipse cx="36" cy="22" rx="9" ry="15" fill="currentColor" transform="rotate(-15, 36, 22)" />
    <ellipse cx="64" cy="22" rx="9" ry="15" fill="currentColor" transform="rotate(15, 64, 22)" />
    <ellipse cx="82" cy="40" rx="8" ry="13" fill="currentColor" transform="rotate(40, 82, 40)" />
  </svg>
);

const BackgroundBlobs = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden>
    <div className="absolute -top-32 -right-32 w-96 h-96 bg-pink-200/30 rounded-full animate-blob" />
    <div className="absolute top-20 left-1/3 w-72 h-72 bg-purple-100/20 rounded-full animate-blob-delay" />
    <div className="absolute top-1/2 -left-24 w-80 h-80 bg-rose-100/20 rounded-full animate-blob" style={{ animationDelay: '4s' }} />
    <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-pink-100/30 rounded-full animate-blob-delay" />
  </div>
);

function ScrollToTop() {
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const fn = () => setVisible(window.scrollY > 300);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);
  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-28 sm:bottom-28 left-5 z-50 w-11 h-11 bg-white dark:bg-gray-800 text-pink-500 rounded-xl shadow-lg shadow-pink-100 dark:shadow-none border border-pink-100 dark:border-gray-700 flex items-center justify-center hover:bg-pink-500 hover:text-white dark:hover:bg-pink-600 transition-all duration-300"
          aria-label="العودة للأعلى"
        >
          <ArrowUp className="w-5 h-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

function MobileNavItem({ to, icon, label, badge, isActive }: {
  to: string; icon: React.ReactNode; label: string; badge?: number; isActive: boolean;
}) {
  return (
    <Link to={to} className={`flex flex-col items-center justify-center w-16 h-14 gap-0.5 transition-all active:scale-95 rounded-2xl relative ${isActive ? 'text-pink-600' : 'text-pink-400 hover:text-pink-500'}`}>
      {isActive && (
        <motion.div layoutId="mobile-nav-pill" className="absolute inset-0 bg-pink-50 rounded-2xl" style={{ zIndex: -1 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
      )}
      <div className="relative">
        {icon}
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-2 -right-2 bg-pink-500 text-white text-[9px] min-w-[15px] h-[15px] px-0.5 flex items-center justify-center rounded-full font-black ring-2 ring-white">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </div>
      <span className="text-[9px] font-bold leading-none">{label}</span>
    </Link>
  );
}

const PROMO_MESSAGES = [
  '🌸 توصيل سريع لجميع محافظات العراق',
  '✨ منتجات أصلية 100% معتمدة',
  '💖 أسرع توصيل في العراق',
];

export default function Layout() {
  const { items, itemCount } = useCart();
  const { wishlist } = useWishlist();
  const { settings, instagramDmUrl } = useSettings();
  const { isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isActive = (path: string) => path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-[#fff5f7] dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100 flex flex-col relative" dir="rtl">
      <BackgroundBlobs />

      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-pink-100 dark:border-white/5 flex items-center justify-between px-3 sm:px-8 h-16 sm:h-18 shrink-0 sticky top-0 z-50 shadow-sm shadow-pink-50 dark:shadow-none">
        <Link to="/" className="flex items-center gap-2 sm:gap-3 group">
          <div className="w-9 h-9 sm:w-12 sm:h-12 bg-gradient-to-br from-pink-50 to-white shadow-md shadow-pink-200 rounded-[12px] sm:rounded-2xl flex items-center justify-center text-pink-400 border-2 border-pink-100 transition-all group-hover:scale-110 group-hover:rotate-6 shrink-0">
            <MelodyLogo className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-2xl sm:text-3xl tracking-tight text-gradient-pink leading-normal pb-1">ميلودي</span>
              <span className="text-2xl animate-bounce-slow">🌸</span>
            </div>
            <span className="text-[10px] text-rose-400 font-bold tracking-widest uppercase">Melody Store</span>
          </div>
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          {[
            { to: '/', label: 'الرئيسية', icon: <Home className="w-4 h-4" /> },
            { to: '/wishlist', label: 'المفضلة', icon: <Heart className="w-4 h-4" />, badge: wishlist.length },
            { to: '/cart', label: 'سلتي', icon: <ShoppingBag className="w-4 h-4" />, badge: itemCount },
            { to: '/track', label: 'تتبع طلبي', icon: <Truck className="w-4 h-4" /> },
            ...(isAdmin ? [{ to: '/admin', label: 'الإدارة', icon: <LayoutDashboard className="w-4 h-4" /> }] : []),
          ].map(({ to, label, icon, badge }) => (
            <Link key={to} to={to} className={`flex items-center gap-2 px-4 h-10 rounded-2xl font-bold text-sm transition-all relative ${isActive(to) ? 'bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400' : 'text-gray-500 dark:text-gray-400 hover:text-pink-600 dark:hover:text-pink-400 hover:bg-pink-50/60 dark:hover:bg-gray-800'}`}>
              {icon} {label}
              {badge !== undefined && badge > 0 && (
                <span className="absolute top-1 right-1.5 bg-pink-500 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full font-black">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </header>

      {/* Promo ticker */}
      <div className="hidden sm:flex bg-gradient-to-r from-pink-500 via-rose-500 to-pink-500 text-white text-xs font-bold overflow-hidden h-8 shrink-0 items-center">
        <div className="animate-marquee flex items-center whitespace-nowrap">
          {[settings.announcementText, settings.announcementText].map((msg, i) => (
            <span key={i} className="px-10 border-r border-white/20">{msg}</span>
          ))}
        </div>
      </div>

      {/* Store Closed Banner */}
      {!settings.storeOpen && (
        <div className="bg-red-500/90 text-white text-center py-3 px-4 text-sm font-bold">
          ⛔ {settings.closedMessage}
        </div>
      )}

      {/* Mobile navigation */}
      <div className="sm:hidden fixed bottom-4 left-3 right-3 z-50">
        <div className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border border-pink-100/50 dark:border-white/10 shadow-2xl shadow-pink-200/40 dark:shadow-[0_8px_30px_rgb(0,0,0,0.5)] rounded-[22px] px-1 py-1 flex justify-between items-center h-14">
          <MobileNavItem to="/" icon={<Home className="w-5 h-5" />} label="الرئيسية" isActive={isActive('/')} />
          <MobileNavItem to="/wishlist" icon={<Heart className="w-5 h-5" />} label="المفضلة" badge={wishlist.length} isActive={isActive('/wishlist')} />
          <MobileNavItem to="/cart" icon={<ShoppingBag className="w-5 h-5" />} label="سلتي" badge={itemCount} isActive={isActive('/cart')} />
          <MobileNavItem to="/track" icon={<Truck className="w-5 h-5" />} label="تتبع طلبي" isActive={isActive('/track')} />
          {isAdmin && (
            <MobileNavItem to="/admin" icon={<LayoutDashboard className="w-5 h-5" />} label="الإدارة" isActive={isActive('/admin')} />
          )}
        </div>
      </div>

      <a href={instagramDmUrl} target="_blank" rel="noopener noreferrer"
        className="fixed bottom-24 sm:bottom-6 right-5 z-50 w-14 h-14 rounded-full shadow-xl hover:scale-110 hover:-rotate-6 transition-all duration-300 flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #f58529 0%, #dd2a7b 40%, #8134af 70%, #515bd4 100%)', boxShadow: '0 8px 24px rgba(221,42,123,0.35)' }}
        aria-label="راسلنا على إنستجرام">
        <Instagram className="w-7 h-7 text-white" />
      </a>

      <ScrollToTop />
      <InstallPWA />

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-2 sm:px-6 lg:px-8 py-4 pb-24 sm:pb-10 sm:py-8">
        <Outlet />
      </main>

      <footer className="relative z-10 bg-white/60 dark:bg-gray-950/60 backdrop-blur-sm border-t border-pink-100 dark:border-white/5 py-8 mb-16 sm:mb-0 shrink-0">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <MelodyLogo className="w-5 h-5 text-pink-400" />
            <span className="font-black text-base text-gradient-pink leading-normal pb-1">ميلودي</span>
            <span>🌸</span>
          </div>
          <p className="text-pink-400 text-sm font-medium">ألطف المنتجات البناتية في العراق</p>
          <p className="text-gray-400 text-xs">مصنوع بحب © {new Date().getFullYear()} متجر ميلودي</p>
        </div>
      </footer>
    </div>
  );
}

import React, { useEffect, useState, useMemo } from 'react';
import { collection, onSnapshot, query, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { RecentlyViewed } from '../components/RecentlyViewed';
import { useCart } from '../contexts/CartContext';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Heart, Search, Tag, SlidersHorizontal, ShoppingBag, Loader2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { normalizeDigits } from '../lib/utils';

/* ── Cat paw SVG ─────────────────────────────────────────────────── */
const CatPawSVG = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(20,20)">
      <ellipse cx="180" cy="330" rx="130" ry="22" fill="#fbcfe8" opacity="0.5"/>
      <path d="M 100,210 C 100,120 260,120 260,210 C 260,270 215,290 180,250 C 145,290 100,270 100,210 Z" fill="#f472b6"/>
      <ellipse cx="65" cy="130" rx="28" ry="45" fill="#f472b6" transform="rotate(-40,65,130)"/>
      <ellipse cx="125" cy="70" rx="32" ry="50" fill="#f472b6" transform="rotate(-15,125,70)"/>
      <ellipse cx="235" cy="70" rx="32" ry="50" fill="#f472b6" transform="rotate(15,235,70)"/>
      <ellipse cx="295" cy="130" rx="28" ry="45" fill="#f472b6" transform="rotate(40,295,130)"/>
    </g>
  </svg>
);

/* ── Skeleton card grid ─────────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white dark:bg-gray-800 rounded-[2rem] overflow-hidden border border-pink-50 dark:border-gray-700">
    <div className="h-52 sm:h-64 skeleton-pink dark:opacity-20" />
    <div className="p-5 space-y-3">
      <div className="h-3 w-16 skeleton-pink dark:opacity-20 rounded-full" />
      <div className="h-4 w-3/4 skeleton-pink dark:opacity-20 rounded-lg" />
      <div className="h-3 w-full skeleton-pink dark:opacity-20 rounded-lg" />
      <div className="h-3 w-2/3 skeleton-pink dark:opacity-20 rounded-lg" />
      <div className="flex justify-between items-center pt-2">
        <div className="h-6 w-24 skeleton-pink dark:opacity-20 rounded-lg" />
        <div className="h-10 w-10 skeleton-pink dark:opacity-20 rounded-xl" />
      </div>
    </div>
  </div>
);

/* ── Category config ─────────────────────────────────────────────── */
const CATEGORIES = [
  { label: 'الكل', emoji: '✨' },
  { label: 'حقائب', emoji: '👜' },
  { label: 'إكسسوارات', emoji: '💍' },
  { label: 'قرطاسية', emoji: '📚' },
  { label: 'ألعاب', emoji: '🧸' },
  { label: 'أخرى', emoji: '🎀' },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 280, damping: 22 } },
};

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [productLimit, setProductLimit] = useState(12);
  const [hasMore, setHasMore] = useState(true);
  const [activeCategory, setActiveCategory] = useState('الكل');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sharedProduct, setSharedProduct] = useState<Product | null>(null);

  useEffect(() => {
    // Handle Shared Product URL
    const pId = searchParams.get('p');
    if (pId) {
      const fetchSharedProduct = async () => {
        try {
          const docRef = doc(db, 'products', pId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setSharedProduct({ id: docSnap.id, ...docSnap.data() } as Product);
          }
        } catch (error) {
          console.error("Error fetching shared product", error);
        }
      };
      fetchSharedProduct();
      
      // Clean up URL without triggering reload
      searchParams.delete('p');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    // Abandoned Cart Notification (Once per session)
    if (itemCount > 0 && !sessionStorage.getItem('abandoned_cart_notified')) {
      setTimeout(() => {
        toast('🛒 سلتك تنتظرك!', {
          description: `لديك ${itemCount} منتجات في السلة، هل تودين إتمام الشراء؟`,
          action: {
            label: 'عرض السلة',
            onClick: () => navigate('/cart')
          },
          duration: 6000,
        });
        sessionStorage.setItem('abandoned_cart_notified', 'true');
      }, 2000);
    }
  }, [itemCount, navigate]);

  useEffect(() => {
    const q = query(
      collection(db, 'products'),
      orderBy('createdAt', 'desc'),
      limit(productLimit)
    );
    const unsub = onSnapshot(q, snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Product[];
      setProducts(docs);
      setHasMore(docs.length === productLimit);
      setLoading(false);
    }, err => {
      setLoading(false);
      handleFirestoreError(err, OperationType.LIST, 'products');
    });
    return unsub;
  }, [productLimit]);

  const loadMore = () => {
    setProductLimit(prev => prev + 12);
  };

  const filtered = useMemo(() => {
    const normalizedQuery = normalizeDigits(searchQuery.toLowerCase());
    let list = products.filter(p => {
      const matchesCat = activeCategory === 'الكل' || p.category === activeCategory;
      const matchesSearch = p.name.toLowerCase().includes(normalizedQuery) ||
        p.description.toLowerCase().includes(normalizedQuery);
      const matchesStock = !inStockOnly || p.stock > 0;
      const matchesMinPrice = !minPrice || p.price >= Number(minPrice);
      const matchesMaxPrice = !maxPrice || p.price <= Number(maxPrice);
      const isVisible = !p.isHidden;
      return matchesCat && matchesSearch && matchesStock && matchesMinPrice && matchesMaxPrice && isVisible;
    });
    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, activeCategory, searchQuery, sortBy, inStockOnly, minPrice, maxPrice]);


  return (
    <div className="space-y-10">

      {/* ── Products section ─────────────────────────────────────── */}
      <div className="space-y-6">
        {/* Section header (Hidden on mobile for cleaner app feel) */}
        <div className="hidden sm:flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-right">
            <h2 className="text-3xl font-black text-gray-900 dark:text-gray-100">✨ أحدث المعروضات</h2>
            <p className="text-pink-500 dark:text-pink-400 text-sm font-medium mt-1">
              {loading ? 'جاري تحميل المنتجات...' : `${filtered.length} منتج متاح لكِ`}
            </p>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-medium whitespace-nowrap">ترتيب حسب:</span>
            <select
              value={sortBy} onChange={e => setSortBy(e.target.value)}
              className="px-4 py-2 rounded-xl border-2 border-pink-100 dark:border-gray-700 focus:border-pink-300 dark:focus:border-pink-500 outline-none text-gray-700 dark:text-gray-200 font-bold bg-white dark:bg-gray-800 text-sm"
            >
              <option value="newest">الأحدث</option>
              <option value="price-asc">السعر: الأقل</option>
              <option value="price-desc">السعر: الأعلى</option>
            </select>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-gray-800 rounded-2xl p-5 border-2 border-pink-100 dark:border-gray-700 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 block">نطاق السعر (د.ع)</label>
              <div className="flex items-center gap-2">
                <input type="number" min="0" placeholder="من" value={minPrice} onChange={e => setMinPrice(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-pink-100 dark:border-gray-700 outline-none text-gray-700 dark:text-gray-200 bg-pink-50/50 dark:bg-gray-950 text-sm focus:border-pink-300 dark:focus:border-pink-500" />
                <span className="text-gray-300 dark:text-gray-600">-</span>
                <input type="number" min="0" placeholder="إلى" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-pink-100 dark:border-gray-700 outline-none text-gray-700 dark:text-gray-200 bg-pink-50/50 dark:bg-gray-950 text-sm focus:border-pink-300 dark:focus:border-pink-500" />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 block">التوفر</label>
              <label className="flex items-center gap-2 cursor-pointer h-[42px] bg-pink-50/50 dark:bg-gray-950 border border-pink-100 dark:border-gray-700 px-3 rounded-xl select-none">
                <input type="checkbox" checked={inStockOnly} onChange={e => setInStockOnly(e.target.checked)} className="w-4 h-4 accent-pink-500 rounded" />
                <span className="text-sm font-bold text-gray-600 dark:text-gray-300">متوفر في المخزون فقط</span>
              </label>
            </div>

            <div className="space-y-2 sm:hidden">
              <label className="text-xs font-bold text-gray-400 block">الترتيب</label>
              <select
                value={sortBy} onChange={e => setSortBy(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-pink-100 dark:border-gray-700 outline-none text-gray-700 dark:text-gray-200 font-bold bg-pink-50/50 dark:bg-gray-950 text-sm focus:border-pink-300 dark:focus:border-pink-500"
              >
                <option value="newest">الأحدث</option>
                <option value="price-asc">السعر: الأقل</option>
                <option value="price-desc">السعر: الأعلى</option>
              </select>
            </div>
          </motion.div>
        )}

        {/* Search & Filter */}
        <div className="relative flex items-center">
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-pink-300 dark:text-pink-600" />
          </div>
          <input
            type="text"
            className="w-full pl-14 pr-12 py-3.5 rounded-2xl border-2 border-pink-100 dark:border-gray-700 focus:border-pink-300 dark:focus:border-pink-500 focus:ring-4 focus:ring-pink-100/50 dark:focus:ring-pink-900/30 outline-none transition-all shadow-sm bg-white dark:bg-gray-800 font-medium text-gray-700 dark:text-gray-200 placeholder-gray-400"
            placeholder="ابحثي عن منتجاتك المفضلة..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            aria-label="بحث عن منتجات"
          />
          <button
            onClick={() => setShowFilters(v => !v)}
            className={`absolute left-2 p-2 rounded-xl transition-all ${showFilters ? 'bg-pink-500 text-white shadow-md shadow-pink-200 dark:shadow-none' : 'text-gray-400 hover:text-pink-500 hover:bg-pink-50 dark:hover:bg-gray-700'}`}
            aria-label="فلاتر متقدمة"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>

        {/* Category chips */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex overflow-x-auto gap-2 pb-2 -mx-2 px-2 sm:mx-0 sm:px-0 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden w-full snap-x">
            {CATEGORIES.map(({ label, emoji }) => (
              <motion.button
                key={label}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveCategory(label)}
                className={`snap-start shrink-0 whitespace-nowrap flex items-center gap-1.5 px-5 py-2 rounded-full font-bold text-sm transition-all ${
                  activeCategory === label
                    ? 'bg-pink-500 text-white shadow-md shadow-pink-200 dark:shadow-none'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-2 border-pink-50 dark:border-gray-700 hover:border-pink-200 dark:hover:border-pink-500 hover:text-pink-500 dark:hover:text-pink-400'
                }`}
              >
                <span>{emoji}</span> {label}
              </motion.button>
            ))}
          </div>
          <div className="hidden sm:flex items-center gap-1 text-xs text-gray-400 font-medium shrink-0">
            <Tag className="w-3.5 h-3.5" /> {filtered.length} نتيجة
          </div>
        </div>

        {/* Product grid */}
        {loading && products.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2rem] border-2 border-dashed border-pink-100 dark:border-gray-700">
            <div className="text-6xl mb-4">🥺</div>
            <h3 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-2">لا توجد منتجات</h3>
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-6">
              {searchQuery ? `لا توجد نتائج لـ "${searchQuery}"` : 'لا توجد منتجات في هذه الفئة حالياً'}
            </p>
            <button
              onClick={() => { setSearchQuery(''); setActiveCategory('الكل'); }}
              className="bg-pink-500 text-white px-6 py-2.5 rounded-2xl font-bold hover:bg-pink-600 transition-colors text-sm"
            >
              عرض كل المنتجات
            </button>
          </motion.div>
        ) : (
          <div className="space-y-8">
            <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {filtered.map(product => (
                <motion.div variants={item} key={product.id}>
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </motion.div>
            
            {hasMore && filtered.length > 0 && !searchQuery && activeCategory === 'الكل' && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={loadMore}
                  className="bg-white dark:bg-gray-800 border-2 border-pink-100 dark:border-gray-700 text-pink-600 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-gray-700 px-8 py-3 rounded-2xl font-bold transition-all flex items-center gap-2 shadow-sm"
                >
                  عرض المزيد
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <RecentlyViewed />
      
      {sharedProduct && (
        <ProductCard product={sharedProduct} initialOpen={true} hidden={true} />
      )}
    </div>
  );
}

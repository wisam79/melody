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

/* ── Skeleton card grid ─────────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white rounded-[2rem] overflow-hidden border border-pink-50">
    <div className="h-40 sm:h-64 skeleton-pink" />
    <div className="p-5 space-y-3">
      <div className="h-3 w-16 skeleton-pink rounded-full" />
      <div className="h-4 w-3/4 skeleton-pink rounded-lg" />
      <div className="h-3 w-full skeleton-pink rounded-lg" />
      <div className="h-3 w-2/3 skeleton-pink rounded-lg" />
      <div className="flex justify-between items-center pt-2">
        <div className="h-6 w-24 skeleton-pink rounded-lg" />
        <div className="h-10 w-10 skeleton-pink rounded-xl" />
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
      let docs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Product[];
      
      // Inject dummy product for E2E testing if ?test=1
      if (docs.length === 0 && searchParams.get('test') === '1') {
        docs = [{
          id: 'test-product-1',
          name: 'منتج تجريبي (E2E)',
          description: 'هذا المنتج مخصص لاختبارات الأتمتة فقط',
          price: 5000,
          imageUrl: 'https://via.placeholder.com/300',
          stock: 10,
          category: 'أخرى',
          createdAt: new Date()
        }];
      }

      setProducts(docs);
      setHasMore(docs.length === productLimit);
      setLoading(false);
    }, err => {
      setLoading(false);
      handleFirestoreError(err, OperationType.LIST, 'products');
    });
    return unsub;
  }, [productLimit, searchParams]);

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
    <div className="space-y-8 sm:space-y-12">

      {/* ── Premium Hero Banner ────────────────────────────────────── */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        className="relative w-full rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-pink-100 via-pink-50 to-rose-50 border border-pink-200/50 p-8 sm:p-12 flex flex-col items-center justify-center text-center shadow-sm"
      >
        <div className="absolute inset-0 opacity-40 pointer-events-none">
          <div className="absolute top-0 right-0 w-64 h-64 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-pulse"></div>
          <div className="absolute top-0 left-0 w-64 h-64 bg-rose-300 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-pulse" style={{ animationDelay: '2s' }}></div>
          <div className="absolute -bottom-8 left-20 w-64 h-64 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-pulse" style={{ animationDelay: '4s' }}></div>
        </div>
        
        <div className="relative z-10 space-y-4">
          <motion.span 
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}
            className="inline-block px-5 py-2 rounded-full bg-white/70 backdrop-blur-md border border-pink-200/50 text-pink-600 font-bold text-xs tracking-wider shadow-sm"
          >
            مجموعة جديدة 🌸
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="text-3xl sm:text-5xl font-black text-gray-900 leading-tight"
          >
            أهلاً بكِ في عالم <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-rose-400">ميلودي</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="text-gray-600 text-sm sm:text-base max-w-md mx-auto font-medium"
          >
            اكتشفي أجمل المنتجات والإكسسوارات المصممة خصيصاً لإضافة لمسة من السحر إلى يومك.
          </motion.p>
        </div>
      </motion.div>

      {/* ── Products section ─────────────────────────────────────── */}
      <div className="space-y-6">
        {/* Section header (Hidden on mobile for cleaner app feel) */}
        <div className="hidden sm:flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-right">
            <h2 className="text-3xl font-black text-gray-900">✨ أحدث المعروضات</h2>
            <p className="text-pink-500 text-sm font-medium mt-1">
              {loading ? 'جاري تحميل المنتجات...' : `${filtered.length} منتج متاح لكِ`}
            </p>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 font-medium whitespace-nowrap">ترتيب حسب:</span>
            <select
              value={sortBy} onChange={e => setSortBy(e.target.value)}
              className="px-4 py-2 rounded-xl border-2 border-pink-100 focus:border-pink-300 outline-none text-gray-700 font-bold bg-white text-sm"
            >
              <option value="newest">الأحدث</option>
              <option value="price-asc">السعر: الأقل</option>
              <option value="price-desc">السعر: الأعلى</option>
            </select>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl p-5 border-2 border-pink-100 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 block">نطاق السعر (د.ع)</label>
              <div className="flex items-center gap-2">
                <input type="number" min="0" placeholder="من" value={minPrice} onChange={e => setMinPrice(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-pink-100 outline-none text-gray-700 bg-pink-50/50 text-sm focus:border-pink-300" />
                <span className="text-gray-300">-</span>
                <input type="number" min="0" placeholder="إلى" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-pink-100 outline-none text-gray-700 bg-pink-50/50 text-sm focus:border-pink-300" />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 block">التوفر</label>
              <label className="flex items-center gap-2 cursor-pointer h-[42px] bg-pink-50/50 border border-pink-100 px-3 rounded-xl select-none">
                <input type="checkbox" checked={inStockOnly} onChange={e => setInStockOnly(e.target.checked)} className="w-4 h-4 accent-pink-500 rounded" />
                <span className="text-sm font-bold text-gray-600">متوفر في المخزون فقط</span>
              </label>
            </div>

            <div className="space-y-2 sm:hidden">
              <label className="text-xs font-bold text-gray-400 block">الترتيب</label>
              <select
                value={sortBy} onChange={e => setSortBy(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-pink-100 outline-none text-gray-700 font-bold bg-pink-50/50 text-sm focus:border-pink-300"
              >
                <option value="newest">الأحدث</option>
                <option value="price-asc">السعر: الأقل</option>
                <option value="price-desc">السعر: الأعلى</option>
              </select>
            </div>
          </motion.div>
        )}

        {/* Search & Filter */}
        <div className="relative flex items-center group">
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none z-10">
            <Search className="h-5 w-5 text-pink-400 transition-colors group-focus-within:text-pink-600" />
          </div>
          <input
            type="text"
            className="w-full pl-14 pr-12 py-4 rounded-[1.25rem] border border-pink-100 focus:border-pink-300 focus:ring-4 focus:ring-pink-100/50 outline-none transition-all shadow-sm bg-white/80 backdrop-blur-xl font-medium text-gray-800 placeholder-gray-400"
            placeholder="ابحثي عن منتجاتك المفضلة..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            aria-label="بحث عن منتجات"
          />
          <button
            onClick={() => setShowFilters(v => !v)}
            className={`absolute left-2.5 p-2.5 rounded-xl transition-all z-10 ${showFilters ? 'bg-pink-500 text-white shadow-md shadow-pink-200' : 'bg-white text-gray-400 hover:text-pink-500 hover:bg-pink-50 shadow-sm border border-pink-50'}`}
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
                    ? 'bg-pink-500 text-white shadow-md shadow-pink-200'
                    : 'bg-white text-gray-600 border-2 border-pink-50 hover:border-pink-200 hover:text-pink-500'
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed border-pink-100">
            <div className="text-6xl mb-4">🥺</div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">لا توجد منتجات</h3>
            <p className="text-gray-400 text-sm mb-6">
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
                  className="bg-white border-2 border-pink-100 text-pink-600 hover:bg-pink-50 px-8 py-3 rounded-2xl font-bold transition-all flex items-center gap-2 shadow-sm"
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

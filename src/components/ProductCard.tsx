import React, { useState } from 'react';
import { Product, formatPrice, isNewProduct } from '../types';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { toast } from 'sonner';
import { ShoppingBag, Maximize2, X, ImageOff, Check, Heart, Share2, Star, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { Rating } from './Rating';

/* ── Image with skeleton loading ─────────────────────────────────── */
function ProductImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (errored || !src) {
    return (
      <div className={`flex flex-col items-center justify-center text-pink-200 bg-pink-50 ${className}`}>
        <ImageOff className="w-10 h-10 opacity-40 mb-1" />
        <span className="text-xs font-bold text-pink-300">بدون صورة</span>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {!loaded && <div className="absolute inset-0 skeleton-pink rounded-none" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
        className={`w-full h-full object-cover transition-all duration-700 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

export function ProductCard({ product, initialOpen = false, hidden = false }: { product: Product; initialOpen?: boolean; hidden?: boolean }) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [isModalOpen, setIsModalOpen] = useState(initialOpen);
  const [isAdding, setIsAdding] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const allImages = [product.imageUrl, ...(product.images || [])];

  const { addViewedProduct } = useRecentlyViewed();
  const [localProduct, setLocalProduct] = useState(product);

  React.useEffect(() => {
    setLocalProduct(product);
  }, [product]);

  const handleRated = (newRating: number, newCount: number) => {
    setLocalProduct(prev => ({ ...prev, rating: newRating, reviewCount: newCount }));
  };

  React.useEffect(() => {
    if (isModalOpen) {
      setActiveImage(0);
      addViewedProduct(product.id);
    }
  }, [isModalOpen, addViewedProduct, product.id]);

  const isFavorite = isInWishlist(product.id);
  const isNew = isNewProduct(product.createdAt, 7);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  const toggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    const wasIn = isInWishlist(product.id);
    toggleWishlist(product);
    toast[wasIn ? 'info' : 'success'](wasIn ? 'تم الإزالة من المفضلة' : 'تم الإضافة للمفضلة! ❤️');
  };

  const shareProduct = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const shareUrl = `${window.location.origin}/?p=${product.id}`;
    if (navigator.share) {
      navigator.share({ title: product.name, text: product.description, url: shareUrl }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast.success('تم نسخ الرابط!');
    }
  };

  const handleAddToCart = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (outOfStock) return;
    setIsAdding(true);
    addToCart(product, 1);
    toast.success('تمت الإضافة! 🌸', { description: product.name, duration: 2000 });
    setTimeout(() => { setIsAdding(false); setIsModalOpen(false); }, 700);
  };

  return (
    <>
      {!hidden && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -6 }}
          onClick={() => setIsModalOpen(true)}
          className="bg-white dark:bg-gray-800 rounded-[2rem] overflow-hidden shadow-sm shadow-pink-100/60 dark:shadow-none hover:shadow-2xl hover:shadow-pink-200/50 dark:hover:shadow-pink-900/30 border border-pink-50 dark:border-gray-700 flex flex-col group relative cursor-pointer transition-shadow duration-500"
        >
          {/* Badges */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5">
          {outOfStock && (
            <span className="bg-red-400 text-white px-2.5 py-0.5 text-[10px] font-black rounded-full shadow-sm">نفذت الكمية 🥺</span>
          )}
          {!outOfStock && isNew && (
            <span className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-2.5 py-0.5 text-[10px] font-black rounded-full shadow-sm flex items-center gap-1">
              <Star className="w-2.5 h-2.5 fill-current" /> جديد
            </span>
          )}
          {!outOfStock && lowStock && (
            <span className="bg-amber-400 text-white px-2.5 py-0.5 text-[10px] font-black rounded-full shadow-sm">آخر {product.stock} قطع!</span>
          )}
        </div>

        {/* Image area */}
        <div className="h-40 sm:h-64 w-full relative overflow-hidden bg-pink-50/40">
          <button
            onClick={toggleFavorite}
            className={`absolute top-3 right-3 z-20 bg-white/90 backdrop-blur-sm p-2 rounded-xl shadow-sm hover:scale-110 active:scale-95 transition-all ${isFavorite ? 'text-rose-500' : 'text-gray-400 hover:text-rose-400'}`}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 z-10 flex items-center justify-center">
            <motion.button
              initial={{ y: 12, opacity: 0 }}
              whileHover={{ scale: 1.05 }}
              className="bg-white text-pink-600 rounded-2xl px-5 py-2.5 shadow-xl font-bold text-sm flex items-center gap-2 translate-y-3 group-hover:translate-y-0 transition-transform duration-300"
            >
              <Maximize2 className="w-4 h-4" /> نظرة سريعة
            </motion.button>
          </div>

          <ProductImage src={product.imageUrl} alt={product.name} className="absolute inset-0 group-hover:scale-105 transition-transform duration-700 ease-out" />
        </div>

        {/* Info */}
        <div className="p-3 sm:p-5 flex flex-col flex-1 bg-white dark:bg-gray-800">
          <div className="flex justify-between items-start mb-2">
            {localProduct.category && (
              <span className="text-[10px] font-black text-pink-500 dark:text-pink-400 bg-pink-50 dark:bg-pink-900/30 px-2.5 py-0.5 rounded-full w-max">{localProduct.category}</span>
            )}
            <Rating product={localProduct} onRated={handleRated} />
          </div>
          <h4 className="font-bold text-gray-900 dark:text-gray-100 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors text-sm sm:text-base leading-snug mb-1 line-clamp-1">{localProduct.name}</h4>
          <p className="text-[11px] sm:text-xs text-gray-400 dark:text-gray-400 mb-3 line-clamp-2 leading-relaxed flex-1">{localProduct.description}</p>

          <div className="flex items-center justify-between mt-auto pt-3 border-t border-pink-50 dark:border-gray-700/50">
            <div>
              <p className="text-[10px] text-gray-400 font-bold mb-0.5">السعر</p>
              <span className="text-base sm:text-lg font-black text-pink-600 tracking-tight">
                {formatPrice(product.price)} <span className="text-xs font-bold text-pink-400">د.ع</span>
              </span>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={outOfStock || isAdding}
              className="bg-pink-50 dark:bg-pink-900/30 hover:bg-pink-500 dark:hover:bg-pink-500 disabled:bg-gray-50 dark:disabled:bg-gray-800 disabled:text-gray-300 dark:disabled:text-gray-600 disabled:cursor-not-allowed text-pink-500 dark:text-pink-400 hover:text-white dark:hover:text-white w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-bold transition-all duration-300 shadow-sm hover:shadow-md hover:shadow-pink-200 dark:hover:shadow-none hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
              aria-label="إضافة للسلة"
            >
              {isAdding
                ? <Check className="w-5 h-5 text-green-500" />
                : <ShoppingBag className="w-5 h-5 transition-transform group-hover:scale-110" />}
            </button>
          </div>
        </div>
      </motion.div>
      )}

      {/* Quick View Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4 sm:p-6"
            onClick={() => setIsModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              className="bg-white dark:bg-gray-950 rounded-[2rem] w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col sm:flex-row relative max-h-[92vh] sm:max-h-[82vh]"
              onClick={e => e.stopPropagation()}
            >
              {/* Close + Share */}
              <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 z-[110] bg-white/90 dark:bg-gray-800/90 backdrop-blur rounded-full p-2.5 text-gray-400 dark:text-gray-300 hover:text-pink-600 dark:hover:text-pink-400 shadow-md border border-pink-100/50 dark:border-gray-700 transition-all hover:rotate-90">
                <X className="w-5 h-5" />
              </button>
              <button onClick={shareProduct} className="absolute top-4 right-16 z-[110] bg-white/90 dark:bg-gray-800/90 backdrop-blur rounded-full p-2.5 text-gray-400 dark:text-gray-300 hover:text-pink-600 dark:hover:text-pink-400 shadow-md border border-pink-100/50 dark:border-gray-700 transition-all hover:scale-110">
                <Share2 className="w-5 h-5" />
              </button>

              {/* Image side */}
              <div className="sm:w-1/2 flex flex-col bg-pink-50 dark:bg-gray-800 shrink-0 border-b sm:border-b-0 sm:border-l border-pink-100/50 dark:border-gray-700">
                <div 
                  className="relative h-64 sm:h-[26rem] w-full overflow-hidden cursor-zoom-in group"
                  onClick={() => setIsZoomed(true)}
                >
                  {outOfStock && <div className="absolute top-5 left-5 z-10 bg-red-400 text-white px-4 py-1.5 text-sm font-black rounded-full shadow">نفذت الكمية 🥺</div>}
                  {isNew && !outOfStock && <div className="absolute top-5 left-5 z-10 bg-gradient-to-r from-pink-500 to-rose-500 text-white px-4 py-1.5 text-sm font-black rounded-full shadow flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-current" /> جديد</div>}
                  <ProductImage src={allImages[activeImage]} alt={product.name} className="absolute inset-0 group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Maximize2 className="w-8 h-8 text-white drop-shadow-md" />
                  </div>
                </div>
                {allImages.length > 1 && (
                  <div className="flex gap-2 p-4 overflow-x-auto shrink-0 bg-white sm:bg-transparent no-scrollbar">
                    {allImages.map((img, idx) => (
                      <button key={idx} onClick={() => setActiveImage(idx)} className={`relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${activeImage === idx ? 'border-pink-500 shadow-md' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                        <img src={img} loading="lazy" alt={`صورة مصغرة ${idx + 1} لـ ${product.name}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Details side */}
              <div className="p-6 sm:p-10 sm:w-1/2 flex flex-col overflow-y-auto bg-white dark:bg-gray-950 custom-scrollbar">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-pink-300 via-pink-500 to-rose-400 sm:hidden" />

                <div className="flex justify-between items-start mb-3">
                  {localProduct.category && (
                    <span className="text-xs font-black text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-900/30 px-3 py-1 rounded-full w-max">{localProduct.category}</span>
                  )}
                  <Rating product={localProduct} onRated={handleRated} />
                </div>
                
                <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-gray-100 mb-3 leading-tight">{localProduct.name}</h2>
                <div className="flex items-baseline gap-2 mb-6 pb-5 border-b border-pink-50 dark:border-gray-800">
                  <span className="text-3xl font-black text-pink-600">{formatPrice(localProduct.price)}</span>
                  <span className="text-base text-pink-400 font-bold">د.ع</span>
                </div>

                <div className="flex-1 space-y-4">
                  <div className="bg-pink-50/40 dark:bg-gray-800/50 p-4 rounded-2xl border border-pink-50 dark:border-gray-800">
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed text-sm">{localProduct.description}</p>
                  </div>

                  <div className={`flex items-center gap-3 p-3 rounded-xl text-sm font-bold ${outOfStock ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : lowStock ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400' : 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400'}`}>
                    <Package className="w-4 h-4 shrink-0" />
                    {outOfStock ? 'نفذت الكمية' : lowStock ? `آخر ${localProduct.stock} قطع فقط!` : `متوفر في المخزن (${localProduct.stock} قطعة)`}
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-800 flex gap-3">
                  <button
                    onClick={handleAddToCart}
                    disabled={outOfStock || isAdding}
                    className="flex-1 bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 disabled:from-gray-100 disabled:to-gray-100 disabled:text-gray-300 text-white py-4 rounded-2xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-pink-200/50 transition-all active:scale-[0.98] text-base"
                  >
                    {isAdding
                      ? <><Check className="w-5 h-5" /> تم الإضافة!</>
                      : <><ShoppingBag className="w-5 h-5" /> أضف للسلة</>}
                  </button>
                  <button
                    onClick={toggleFavorite}
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all ${isFavorite ? 'bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800 text-rose-500 dark:text-rose-400' : 'bg-gray-50 dark:bg-gray-800 border-gray-100 dark:border-gray-700 text-gray-400 hover:border-rose-200 dark:hover:border-rose-800 hover:text-rose-400 dark:hover:text-rose-400'}`}
                    aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                  >
                    <Heart className={`w-6 h-6 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Screen Image Zoom Modal */}
      <AnimatePresence>
        {isZoomed && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[300] flex items-center justify-center cursor-zoom-out p-4"
            onClick={(e) => { e.stopPropagation(); setIsZoomed(false); }}
          >
            <button 
              onClick={() => setIsZoomed(false)}
              className="absolute top-6 right-6 z-[310] text-white/70 hover:text-white bg-black/50 hover:bg-white/20 rounded-full p-3 backdrop-blur transition-all"
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img 
              initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }}
              src={allImages[activeImage]} alt={product.name}
              className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

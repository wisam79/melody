import React from 'react';
import { useWishlist } from '../contexts/WishlistContext';
import { ProductCard } from '../components/ProductCard';
import { Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

export default function Wishlist() {
  const { wishlist } = useWishlist();

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2"
      >
        <div className="inline-flex items-center justify-center w-16 h-16 bg-rose-50 dark:bg-rose-900/30 rounded-2xl border-2 border-rose-100 dark:border-rose-800 mb-2">
          <Heart className="w-8 h-8 text-rose-500 fill-rose-200 dark:fill-rose-900" />
        </div>
        <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100">قائمة المفضلة</h1>
        <p className="text-gray-400 dark:text-gray-500 text-sm font-medium">
          {wishlist.length > 0 ? `${wishlist.length} منتج تحبينه 💕` : 'المنتجات التي أحببتها تجدينها هنا'}
        </p>
      </motion.div>

      {wishlist.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="text-center py-20 bg-white dark:bg-gray-800 rounded-[2.5rem] border-2 border-dashed border-pink-100 dark:border-gray-700"
        >
          <div className="text-7xl mb-4 animate-bounce-slow">💔</div>
          <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-2">قائمتك فارغة!</h3>
          <p className="text-gray-400 dark:text-gray-500 text-sm mb-6 max-w-xs mx-auto leading-relaxed">
            اضغطي على أيقونة القلب ❤️ على أي منتج لإضافته هنا
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-500 to-rose-400 text-white px-7 py-3 rounded-2xl font-bold hover:from-pink-600 hover:to-rose-500 transition-all shadow-lg shadow-pink-200 dark:shadow-none hover:scale-105 active:scale-95"
          >
            <Heart className="w-4 h-4" /> تصفحي المنتجات
          </Link>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6"
        >
          {wishlist.map(product => (
            <div key={product.id}>
              <ProductCard product={product} />
            </div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

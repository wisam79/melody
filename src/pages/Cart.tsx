import React from 'react';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, ArrowRight, Plus, Minus, ShoppingCart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatPrice } from '../types';

export default function Cart() {
  const { items, updateQuantity, removeFromCart, total, itemCount } = useCart();
  const { settings, getDeliveryPrice } = useSettings();
  const navigate = useNavigate();
  
  const deliveryPrice = getDeliveryPrice(total);
  const finalPrice = total + deliveryPrice;

  const threshold = settings.freeDeliveryThreshold;
  const progress = threshold > 0 ? Math.min((total / threshold) * 100, 100) : 0;
  const remainingForFreeDelivery = threshold - total;

  if (items.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-28 px-4"
      >
        <div className="relative mb-8">
          <div className="w-32 h-32 bg-pink-50 rounded-full flex items-center justify-center border-4 border-pink-100 shadow-inner">
            <ShoppingCart className="w-14 h-14 text-pink-200" />
          </div>
          <div className="absolute -top-2 -right-2 text-3xl animate-bounce-slow">🌸</div>
        </div>
        <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 mb-2">سلتك فارغة!</h2>
        <p className="text-gray-400 dark:text-gray-500 mb-8 text-center text-sm leading-relaxed max-w-xs">
          لم تضيفي أي منتجات بعد. تصفحي مجموعتنا اللطيفة وابدأي التسوق!
        </p>
        <Link
          to="/"
          className="bg-gradient-to-r from-pink-500 to-rose-400 text-white px-8 py-3.5 rounded-2xl font-bold hover:from-pink-600 hover:to-rose-500 transition-all shadow-lg shadow-pink-200 dark:shadow-none hover:scale-105 active:scale-95"
        >
          تصفحي المنتجات ✨
        </Link>
      </motion.div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/')}
          className="p-2.5 bg-white dark:bg-gray-800 hover:bg-pink-50 dark:hover:bg-pink-900/30 rounded-xl border border-pink-100 dark:border-gray-700 transition-colors shadow-sm"
          aria-label="العودة للمتجر"
        >
          <ArrowRight className="w-5 h-5 text-pink-500 dark:text-pink-400 rotate-180" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">سلة المشتريات</h1>
          <p className="text-sm text-gray-400 font-medium">{itemCount} منتج</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-pink-50 dark:border-gray-700 overflow-hidden">
          <div className="p-4 border-b border-pink-50 dark:border-gray-700 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-pink-400 dark:text-pink-500" />
            <span className="font-bold text-gray-700 dark:text-gray-200">قائمة المنتجات</span>
          </div>

          <AnimatePresence initial={false}>
            {items.map((cartItem, idx) => (
              <motion.div
                key={cartItem.productId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20, height: 0 }}
                transition={{ duration: 0.25 }}
                className={`flex items-center gap-4 p-4 sm:p-5 ${idx < items.length - 1 ? 'border-b border-pink-50 dark:border-gray-700/50' : ''}`}
              >
                {/* Image thumbnail */}
                {cartItem.imageUrl ? (
                  <img src={cartItem.imageUrl} alt={cartItem.name} className="w-16 h-16 rounded-2xl object-cover border border-pink-100 dark:border-gray-700 shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-pink-50 dark:bg-gray-700 border border-pink-100 dark:border-gray-600 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-6 h-6 text-pink-200 dark:text-gray-400" />
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-sm leading-snug line-clamp-2">{cartItem.name}</h3>
                  <p className="text-pink-600 dark:text-pink-400 font-bold text-sm mt-0.5">{formatPrice(cartItem.price)} د.ع</p>
                </div>

                {/* Quantity & delete */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center bg-pink-50 dark:bg-gray-700/50 rounded-xl border border-pink-100 dark:border-gray-600">
                    <button
                      onClick={() => updateQuantity(cartItem.productId, cartItem.quantity - 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-white dark:hover:bg-gray-600 rounded-r-xl transition-colors text-pink-500 dark:text-pink-400"
                      aria-label="تقليل الكمية"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center font-black text-gray-900 dark:text-gray-100 text-sm">{cartItem.quantity}</span>
                    <button
                      onClick={() => updateQuantity(cartItem.productId, cartItem.quantity + 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-white dark:hover:bg-gray-600 rounded-l-xl transition-colors text-pink-500 dark:text-pink-400"
                      aria-label="زيادة الكمية"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(cartItem.productId)}
                    className="p-2 text-gray-300 dark:text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors"
                    aria-label="إزالة المنتج"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Order summary */}
        <div className="space-y-4">
          
          {threshold > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-pink-50 dark:border-gray-700 p-5 space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl">🚚</span>
                <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
                  {remainingForFreeDelivery > 0 
                    ? `أضيفي ${formatPrice(remainingForFreeDelivery)} د.ع للحصول على توصيل مجاني!` 
                    : 'مبروك! لقد حصلتِ على توصيل مجاني ✨'}
                </p>
              </div>
              <div className="h-2 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className={`h-full rounded-full ${progress >= 100 ? 'bg-green-500' : 'bg-gradient-to-r from-pink-400 to-rose-400'}`}
                />
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-pink-50 dark:border-gray-700 p-5 space-y-4">
            <h2 className="font-black text-gray-900 dark:text-gray-100 text-base border-b border-pink-50 dark:border-gray-700 pb-3">ملخص الطلب</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-gray-500 dark:text-gray-400">
                <span>المجموع الفرعي</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">{formatPrice(total)} د.ع</span>
              </div>
              <div className="flex justify-between text-gray-500 dark:text-gray-400">
                <span>رسوم التوصيل</span>
                {deliveryPrice === 0 ? (
                  <span className="font-bold text-green-600 dark:text-green-400">مجاني 🎉</span>
                ) : (
                  <span className="font-bold text-gray-800 dark:text-gray-200">{formatPrice(deliveryPrice)} د.ع</span>
                )}
              </div>
              <div className="flex justify-between text-base pt-2 mt-2 border-t border-pink-50 dark:border-gray-700">
                <span className="font-black text-gray-900 dark:text-gray-100">الإجمالي</span>
                <span className="font-black text-pink-600 dark:text-pink-400 text-lg">{formatPrice(finalPrice)} د.ع</span>
              </div>
            </div>

            <Link
              to="/checkout"
              className="block w-full bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white px-6 py-4 rounded-2xl font-black transition-all active:scale-[0.98] text-center shadow-lg shadow-pink-200 dark:shadow-none hover:shadow-xl hover:shadow-pink-200 text-base"
            >
              إتمام الشراء 🎀
            </Link>

            <Link to="/" className="block text-center text-sm text-pink-400 hover:text-pink-600 font-bold transition-colors">
              ← مواصلة التسوق
            </Link>
          </div>

          {/* Promo reminder */}
          <div className="bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 rounded-2xl p-4 border border-pink-100 dark:border-gray-700 text-center">
            <p className="text-xs text-pink-600 dark:text-pink-400 font-bold">🎀 هل لديكِ كوبون خصم؟</p>
            <p className="text-xs text-pink-400 dark:text-pink-500 mt-0.5">جربي كود MELODY10 في صفحة الدفع!</p>
          </div>
        </div>
      </div>
    </div>
  );
}

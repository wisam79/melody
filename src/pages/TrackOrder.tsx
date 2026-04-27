import React, { useState } from 'react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Order, formatPrice, toDate } from '../types';
import { Search, Package, Truck, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { normalizeDigits } from '../lib/utils';

const STATUS_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string; step: number }> = {
  new:       { label: 'طلب جديد',   icon: <Clock />,       color: 'text-blue-500',   step: 1 },
  packing:   { label: 'قيد التجهيز',icon: <Package />,     color: 'text-purple-500', step: 2 },
  shipped:   { label: 'تم الشحن',   icon: <Truck />,       color: 'text-orange-500', step: 3 },
  delivered: { label: 'تم التسليم', icon: <CheckCircle />, color: 'text-green-500',  step: 4 },
  cancelled: { label: 'ملغي',       icon: <AlertCircle />, color: 'text-red-500',    step: 0 },
};

function isIraqiPhone(raw: string): boolean {
  const digits = normalizeDigits(raw).replace(/\D/g, '');
  return /^07[3-9]\d{8}$/.test(digits);
}

export default function TrackOrder() {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      toast.error('يرجى إدخال رقم الهاتف');
      return;
    }
    
    if (!isIraqiPhone(phone)) {
      toast.error('رقم الهاتف غير صحيح. يجب أن يبدأ بـ 07');
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const normalizedPhone = normalizeDigits(phone).replace(/\D/g, '');
      const q = query(
        collection(db, 'orders'),
        where('phoneNumber', '==', normalizedPhone)
        // Note: ordering by createdAt might require a composite index in Firestore.
        // If it throws an error, we can sort them on the client side.
      );
      
      const snap = await getDocs(q);
      const fetchedOrders = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Order[];
      
      // Client-side sort by date descending
      fetchedOrders.sort((a, b) => {
         const dA = a.createdAt ? toDate(a.createdAt).getTime() : 0;
         const dB = b.createdAt ? toDate(b.createdAt).getTime() : 0;
         return dB - dA;
      });
      
      setOrders(fetchedOrders);
      if (fetchedOrders.length === 0) {
        toast.info('لم يتم العثور على طلبات مرتبطة بهذا الرقم.');
      }
    } catch (err: any) {
      // If index error occurs, we can catch it or log it.
      console.error(err);
      toast.error('حدث خطأ أثناء البحث عن الطلبات');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-xl shadow-pink-100/60 dark:shadow-none border border-pink-50 dark:border-gray-700 p-6 sm:p-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-pink-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-pink-500 dark:text-pink-400" />
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mb-2">تتبع طلبك 📦</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">أدخل رقم الهاتف الذي قمت بالطلب من خلاله لمعرفة حالة طلبك</p>
        </div>

        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <div className="relative">
              <input
                type="tel"
                dir="ltr"
                placeholder="07XX XXX XXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pr-4 pl-4 py-4 bg-pink-50/40 dark:bg-gray-950 border-2 border-pink-100 dark:border-gray-700 rounded-2xl focus:ring-4 focus:ring-pink-100 dark:focus:ring-pink-900/30 outline-none transition-all font-medium text-gray-800 dark:text-gray-100 text-center text-lg"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-pink-500 to-rose-400 text-white py-4 rounded-2xl font-black text-base transition-all shadow-lg shadow-pink-200 dark:shadow-none disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'بحث عن الطلب'}
          </button>
        </form>
      </div>

      {searched && !loading && orders.length > 0 && (
        <div className="space-y-4">
          {orders.map(order => {
            const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.new;
            const orderDate = order.createdAt ? toDate(order.createdAt).toLocaleDateString('ar-IQ') : 'تاريخ غير معروف';
            
            return (
              <motion.div key={order.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-pink-50 dark:border-gray-700 shadow-lg shadow-pink-50/50 dark:shadow-none">
                <div className="flex justify-between items-start mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
                  <div>
                    <span className="text-gray-400 text-xs font-mono block mb-1">#{order.id.slice(-8)}</span>
                    <span className="text-gray-600 dark:text-gray-300 font-bold text-sm">{orderDate}</span>
                  </div>
                  <div className={`flex flex-col items-center justify-center gap-1 bg-gray-50 dark:bg-gray-950 px-4 py-2 rounded-2xl border border-gray-100 dark:border-gray-700`}>
                    <div className={config.color}>{config.icon}</div>
                    <span className={`font-bold text-sm ${config.color}`}>{config.label}</span>
                  </div>
                </div>

                {order.status !== 'cancelled' && (
                  <div className="relative mb-8 mt-2 px-2">
                    <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-100 dark:bg-gray-700 -translate-y-1/2 rounded-full" />
                    <div 
                      className="absolute top-1/2 right-0 h-1 bg-pink-500 -translate-y-1/2 rounded-full transition-all duration-1000"
                      style={{ width: `${((config.step - 1) / 3) * 100}%` }}
                    />
                    <div className="relative flex justify-between">
                      {[1, 2, 3, 4].map(step => (
                        <div key={step} className={`w-4 h-4 rounded-full border-2 transition-colors duration-500 z-10 ${config.step >= step ? 'bg-pink-500 border-pink-500' : 'bg-gray-100 dark:bg-gray-700 border-gray-200 dark:border-gray-600'}`} />
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400 mt-2 font-bold px-1">
                      <span>جديد</span>
                      <span>تجهيز</span>
                      <span>شحن</span>
                      <span>مستلم</span>
                    </div>
                  </div>
                )}

                <div className="space-y-2 mb-4">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-700 dark:text-gray-300">{item.name} <span className="text-gray-400 ml-1">×{item.quantity}</span></span>
                      <span className="font-bold text-gray-900 dark:text-gray-100">{formatPrice(item.price * item.quantity)} د.ع</span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center">
                  <span className="text-gray-500 dark:text-gray-400 font-bold">الإجمالي الكلي:</span>
                  <span className="text-xl font-black text-pink-600 dark:text-pink-400">{formatPrice(order.totalPrice)} د.ع</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

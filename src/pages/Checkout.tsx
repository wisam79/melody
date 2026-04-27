import React, { useState, useRef } from 'react';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { User, Phone, MapPin, Tag, CheckCircle, ChevronLeft } from 'lucide-react';
import { formatPrice } from '../types';
import { normalizeDigits } from '../lib/utils';

type Step = 1 | 2;

const GOVERNORATES = [
  'بغداد','البصرة','نينوى','أربيل','النجف','ذي قار','كركوك',
  'الأنبار','ديالى','المثنى','القادسية','ميسان','واسط',
  'صلاح الدين','دهوك','السليمانية','كربلاء','بابل',
];



/** Strip all non-digit chars then test Iraqi phone format */
function isIraqiPhone(raw: string): boolean {
  const digits = normalizeDigits(raw).replace(/\D/g, '');
  return /^07[3-9]\d{8}$/.test(digits); // 07[3-9] = valid Iraqi mobile prefixes
}

function StepIndicator({ current }: { current: Step }) {
  const steps = [
    { num: 1, label: 'معلومات التوصيل' },
    { num: 2, label: 'مراجعة وتأكيد' },
  ];
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((s, i) => (
        <React.Fragment key={s.num}>
          <div className="flex flex-col items-center gap-1">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm transition-all ${current >= s.num ? 'bg-pink-500 text-white shadow-md shadow-pink-200 dark:shadow-none' : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500'}`}>
              {current > s.num ? <CheckCircle className="w-5 h-5" /> : s.num}
            </div>
            <span className={`text-[10px] font-bold whitespace-nowrap ${current >= s.num ? 'text-pink-600 dark:text-pink-400' : 'text-gray-400 dark:text-gray-500'}`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 mb-4 rounded-full transition-all ${current > s.num ? 'bg-pink-400 dark:bg-pink-500' : 'bg-gray-100 dark:bg-gray-800'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function InputField({ label, icon, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; icon: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{label}</label>
      <div className="relative">
        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-pink-400 dark:text-pink-500">{icon}</div>
        <input {...props} className={`w-full pr-11 pl-4 py-4 bg-pink-50/40 dark:bg-gray-800 border-2 rounded-2xl focus:ring-4 focus:ring-pink-100 dark:focus:ring-pink-900/30 outline-none transition-all font-medium text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 ${error ? 'border-red-300 dark:border-red-800 focus:border-red-400' : 'border-pink-100 dark:border-gray-700 focus:border-pink-400 dark:focus:border-pink-500'}`} />
      </div>
      {error && <p className="text-red-500 text-xs mt-1 font-medium">{error}</p>}
    </div>
  );
}

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const { settings, getDeliveryPrice, instagramDmUrl } = useSettings();
  const navigate = useNavigate();
  const [step, setStep]       = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const submittingRef         = useRef(false); // FIX: double-submit guard
  const [success, setSuccess] = useState(false);
  const [promoCode, setPromoCode]   = useState('');
  const [promoError, setPromoError] = useState('');
  const [discount, setDiscount]     = useState(0);
  const [errors, setErrors]   = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({ customerName: '', phoneNumber: '', governorate: '', notes: '' });

  // Redirect to cart if empty (unless we just succeeded)
  if (items.length === 0 && !success) { navigate('/cart'); return null; }

  // Block checkout when store is closed
  if (!settings.storeOpen && !success) {
    return (
      <div className="max-w-sm mx-auto text-center py-20 px-6">
        <div className="text-5xl mb-4">⛔</div>
        <h2 className="text-xl font-black text-gray-900 dark:text-gray-100 mb-2">{settings.closedMessage}</h2>
        <button onClick={() => navigate('/')} className="mt-6 text-pink-500 dark:text-pink-400 font-bold hover:text-pink-700 dark:hover:text-pink-300 transition-colors">← العودة للمتجر</button>
      </div>
    );
  }

  // FIX: Round both values to avoid floating-point display glitches
  const discountAmount = Math.round(total * discount);
  const subtotalAfterDiscount = discount > 0 ? total - discountAmount : total;
  const deliveryPrice = getDeliveryPrice(subtotalAfterDiscount);
  const finalPrice = subtotalAfterDiscount + deliveryPrice;

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    const name = formData.customerName.trim();
    if (!name)          e.customerName = 'الاسم مطلوب';
    else if (name.length < 3) e.customerName = 'الاسم يجب أن يكون 3 أحرف على الأقل';

    // FIX: Strip all non-digit chars before phone validation
    if (!formData.phoneNumber.trim()) {
      e.phoneNumber = 'رقم الهاتف مطلوب';
    } else if (!isIraqiPhone(formData.phoneNumber)) {
      e.phoneNumber = 'رقم الهاتف غير صحيح — يجب أن يبدأ بـ 073 / 074 / 075 / 078 / 079 / 077';
    }

    if (!formData.governorate) e.governorate = 'يرجى اختيار المحافظة';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) setStep(2);
  };

  const handleSubmit = async () => {
    // FIX: Hard guard against double-submit (race condition protection)
    if (submittingRef.current || loading) return;

    // Rate Limiting: Prevent spam submissions
    const lastOrderTime = localStorage.getItem('melody_last_order_time');
    if (lastOrderTime) {
      const timeDiff = Date.now() - parseInt(lastOrderTime, 10);
      if (timeDiff < 60000) { // 60 seconds cooldown
        toast.error('يرجى الانتظار دقيقة واحدة قبل إرسال طلب جديد ⏳');
        return;
      }
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      // FIX: Re-validate form before submitting (step-2 edge case)
      if (!validate()) { setStep(1); return; }

      const ref = doc(collection(db, 'orders'));
      const orderData: Record<string, unknown> = {
        customerName: formData.customerName.trim(),
        phoneNumber:  normalizeDigits(formData.phoneNumber).replace(/\D/g, ''), // store normalized
        governorate:  formData.governorate,
        totalPrice:   finalPrice,
        deliveryPrice: deliveryPrice,
        status:       'new',
        items,
        createdAt:    serverTimestamp(),
      };
      // Only include notes if the user actually typed something (Firestore rule: optional field)
      if (formData.notes.trim()) {
        orderData.notes = formData.notes.trim();
      }

      await setDoc(ref, orderData);
      localStorage.setItem('melody_last_order_time', Date.now().toString());
      clearCart();
      setSuccess(true);
      toast.success('تم إرسال طلبك بنجاح! 🎉');
    } catch (err) {
      toast.error('حدث خطأ، يرجى المحاولة مجدداً.');
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const applyPromo = () => {
    setPromoError('');
    const code = promoCode.trim().toUpperCase();
    if (!code) { setPromoError('أدخلي كود الخصم أولاً'); return; }

    // Lookup from Firestore settings (real-time synced)
    const rate = settings.promoCodes[code];
    if (rate !== undefined) {
      if (discount > 0 && discount === rate) {
        setPromoError('هذا الكود مطبّق مسبقاً');
        return;
      }
      setDiscount(Number(rate));
      toast.success(`🎉 تم تفعيل خصم ${Number(rate) * 100}%!`);
    } else {
      setDiscount(0);
      setPromoError('كود الخصم غير صالح أو منتهي الصلاحية.');
    }
  };

  // ── Success screen ─────────────────────────────────────────────────
  if (success) {
    return (
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="max-w-sm mx-auto text-center py-16 px-6 bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-xl shadow-pink-100 dark:shadow-none border border-pink-50 dark:border-gray-700 mt-8"
      >
        <motion.div
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring', stiffness: 300 }}
          className="w-24 h-24 bg-gradient-to-br from-pink-100 to-rose-50 dark:from-pink-900/30 dark:to-rose-900/30 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-pink-100 dark:border-gray-700"
        >
          <CheckCircle className="w-12 h-12 text-pink-500 dark:text-pink-400" />
        </motion.div>
        <h2 className="text-3xl font-black text-gray-900 dark:text-gray-100 mb-3">شكراً لطلبك! 🌸</h2>
        <p className="text-gray-500 dark:text-gray-400 font-medium mb-8 leading-relaxed text-sm">
          استلمنا طلبك وسنتواصل معك قريباً لتأكيد التوصيل إلى{' '}
          <span className="text-pink-600 dark:text-pink-400 font-bold">{formData.governorate}</span>.
        </p>
        <div className="space-y-3">
          <button
            onClick={() => navigate('/')}
            className="w-full bg-gradient-to-r from-pink-500 to-rose-400 text-white py-4 rounded-2xl font-bold hover:from-pink-600 hover:to-rose-500 transition-all shadow-lg shadow-pink-200"
          >
            العودة للمتجر 🛍️
          </button>
          <a
            href={instagramDmUrl}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl font-bold hover:opacity-90 transition-all text-sm text-white"
            style={{ background: 'linear-gradient(135deg, #f58529 0%, #dd2a7b 40%, #8134af 70%, #515bd4 100%)' }}
          >
            <svg className="w-5 h-5" fill="white" viewBox="0 0 24 24">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
            </svg>
            تواصلي معنا عبر إنستجرام
          </a>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="max-w-2xl mx-auto">
      <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-xl shadow-pink-100/60 dark:shadow-none border border-pink-50 dark:border-gray-700 p-6 sm:p-10">
        <h1 className="text-2xl font-black text-center text-gray-900 dark:text-gray-100 mb-2">إتمام الطلب 🎀</h1>
        <p className="text-center text-gray-400 dark:text-gray-500 text-sm mb-6">خطوتان فقط للحصول على طلبك</p>
        <StepIndicator current={step} />

        {/* ── Step 1: Shipping info ──────────────────────────────── */}
        {step === 1 && (
          <form onSubmit={handleNext} className="space-y-5" noValidate>
            <InputField
              label="الاسم الكامل" icon={<User className="w-4 h-4" />}
              required type="text" maxLength={100} autoComplete="name"
              value={formData.customerName} onChange={e => setFormData({ ...formData, customerName: e.target.value })}
              placeholder="الاسم الثلاثي" error={errors.customerName}
            />
            <InputField
              label="رقم الهاتف" icon={<Phone className="w-4 h-4" />}
              required type="tel" dir="ltr" maxLength={15} autoComplete="tel"
              value={formData.phoneNumber} onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
              placeholder="07XX XXX XXXX" error={errors.phoneNumber}
            />
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">المحافظة</label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-pink-400 dark:text-pink-500"><MapPin className="w-4 h-4" /></div>
                <select
                  required value={formData.governorate}
                  onChange={e => { setFormData({ ...formData, governorate: e.target.value }); setErrors(prev => ({ ...prev, governorate: '' })); }}
                  className={`w-full pr-11 pl-4 py-4 bg-pink-50/40 dark:bg-gray-800 border-2 rounded-2xl outline-none appearance-none font-medium text-gray-800 dark:text-gray-100 focus:ring-4 focus:ring-pink-100 dark:focus:ring-pink-900/30 transition-all ${errors.governorate ? 'border-red-300 dark:border-red-800' : 'border-pink-100 dark:border-gray-700 focus:border-pink-400 dark:focus:border-pink-500'}`}
                >
                  <option value="" disabled>اختر المحافظة...</option>
                  {GOVERNORATES.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              {errors.governorate && <p className="text-red-500 text-xs mt-1 font-medium">{errors.governorate}</p>}
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                ملاحظات <span className="text-gray-400 dark:text-gray-500 font-normal">(اختياري)</span>
              </label>
              <textarea
                rows={2} maxLength={300}
                value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-3 bg-pink-50/40 dark:bg-gray-800 border-2 border-pink-100 dark:border-gray-700 rounded-2xl focus:border-pink-400 dark:focus:border-pink-500 focus:ring-4 focus:ring-pink-100 dark:focus:ring-pink-900/30 outline-none transition-all resize-none font-medium text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                placeholder="أي تفاصيل إضافية للتوصيل..."
              />
              <p className="text-gray-400 dark:text-gray-500 text-[10px] mt-0.5 text-left">{formData.notes.length}/300</p>
            </div>
            <button type="submit" className="w-full bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white py-4 rounded-2xl font-black text-base transition-all shadow-lg shadow-pink-200 dark:shadow-none flex items-center justify-center gap-2">
              التالي: مراجعة الطلب <ChevronLeft className="w-5 h-5" />
            </button>
          </form>
        )}

        {/* ── Step 2: Review & confirm ──────────────────────────── */}
        {step === 2 && (
          <div className="space-y-5">
            {/* Delivery info summary */}
            <div className="bg-pink-50/50 dark:bg-gray-800/50 rounded-2xl p-4 border border-pink-100 dark:border-gray-700 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">الاسم</span><span className="font-bold dark:text-gray-100">{formData.customerName}</span></div>
              <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">الهاتف</span><span className="font-bold dark:text-gray-100" dir="ltr">{formData.phoneNumber}</span></div>
              <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">المحافظة</span><span className="font-bold dark:text-gray-100">{formData.governorate}</span></div>
              {formData.notes.trim() && (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">ملاحظات</span>
                  <span className="font-bold text-left max-w-[60%] text-gray-700 dark:text-gray-300">{formData.notes.trim()}</span>
                </div>
              )}
              <button onClick={() => setStep(1)} className="text-pink-500 dark:text-pink-400 text-xs font-bold hover:text-pink-700 dark:hover:text-pink-300 mt-1">✏️ تعديل المعلومات</button>
            </div>

            {/* Order items */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 space-y-2">
              <p className="text-xs text-gray-500 dark:text-gray-400 font-bold mb-3">عناصر الطلب ({items.length})</p>
              {items.map(i => (
                <div key={i.productId} className="flex justify-between text-sm">
                  <span className="text-gray-700 dark:text-gray-300">{i.name} <span className="text-gray-400 dark:text-gray-500">×{i.quantity}</span></span>
                  <span className="font-bold text-gray-900 dark:text-gray-100">{formatPrice(i.price * i.quantity)} د.ع</span>
                </div>
              ))}
            </div>

            {/* Promo code */}
            <div className="space-y-1">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none"><Tag className="w-4 h-4 text-pink-300 dark:text-pink-600" /></div>
                  <input
                    type="text"
                    placeholder="كوبون الخصم"
                    value={promoCode}
                    onChange={e => { setPromoCode(e.target.value.toUpperCase()); setPromoError(''); }}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), applyPromo())}
                    maxLength={20}
                    className={`w-full pr-9 pl-4 py-3 bg-white dark:bg-gray-800 border-2 rounded-xl outline-none text-sm font-bold text-center transition-all dark:text-white ${promoError ? 'border-red-300 dark:border-red-800' : discount > 0 ? 'border-green-300 dark:border-green-800' : 'border-pink-100 dark:border-gray-700 focus:border-pink-300 dark:focus:border-pink-600'}`}
                    dir="ltr"
                    aria-label="كود الخصم"
                  />
                </div>
                <button
                  onClick={applyPromo}
                  disabled={discount > 0}
                  className="bg-gray-900 dark:bg-gray-700 text-white px-5 py-3 rounded-xl font-bold hover:bg-gray-800 dark:hover:bg-gray-600 transition-colors text-sm shrink-0 disabled:bg-gray-400 dark:disabled:bg-gray-800 disabled:cursor-not-allowed"
                >
                  {discount > 0 ? '✓ مُطبّق' : 'تطبيق'}
                </button>
              </div>
              {promoError && <p className="text-red-500 text-xs font-medium">{promoError}</p>}
              {discount > 0 && <p className="text-green-600 text-xs font-bold">✅ خصم {discount * 100}% مفعّل</p>}
            </div>

            {/* Price summary */}
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 space-y-2.5">
              <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                <span>المجموع</span>
                <span className="font-medium dark:text-gray-300">{formatPrice(total)} د.ع</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-green-600 dark:text-green-400 font-bold">
                  <span>خصم {discount * 100}%</span>
                  <span>-{formatPrice(discountAmount)} د.ع</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                <span>التوصيل</span>
                {deliveryPrice === 0 ? (
                  <span className="text-green-600 dark:text-green-400 font-bold">مجاني ✨</span>
                ) : (
                  <span className="font-bold text-gray-700 dark:text-gray-300">{formatPrice(deliveryPrice)} د.ع</span>
                )}
              </div>
              {settings.freeDeliveryThreshold > 0 && deliveryPrice > 0 && (
                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">
                  أضيفي {formatPrice(settings.freeDeliveryThreshold - subtotalAfterDiscount)} د.ع للحصول على توصيل مجاني 🚚
                </p>
              )}
              <div className="flex justify-between text-base pt-2 border-t border-gray-200 dark:border-gray-700 mt-1">
                <span className="font-black text-gray-900 dark:text-gray-100">المبلغ الإجمالي</span>
                <span className="font-black text-pink-600 dark:text-pink-400 text-xl">{formatPrice(finalPrice)} <span className="text-sm">د.ع</span></span>
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 disabled:from-gray-200 disabled:to-gray-100 disabled:text-gray-400 dark:disabled:from-gray-700 dark:disabled:to-gray-800 dark:disabled:text-gray-500 text-white py-4 rounded-2xl font-black text-base transition-all shadow-xl shadow-pink-200 dark:shadow-none flex justify-center items-center gap-3"
              aria-busy={loading}
            >
              {loading
                ? <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> جاري الإرسال...</>
                : '✅ تأكيد الطلب نهائياً'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

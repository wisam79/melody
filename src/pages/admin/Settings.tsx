import React, { useState, useEffect } from 'react';
import { useSettings, StoreSettings, DEFAULT_SETTINGS } from '../../contexts/SettingsContext';
import { toast } from 'sonner';
import { Save, Truck, Instagram, Tag, Megaphone, Store, Plus, X, RefreshCw } from 'lucide-react';
import { formatPrice } from '../../types';

function SectionCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-800 flex items-center gap-3">
        <div className="text-pink-400">{icon}</div>
        <h3 className="font-bold text-white text-sm">{title}</h3>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="mb-1.5">
      <label className="text-sm font-bold text-gray-300">{label}</label>
      {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
    </div>
  );
}

function NumberInput({ value, onChange, suffix, min = 0 }: { value: number; onChange: (v: number) => void; suffix?: string; min?: number }) {
  return (
    <div className="relative">
      <input
        type="number" min={min} value={value}
        onChange={e => onChange(Math.max(min, Number(e.target.value)))}
        className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white font-bold focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 outline-none transition-all"
        dir="ltr"
      />
      {suffix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs font-bold">{suffix}</span>}
    </div>
  );
}

export default function Settings() {
  const { settings, saveSettings, loading } = useSettings();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState(10);

  // Sync form when settings load from Firestore
  useEffect(() => { if (!loading) setForm(settings); }, [settings, loading]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSettings(form);
      toast.success('تم حفظ الإعدادات بنجاح ✅');
    } catch {
      toast.error('فشل حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const addPromoCode = () => {
    const code = newPromoCode.trim().toUpperCase();
    if (!code) { toast.error('أدخل كود الخصم'); return; }
    if (code.length < 3) { toast.error('الكود يجب أن يكون 3 أحرف على الأقل'); return; }
    if (form.promoCodes[code] !== undefined) { toast.error('هذا الكود موجود مسبقاً'); return; }
    if (newPromoDiscount <= 0 || newPromoDiscount > 90) { toast.error('نسبة الخصم يجب أن تكون بين 1-90%'); return; }
    setForm(prev => ({
      ...prev,
      promoCodes: { ...prev.promoCodes, [code]: newPromoDiscount / 100 },
    }));
    setNewPromoCode('');
    setNewPromoDiscount(10);
  };

  const removePromoCode = (code: string) => {
    setForm(prev => {
      const updated = { ...prev.promoCodes };
      delete updated[code];
      return { ...prev, promoCodes: updated };
    });
  };

  const resetToDefaults = () => {
    setForm(DEFAULT_SETTINGS);
    toast.info('تم إعادة الإعدادات الافتراضية — احفظ لتطبيقها');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-500" />
      </div>
    );
  }

  const hasChanges = JSON.stringify(form) !== JSON.stringify(settings);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">⚙️ إعدادات المتجر</h2>
          <p className="text-gray-500 text-xs mt-1">تعديلات فورية بدون إعادة نشر</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetToDefaults}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 text-xs font-bold transition-all"
          >
            <RefreshCw size={14} /> افتراضي
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold text-sm transition-all shadow-lg shadow-pink-900/20"
          >
            <Save size={16} />
            {saving ? 'جاري الحفظ...' : hasChanges ? 'حفظ التغييرات' : 'لا يوجد تغييرات'}
          </button>
        </div>
      </div>

      {hasChanges && (
        <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-xl px-4 py-2.5 text-yellow-400 text-xs font-bold flex items-center gap-2">
          ⚠️ لديك تغييرات غير محفوظة — اضغط &quot;حفظ التغييرات&quot; لتطبيقها فوراً
        </div>
      )}

      {/* ── Delivery ────────────────────────────────────────────── */}
      <SectionCard title="التوصيل" icon={<Truck size={18} />}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel label="سعر التوصيل" hint="السعر الأساسي بالدينار العراقي" />
            <NumberInput
              value={form.deliveryPrice}
              onChange={v => setForm({ ...form, deliveryPrice: v })}
              suffix="د.ع"
            />
          </div>
          <div>
            <FieldLabel label="حد التوصيل المجاني" hint="0 = لا يوجد توصيل مجاني" />
            <NumberInput
              value={form.freeDeliveryThreshold}
              onChange={v => setForm({ ...form, freeDeliveryThreshold: v })}
              suffix="د.ع"
            />
          </div>
        </div>
        {form.freeDeliveryThreshold > 0 && (
          <p className="text-green-400 text-xs font-bold bg-green-900/20 px-3 py-2 rounded-lg">
            ✅ التوصيل مجاني للطلبات فوق {formatPrice(form.freeDeliveryThreshold)} د.ع
          </p>
        )}
      </SectionCard>

      {/* ── Instagram ───────────────────────────────────────────── */}
      <SectionCard title="إنستجرام" icon={<Instagram size={18} />}>
        <div>
          <FieldLabel label="اسم الحساب" hint="بدون @ — يُستخدم في زر التواصل وصفحة تأكيد الطلب" />
          <div className="relative">
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">@</span>
            <input
              type="text" value={form.instagramHandle}
              onChange={e => setForm({ ...form, instagramHandle: e.target.value.trim() })}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl pr-8 pl-4 py-3 text-white font-bold focus:border-pink-500 outline-none transition-all"
              dir="ltr" placeholder="w9_w9_0"
            />
          </div>
        </div>
      </SectionCard>

      {/* ── Promo codes ─────────────────────────────────────────── */}
      <SectionCard title="أكواد الخصم" icon={<Tag size={18} />}>
        {/* Existing codes */}
        <div className="space-y-2">
          {Object.entries(form.promoCodes).map(([code, rate]) => (
            <div key={code} className="flex items-center justify-between bg-gray-800 rounded-xl px-4 py-3 group">
              <div className="flex items-center gap-3">
                <span className="font-mono font-black text-white text-sm bg-gray-700 px-3 py-1 rounded-lg">{code}</span>
                <span className="text-green-400 font-bold text-sm">خصم {Math.round(Number(rate) * 100)}%</span>
              </div>
              <button
                onClick={() => removePromoCode(code)}
                className="text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>
          ))}
          {Object.keys(form.promoCodes).length === 0 && (
            <p className="text-gray-500 text-xs text-center py-3">لا توجد أكواد خصم حالياً</p>
          )}
        </div>

        {/* Add new code */}
        <div className="flex gap-2 pt-2 border-t border-gray-800">
          <input
            type="text" placeholder="كود جديد" value={newPromoCode}
            onChange={e => setNewPromoCode(e.target.value.toUpperCase())}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white font-bold text-sm focus:border-pink-500 outline-none"
            dir="ltr" maxLength={20}
          />
          <div className="relative w-24">
            <input
              type="number" min={1} max={90} value={newPromoDiscount}
              onChange={e => setNewPromoDiscount(Number(e.target.value))}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white font-bold text-sm focus:border-pink-500 outline-none"
              dir="ltr"
            />
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs">%</span>
          </div>
          <button
            onClick={addPromoCode}
            className="bg-pink-600 hover:bg-pink-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-1 shrink-0 transition-colors"
          >
            <Plus size={16} /> إضافة
          </button>
        </div>
      </SectionCard>

      {/* ── Announcement ────────────────────────────────────────── */}
      <SectionCard title="شريط الإعلانات" icon={<Megaphone size={18} />}>
        <div>
          <FieldLabel label="نص الإعلان" hint="يظهر في الشريط العلوي للمتجر" />
          <textarea
            rows={2} value={form.announcementText}
            onChange={e => setForm({ ...form, announcementText: e.target.value })}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white font-bold text-sm focus:border-pink-500 outline-none transition-all resize-none"
            maxLength={200} dir="rtl"
          />
          <p className="text-gray-600 text-[10px] text-left mt-0.5">{form.announcementText.length}/200</p>
        </div>
      </SectionCard>

      {/* ── Store status ────────────────────────────────────────── */}
      <SectionCard title="حالة المتجر" icon={<Store size={18} />}>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-white text-sm">المتجر {form.storeOpen ? 'مفتوح' : 'مغلق'}</p>
            <p className="text-gray-500 text-xs mt-0.5">عند الإغلاق يظهر رسالة للزوار ولا يمكنهم الطلب</p>
          </div>
          <button
            onClick={() => setForm({ ...form, storeOpen: !form.storeOpen })}
            className={`relative w-14 h-7 rounded-full transition-all duration-300 ${form.storeOpen ? 'bg-green-500' : 'bg-red-500'}`}
          >
            <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-all duration-300 ${form.storeOpen ? 'left-0.5' : 'left-7'}`} />
          </button>
        </div>
        {!form.storeOpen && (
          <div>
            <FieldLabel label="رسالة الإغلاق" />
            <input
              type="text" value={form.closedMessage}
              onChange={e => setForm({ ...form, closedMessage: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white font-bold text-sm focus:border-pink-500 outline-none"
              maxLength={100}
            />
          </div>
        )}
      </SectionCard>
    </div>
  );
}

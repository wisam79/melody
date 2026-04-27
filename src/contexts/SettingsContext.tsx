import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

// ── Types ─────────────────────────────────────────────────────────────
export interface StoreSettings {
  deliveryPrice: number;           // سعر التوصيل بالدينار العراقي
  freeDeliveryThreshold: number;   // الحد الأدنى للتوصيل المجاني (0 = لا يوجد)
  instagramHandle: string;         // اسم حساب انستجرام (بدون @)
  promoCodes: Record<string, number>; // { MELODY10: 0.10 }
  announcementText: string;        // نص شريط الإعلانات
  storeOpen: boolean;              // هل المتجر مفتوح؟
  closedMessage: string;           // رسالة الإغلاق
}

export const DEFAULT_SETTINGS: StoreSettings = {
  deliveryPrice: 5000,
  freeDeliveryThreshold: 0,
  instagramHandle: 'w9_w9_0',
  promoCodes: { MELODY10: 0.10 },
  announcementText: '🌸 مرحباً بكم في متجر ميلودي | توصيل لجميع محافظات العراق | التوصيل يُحدَّد عند التواصل',
  storeOpen: true,
  closedMessage: 'المتجر مغلق مؤقتاً، سنعود قريباً 🌸',
};

interface SettingsContextType {
  settings: StoreSettings;
  loading: boolean;
  saveSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  /** Computed delivery cost for a given subtotal */
  getDeliveryPrice: (subtotal: number) => number;
  /** Instagram DM URL */
  instagramDmUrl: string;
}

const SettingsContext = createContext<SettingsContextType>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  saveSettings: async () => {},
  getDeliveryPrice: () => DEFAULT_SETTINGS.deliveryPrice,
  instagramDmUrl: `https://ig.me/m/${DEFAULT_SETTINGS.instagramHandle}`,
});

const SETTINGS_DOC = 'store';

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ref = doc(db, 'settings', SETTINGS_DOC);
    const unsub = onSnapshot(ref, snap => {
      if (snap.exists()) {
        // Merge with defaults so missing fields don't break the app
        setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as Partial<StoreSettings>) });
      } else {
        setSettings(DEFAULT_SETTINGS);
      }
      setLoading(false);
    }, () => {
      // On error (offline / permissions) fall back to defaults silently
      setSettings(DEFAULT_SETTINGS);
      setLoading(false);
    });
    return unsub;
  }, []);

  const saveSettings = async (patch: Partial<StoreSettings>) => {
    const ref = doc(db, 'settings', SETTINGS_DOC);
    await setDoc(ref, patch, { merge: true });
  };

  const getDeliveryPrice = (subtotal: number): number => {
    if (settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold) return 0;
    return settings.deliveryPrice;
  };

  const instagramDmUrl = `https://ig.me/m/${settings.instagramHandle}`;

  return (
    <SettingsContext.Provider value={{ settings, loading, saveSettings, getDeliveryPrice, instagramDmUrl }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}

import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSPrompt, setShowIOSPrompt] = useState(false);

  useEffect(() => {
    // Detect iOS
    const isIosDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIosDevice);

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      return; // Already installed
    }

    if (isIosDevice) {
      // Check if user dismissed prompt recently (using localStorage)
      const dismissed = localStorage.getItem('ios_pwa_dismissed');
      if (!dismissed) {
        setShowIOSPrompt(true);
      }
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      const dismissed = localStorage.getItem('pwa_dismissed');
      if (!dismissed) {
        setShowPrompt(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIOSPrompt(false);
    localStorage.setItem(isIOS ? 'ios_pwa_dismissed' : 'pwa_dismissed', 'true');
  };

  return (
    <AnimatePresence>
      {(showPrompt || showIOSPrompt) && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          className="fixed top-0 left-0 right-0 z-[100] px-4 py-4 sm:px-6 pointer-events-none"
        >
          <div className="bg-white dark:bg-gray-800 shadow-2xl shadow-pink-200/50 dark:shadow-none border-b-4 border-pink-500 rounded-2xl p-4 flex items-center justify-between gap-4 max-w-lg mx-auto pointer-events-auto relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-pink-100 dark:bg-pink-900/20 rounded-full blur-2xl -mr-10 -mt-10" />
            
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-gray-700 dark:to-gray-600 rounded-xl flex items-center justify-center text-pink-500 shrink-0 border border-pink-200 dark:border-gray-600 shadow-inner">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-sm text-gray-900 dark:text-white">تثبيت تطبيق ميلودي 🌸</h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                  {showPrompt ? 'أضيفي المتجر للشاشة الرئيسية لتجربة تسوق أسرع.' : 'اضغطي على أيقونة المشاركة ثم "إضافة للشاشة الرئيسية" لتثبيت التطبيق.'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 relative z-10 shrink-0">
              {showPrompt && (
                <button
                  onClick={handleInstall}
                  className="bg-pink-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-pink-500 transition-colors shadow-lg shadow-pink-500/30"
                >
                  تثبيت
                </button>
              )}
              <button
                onClick={handleDismiss}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

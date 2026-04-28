import React, { useState, useEffect } from 'react';
import { loginWithGoogle, auth } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { Shield, Loader2 } from 'lucide-react';
import { getRedirectResult } from 'firebase/auth';

export default function Login() {
  const { user, isAdmin } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Handle any lingering redirect result (legacy, safe to keep)
  useEffect(() => {
    getRedirectResult(auth).catch(() => {
      // Silently ignore — we now use popup, redirect errors are irrelevant
    });
  }, []);

  if (user && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      // Popup resolves immediately — no redirect needed
    } catch (err: any) {
      // User closed the popup — not a real error, ignore it
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        setLoading(false);
        return;
      }
      if (err.code === 'auth/popup-blocked') {
        setError('تم حجب نافذة تسجيل الدخول من قِبل المتصفح. يرجى السماح بالنوافذ المنبثقة لهذا الموقع.');
      } else if (err.code === 'auth/internal-error') {
        setError('حدث خطأ داخلي. يرجى التأكد من تفعيل تسجيل الدخول بواسطة Google في Firebase.');
      } else {
        setError(err.message || 'فشل تسجيل الدخول. حاول مرة أخرى.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fff5f7] flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl shadow-xl overflow-hidden border border-pink-100">
        <div className="bg-gradient-to-br from-pink-500 to-rose-500 p-8 text-center text-white">
          <div className="bg-white/20 backdrop-blur-sm w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/30">
            <Shield size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold">لوحة إدارة المتجر</h1>
          <p className="text-pink-100 mt-2 text-sm">التسجيل مسموح للمدير فقط</p>
        </div>
        
        <div className="p-8">
          {error && (
             <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm mb-6 text-center border border-red-100 font-medium">
               {error}
             </div>
          )}
          
          {user && !isAdmin ? (
            <div className="text-center text-gray-600 mb-6 font-medium">
              حسابك ({user.email}) غير مصرح له بالدخول للوحة التحكم.
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-white border-2 border-pink-100 hover:bg-pink-50 hover:border-pink-200 text-gray-800 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-pink-500" />
                  <span>جاري تسجيل الدخول...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  الدخول بواسطة Google
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

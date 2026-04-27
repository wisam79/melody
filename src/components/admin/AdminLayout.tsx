import React from 'react';
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, LayoutDashboard, PackageSearch, ExternalLink, Store, Settings } from 'lucide-react';
import { logout } from '../../lib/firebase';
import { toast } from 'sonner';

export default function AdminLayout() {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-500" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    if (location.pathname !== '/admin/login') return <Navigate to="/admin/login" replace />;
  }
  if (user && isAdmin && location.pathname === '/admin/login') return <Navigate to="/admin" replace />;
  if (location.pathname === '/admin/login') return <Outlet />;

  const navItems = [
    { to: '/admin', label: 'الطلبات', icon: <LayoutDashboard size={18} />, exact: true },
    { to: '/admin/products', label: 'المنتجات', icon: <PackageSearch size={18} /> },
    { to: '/admin/settings', label: 'الإعدادات', icon: <Settings size={18} /> },
  ];

  const isActive = (to: string, exact?: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const handleLogout = async () => {
    await logout();
    toast.success('تم تسجيل الخروج');
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col md:flex-row" dir="rtl">
      {/* Sidebar */}
      <aside className="w-full md:w-60 bg-gray-900 text-white flex flex-col shrink-0 md:min-h-screen border-l border-gray-800">
        {/* Brand */}
        <div className="px-5 py-5 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-pink-600 rounded-xl flex items-center justify-center shrink-0">
              <Store size={18} className="text-white" />
            </div>
            <div>
              <p className="font-black text-white text-sm leading-none">لوحة التحكم</p>
              <p className="text-gray-400 text-[10px] mt-0.5 truncate max-w-[130px]">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, label, icon, exact }) => (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                isActive(to, exact)
                  ? 'bg-pink-600 text-white shadow-lg shadow-pink-900/30'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {icon} {label}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-gray-800 space-y-1">
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:bg-gray-800 hover:text-white rounded-xl transition-colors text-sm font-bold"
          >
            <ExternalLink size={16} /> عرض المتجر
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:bg-red-900/20 hover:text-red-300 rounded-xl transition-colors text-sm font-bold"
          >
            <LogOut size={16} /> تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-x-hidden">
        <header className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between shrink-0">
          <h1 className="text-base font-bold text-white">
            {location.pathname === '/admin/products' ? '📦 إدارة المنتجات' : location.pathname === '/admin/settings' ? '⚙️ إعدادات المتجر' : '📋 إدارة الطلبات'}
          </h1>
          <div className="text-xs text-gray-500 font-medium">
            {new Date().toLocaleDateString('ar-IQ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>
        <div className="flex-1 p-4 sm:p-6 bg-gray-950">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

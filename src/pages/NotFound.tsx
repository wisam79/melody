import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { motion } from 'motion/react';

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="text-8xl mb-4">🥺</div>
        <h1 className="text-4xl font-black text-gray-900">أوه لا!</h1>
        <p className="text-gray-500 max-w-md mx-auto text-lg">
          يبدو أن الصفحة التي تبحثين عنها غير موجودة أو تم نقلها.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-pink-500 text-white px-8 py-3.5 rounded-2xl font-bold hover:bg-pink-600 transition-all shadow-md shadow-pink-200"
        >
          <Home className="w-5 h-5" />
          العودة للرئيسية
        </Link>
      </motion.div>
    </div>
  );
}

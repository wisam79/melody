import React, { useEffect, useState } from 'react';
import { collection, query, documentId, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import { ProductCard } from './ProductCard';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { Clock, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';

export function RecentlyViewed() {
  const { viewedIds, clearRecentlyViewed } = useRecentlyViewed();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchViewed() {
      if (viewedIds.length === 0) {
        setProducts([]);
        return;
      }
      setLoading(true);
      try {
        // Firestore 'in' query allows up to 10 items
        const q = query(
          collection(db, 'products'),
          where(documentId(), 'in', viewedIds.slice(0, 10))
        );
        const snap = await getDocs(q);
        const fetched = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Product[];
        
        // Sort them to match the viewedIds order (most recent first)
        const sorted = fetched.sort((a, b) => viewedIds.indexOf(a.id) - viewedIds.indexOf(b.id));
        setProducts(sorted);
      } catch (err) {
        console.error('Error fetching recently viewed', err);
      } finally {
        setLoading(false);
      }
    }
    
    fetchViewed();
  }, [viewedIds]);

  if (viewedIds.length === 0) return null;

  return (
    <div className="mt-16 border-t-2 border-pink-100/50 dark:border-gray-800 pt-10">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-pink-400 dark:text-pink-500" />
          <h2 className="text-xl font-black text-gray-800 dark:text-gray-100">شوهدت مؤخراً</h2>
        </div>
        <button 
          onClick={clearRecentlyViewed}
          className="text-xs font-bold text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 flex items-center gap-1 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" /> مسح القائمة
        </button>
      </div>

      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="min-w-[200px] sm:min-w-[240px] h-64 skeleton-pink dark:opacity-20 rounded-2xl shrink-0" />
          ))}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-6 snap-x custom-scrollbar">
          {products.map(product => (
            <motion.div 
              key={product.id} 
              className="min-w-[200px] w-1/2 sm:min-w-[240px] sm:w-[240px] shrink-0 snap-start"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <ProductCard product={product} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

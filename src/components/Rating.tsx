import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { doc, runTransaction } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import { toast } from 'sonner';
import { motion } from 'motion/react';

interface RatingProps {
  product: Product;
  onRated?: (newRating: number, newCount: number) => void;
}

export function Rating({ product, onRated }: RatingProps) {
  const [hovered, setHovered] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  
  const rating = product.rating || 0;
  const reviewCount = product.reviewCount || 0;
  
  // Use localStorage to prevent multiple ratings from the same device
  const hasRated = localStorage.getItem(`rated_${product.id}`) === 'true';

  const handleRate = async (value: number) => {
    if (hasRated || submitting) return;
    setSubmitting(true);
    try {
      const docRef = doc(db, 'products', product.id);
      
      let newRating = value;
      let newReviewCount = 1;

      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(docRef);
        if (!snap.exists()) throw new Error('Product not found');
        
        const data = snap.data();
        const currentRating = data.rating || 0;
        const currentCount = data.reviewCount || 0;
        
        newReviewCount = currentCount + 1;
        newRating = ((currentRating * currentCount) + value) / newReviewCount;
        
        transaction.update(docRef, {
          rating: newRating,
          reviewCount: newReviewCount
        });
      });
      
      localStorage.setItem(`rated_${product.id}`, 'true');
      toast.success('شكراً لتقييمك! ✨');
      if (onRated) onRated(newRating, newReviewCount);
      
    } catch (err) {
      console.error('Error submitting rating:', err);
      toast.error('حدث خطأ أثناء إرسال التقييم');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(star => (
          <button
            key={star}
            disabled={hasRated || submitting}
            onMouseEnter={() => !hasRated && setHovered(star)}
            onMouseLeave={() => !hasRated && setHovered(0)}
            onClick={(e) => { e.stopPropagation(); handleRate(star); }}
            className={`transition-all ${hasRated || submitting ? 'cursor-default' : 'cursor-pointer hover:scale-110'}`}
          >
            <Star
              className={`w-4 h-4 ${(hovered ? star <= hovered : star <= Math.round(rating)) 
                ? 'fill-amber-400 text-amber-400' 
                : 'fill-transparent text-gray-300 dark:text-gray-600'}`}
            />
          </button>
        ))}
      </div>
      <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
        {rating > 0 ? rating.toFixed(1) : 'جديد'}
        {reviewCount > 0 && <span className="mr-1 font-medium text-gray-400 dark:text-gray-500">({reviewCount})</span>}
      </span>
    </div>
  );
}

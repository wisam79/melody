import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'melody_recently_viewed';
const MAX_ITEMS = 10;

export function useRecentlyViewed() {
  const [viewedIds, setViewedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setViewedIds(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to parse recently viewed', e);
    }
  }, []);

  const addViewedProduct = useCallback((productId: string) => {
    setViewedIds(prev => {
      // Remove if it exists to push it to the front
      const filtered = prev.filter(id => id !== productId);
      return [productId, ...filtered].slice(0, MAX_ITEMS);
    });
  }, []);

  useEffect(() => {
    if (viewedIds.length === 0) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(viewedIds));
    } catch (e) {
      console.error('Failed to save recently viewed', e);
    }
  }, [viewedIds]);

  const clearRecentlyViewed = useCallback(() => {
    setViewedIds([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    viewedIds,
    addViewedProduct,
    clearRecentlyViewed
  };
}

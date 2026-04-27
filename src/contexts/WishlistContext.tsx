import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Product } from '../types';

interface WishlistContextType {
  wishlist: Product[];
  addToWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
}

const MAX_WISHLIST = 100;

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

function isValidProduct(p: unknown): p is Product {
  if (!p || typeof p !== 'object') return false;
  const obj = p as Record<string, unknown>;
  return (
    typeof obj.id    === 'string' && obj.id.length    > 0 &&
    typeof obj.name  === 'string' && obj.name.length  > 0 &&
    typeof obj.price === 'number' && obj.price         >= 0
  );
}

function loadWishlist(): Product[] {
  try {
    const raw = localStorage.getItem('melody_wishlist');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidProduct).slice(0, MAX_WISHLIST);
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<Product[]>(loadWishlist);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    try {
      localStorage.setItem('melody_wishlist', JSON.stringify(wishlist));
    } catch {
      console.warn('Could not persist wishlist to localStorage');
    }
  }, [wishlist]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'melody_wishlist' && e.newValue) {
        try { setWishlist(JSON.parse(e.newValue)); } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const isInWishlist = (productId: string) => wishlist.some(p => p.id === productId);

  const addToWishlist = (product: Product) => {
    if (!isValidProduct(product)) return;
    // FIX: Guard against duplicate entries
    setWishlist(prev => {
      if (prev.some(p => p.id === product.id)) return prev;
      if (prev.length >= MAX_WISHLIST) return prev;
      return [...prev, product];
    });
  };

  const removeFromWishlist = (productId: string) => {
    if (!productId) return;
    setWishlist(prev => prev.filter(p => p.id !== productId));
  };

  // Convenience toggle — avoids duplicate logic in consumers
  const toggleWishlist = (product: Product) => {
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  return (
    <WishlistContext.Provider value={{ wishlist, addToWishlist, removeFromWishlist, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within a WishlistProvider');
  return ctx;
}

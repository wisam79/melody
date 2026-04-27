import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Product, OrderItem } from '../types';

const MAX_QUANTITY_PER_ITEM = 99;
const MAX_CART_ITEMS = 20;

interface CartContextType {
  items: OrderItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

/** Validate that a stored item has the required shape */
function isValidOrderItem(item: unknown): item is OrderItem {
  if (!item || typeof item !== 'object') return false;
  const i = item as Record<string, unknown>;
  return (
    typeof i.productId === 'string' && i.productId.length > 0 &&
    typeof i.name     === 'string' && i.name.length     > 0 &&
    typeof i.price    === 'number' && i.price            >= 0 &&
    typeof i.quantity === 'number' && i.quantity          >= 1
  );
}

function loadCart(): OrderItem[] {
  try {
    const raw = localStorage.getItem('melody_cart');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Filter out any malformed entries from localStorage tampering
    return parsed.filter(isValidOrderItem).slice(0, MAX_CART_ITEMS);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<OrderItem[]>(loadCart);
  // Prevent saving during the initial hydration render
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    try {
      localStorage.setItem('melody_cart', JSON.stringify(items));
    } catch {
      // localStorage may be full or unavailable (private browsing)
      console.warn('Could not persist cart to localStorage');
    }
  }, [items]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'melody_cart' && e.newValue) {
        try { setItems(JSON.parse(e.newValue)); } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addToCart = (product: Product, quantity = 1) => {
    // Guard: reject invalid inputs
    const safeQty = Math.max(1, Math.floor(quantity));
    if (!product?.id || product.stock <= 0) return;

    setItems(current => {
      // Guard: don't exceed max cart slots
      const alreadyIn = current.some(i => i.productId === product.id);
      if (!alreadyIn && current.length >= MAX_CART_ITEMS) return current;

      return current.map(i => {
        if (i.productId !== product.id) return i;
        const newQty = Math.min(i.quantity + safeQty, MAX_QUANTITY_PER_ITEM, product.stock);
        return { ...i, quantity: newQty, stock: product.stock };
      }).concat(
        alreadyIn ? [] : [{
          productId: product.id,
          name:      product.name,
          price:     product.price,
          quantity:  Math.min(safeQty, MAX_QUANTITY_PER_ITEM, product.stock),
          imageUrl:  product.imageUrl ?? '',
          stock:     product.stock
        }]
      );
    });
  };

  const removeFromCart = (productId: string) => {
    if (!productId) return;
    setItems(current => current.filter(i => i.productId !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (!productId) return;
    if (quantity <= 0) { removeFromCart(productId); return; }
    setItems(current => current.map(i => {
      if (i.productId !== productId) return i;
      const limit = i.stock !== undefined ? Math.min(i.stock, MAX_QUANTITY_PER_ITEM) : MAX_QUANTITY_PER_ITEM;
      const safeQty = Math.min(Math.max(1, Math.floor(quantity)), limit);
      return { ...i, quantity: safeQty };
    }));
  };

  const clearCart = () => setItems([]);

  const total     = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, total, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}

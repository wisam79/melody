/**
 * ═══════════════════════════════════════════════════════════════════════
 * 🧪  Melody Store — Wishlist Context Failure Scenarios
 * ═══════════════════════════════════════════════════════════════════════
 * السيناريوهات 19–23: اختبارات المفضلة
 */
import { describe, it, expect } from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';
import { WishlistProvider, useWishlist } from '../contexts/WishlistContext';
import { Product } from '../types';

function renderWishlist() {
  let api: ReturnType<typeof useWishlist>;
  function Consumer() {
    api = useWishlist();
    return null;
  }
  render(
    <WishlistProvider>
      <Consumer />
    </WishlistProvider>
  );
  return () => api;
}

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod_1',
    name: 'حقيبة ميلودي',
    description: 'وصف',
    price: 25000,
    imageUrl: 'https://example.com/img.jpg',
    stock: 10,
    createdAt: Date.now(),
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────
// سيناريو 19: إضافة منتج مكرر للمفضلة
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 19: إضافة منتج مكرر للمفضلة', () => {
  it('لا يُضيف نفس المنتج مرتين', () => {
    const getWl = renderWishlist();
    const product = makeProduct();

    act(() => { getWl().addToWishlist(product); });
    act(() => { getWl().addToWishlist(product); });

    expect(getWl().wishlist).toHaveLength(1);
  });

  it('يُميّز بين المنتجات المختلفة', () => {
    const getWl = renderWishlist();

    act(() => {
      getWl().addToWishlist(makeProduct({ id: 'p1' }));
      getWl().addToWishlist(makeProduct({ id: 'p2' }));
    });

    expect(getWl().wishlist).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 20: بيانات localStorage فاسدة للمفضلة
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 20: بيانات localStorage فاسدة للمفضلة', () => {
  it('يتعامل مع JSON غير صالح', () => {
    localStorage.setItem('melody_wishlist', 'NOT_JSON_AT_ALL');
    const getWl = renderWishlist();
    expect(getWl().wishlist).toHaveLength(0);
  });

  it('يُزيل العناصر بدون id أو name', () => {
    const items = [
      { id: 'p1', name: 'منتج', price: 100, stock: 5, imageUrl: 'url', description: 'd', createdAt: Date.now() },
      { id: '', name: '', price: -1 },  // invalid
      null,
    ];
    localStorage.setItem('melody_wishlist', JSON.stringify(items));
    const getWl = renderWishlist();
    expect(getWl().wishlist).toHaveLength(1);
  });

  it('يتعامل مع كائن بدل مصفوفة', () => {
    localStorage.setItem('melody_wishlist', '{"not": "array"}');
    const getWl = renderWishlist();
    expect(getWl().wishlist).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 21: حذف عنصر غير موجود من المفضلة
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 21: حذف عنصر غير موجود من المفضلة', () => {
  it('لا ينهار التطبيق عند الحذف', () => {
    const getWl = renderWishlist();
    act(() => { getWl().addToWishlist(makeProduct()); });

    act(() => { getWl().removeFromWishlist('non_existent'); });

    expect(getWl().wishlist).toHaveLength(1);
  });

  it('لا ينهار مع string فارغ', () => {
    const getWl = renderWishlist();
    act(() => { getWl().removeFromWishlist(''); });
    expect(getWl().wishlist).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 22: تجاوز الحد الأقصى للمفضلة (100 عنصر)
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 22: تجاوز الحد الأقصى (100 عنصر)', () => {
  it('يرفض العنصر الـ 101', () => {
    const getWl = renderWishlist();

    act(() => {
      for (let i = 0; i < 100; i++) {
        getWl().addToWishlist(makeProduct({ id: `prod_${i}` }));
      }
    });

    expect(getWl().wishlist).toHaveLength(100);

    act(() => { getWl().addToWishlist(makeProduct({ id: 'prod_100' })); });
    expect(getWl().wishlist).toHaveLength(100);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 23: toggleWishlist يعمل بشكل صحيح
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 23: تبديل المفضلة (toggle)', () => {
  it('يُضيف المنتج إذا لم يكن موجوداً', () => {
    const getWl = renderWishlist();
    const product = makeProduct();

    act(() => { getWl().toggleWishlist(product); });
    expect(getWl().isInWishlist('prod_1')).toBe(true);
  });

  it('يحذف المنتج إذا كان موجوداً', () => {
    const getWl = renderWishlist();
    const product = makeProduct();

    act(() => { getWl().addToWishlist(product); });
    expect(getWl().isInWishlist('prod_1')).toBe(true);

    act(() => { getWl().toggleWishlist(product); });
    expect(getWl().isInWishlist('prod_1')).toBe(false);
  });

  it('يُضيف ويحذف بالتناوب', () => {
    const getWl = renderWishlist();
    const product = makeProduct();

    act(() => { getWl().toggleWishlist(product); }); // add
    expect(getWl().isInWishlist('prod_1')).toBe(true);

    act(() => { getWl().toggleWishlist(product); }); // remove
    expect(getWl().isInWishlist('prod_1')).toBe(false);

    act(() => { getWl().toggleWishlist(product); }); // add again
    expect(getWl().isInWishlist('prod_1')).toBe(true);
  });
});

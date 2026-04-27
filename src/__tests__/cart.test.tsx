/**
 * ═══════════════════════════════════════════════════════════════════════
 * 🧪  Melody Store — Cart Context Failure Scenarios
 * ═══════════════════════════════════════════════════════════════════════
 * السيناريوهات 11–18: كل ما يمكن أن يفشل في سلة التسوق
 */
import { describe, it, expect, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';
import { CartProvider, useCart } from '../contexts/CartContext';
import { Product } from '../types';

// ─── Helper: renders a consumer component that exposes cart functions ────
function renderCart() {
  let cartApi: ReturnType<typeof useCart>;
  function Consumer() {
    cartApi = useCart();
    return null;
  }
  render(
    <CartProvider>
      <Consumer />
    </CartProvider>
  );
  return () => cartApi;
}

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod_1',
    name: 'حقيبة ميلودي',
    description: 'وصف تجريبي',
    price: 25000,
    imageUrl: 'https://example.com/img.jpg',
    stock: 10,
    createdAt: Date.now(),
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────
// سيناريو 11: إضافة منتج بمخزون 0
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 11: إضافة منتج بمخزون صفر', () => {
  it('يجب أن يتجاهل الإضافة ولا يُضيف شيئاً للسلة', () => {
    const getCart = renderCart();
    const product = makeProduct({ stock: 0 });

    act(() => { getCart().addToCart(product); });

    expect(getCart().items).toHaveLength(0);
    expect(getCart().total).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 12: إضافة كمية أكبر من الحد الأقصى (99)
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 12: تجاوز الحد الأقصى للكمية (99)', () => {
  it('يجب أن يُحدّد الكمية بـ 99', () => {
    const getCart = renderCart();
    const product = makeProduct({ stock: 200 });

    act(() => { getCart().addToCart(product, 200); });

    expect(getCart().items[0].quantity).toBe(99);
  });

  it('يجب أن يُحدّد الكمية عند الإضافة المتكررة', () => {
    const getCart = renderCart();
    const product = makeProduct({ stock: 200 });

    act(() => { getCart().addToCart(product, 50); });
    act(() => { getCart().addToCart(product, 60); });

    // 50 + 60 = 110, but max is 99
    expect(getCart().items[0].quantity).toBe(99);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 13: تجاوز الحد الأقصى لعناصر السلة (20)
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 13: تجاوز 20 عنصر في السلة', () => {
  it('يجب أن يرفض إضافة العنصر الـ 21', () => {
    const getCart = renderCart();

    // Add 20 unique products
    act(() => {
      for (let i = 0; i < 20; i++) {
        getCart().addToCart(makeProduct({ id: `prod_${i}` }));
      }
    });

    expect(getCart().items).toHaveLength(20);

    // Try to add the 21st
    act(() => { getCart().addToCart(makeProduct({ id: 'prod_20' })); });

    expect(getCart().items).toHaveLength(20);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 14: بيانات localStorage فاسدة
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 14: بيانات localStorage فاسدة', () => {
  it('يجب أن يتعامل مع JSON غير صالح', () => {
    localStorage.setItem('melody_cart', '{invalid json!!!}');
    const getCart = renderCart();
    expect(getCart().items).toHaveLength(0);
  });

  it('يجب أن يُزيل العناصر الفاسدة ويحتفظ بالسليمة', () => {
    const validItem = { productId: 'p1', name: 'item', price: 100, quantity: 1 };
    const corruptedItems = [
      validItem,
      { productId: '', name: '', price: -1, quantity: 0 },  // missing required fields
      null,                                                   // null
      42,                                                     // number
      { productId: 'p2' },                                    // missing fields
    ];
    localStorage.setItem('melody_cart', JSON.stringify(corruptedItems));
    const getCart = renderCart();
    expect(getCart().items).toHaveLength(1);
    expect(getCart().items[0].productId).toBe('p1');
  });

  it('يتعامل مع مصفوفة فارغة', () => {
    localStorage.setItem('melody_cart', '[]');
    const getCart = renderCart();
    expect(getCart().items).toHaveLength(0);
  });

  it('يتعامل مع قيمة non-array (كائن بدل مصفوفة)', () => {
    localStorage.setItem('melody_cart', '{"key": "value"}');
    const getCart = renderCart();
    expect(getCart().items).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 15: إضافة منتج بسعر سالب
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 15: محاولة إضافة منتج بسعر سالب', () => {
  it('يُضاف المنتج لكن السعر يجب أن يكون ≥ 0 (validated at Firestore level)', () => {
    const getCart = renderCart();
    const product = makeProduct({ price: -5000 });

    // The cart itself adds whatever price the product has — 
    // security validation happens at Firestore Rules level
    act(() => { getCart().addToCart(product); });

    // Cart should add it (client-side), Firestore rules block it server-side
    expect(getCart().items).toHaveLength(1);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 16: حذف عنصر غير موجود من السلة
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 16: حذف عنصر غير موجود من السلة', () => {
  it('لا ينهار التطبيق عند حذف عنصر غير موجود', () => {
    const getCart = renderCart();
    const product = makeProduct();
    act(() => { getCart().addToCart(product); });

    // Remove a non-existent item
    act(() => { getCart().removeFromCart('non_existent_id'); });

    // Original item should still be there
    expect(getCart().items).toHaveLength(1);
  });

  it('لا ينهار عند حذف من سلة فارغة', () => {
    const getCart = renderCart();
    act(() => { getCart().removeFromCart('any_id'); });
    expect(getCart().items).toHaveLength(0);
  });

  it('لا ينهار عند تمرير string فارغ', () => {
    const getCart = renderCart();
    act(() => { getCart().removeFromCart(''); });
    expect(getCart().items).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 17: تحديث الكمية إلى 0 (يجب أن يحذف العنصر)
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 17: تحديث الكمية إلى 0 أو أقل', () => {
  it('تحديث الكمية إلى 0 يحذف العنصر', () => {
    const getCart = renderCart();
    act(() => { getCart().addToCart(makeProduct()); });
    expect(getCart().items).toHaveLength(1);

    act(() => { getCart().updateQuantity('prod_1', 0); });
    expect(getCart().items).toHaveLength(0);
  });

  it('تحديث الكمية إلى رقم سالب يحذف العنصر', () => {
    const getCart = renderCart();
    act(() => { getCart().addToCart(makeProduct()); });

    act(() => { getCart().updateQuantity('prod_1', -5); });
    expect(getCart().items).toHaveLength(0);
  });

  it('تحديث الكمية إلى عدد عشري يتم تقريبه', () => {
    const getCart = renderCart();
    act(() => { getCart().addToCart(makeProduct()); });

    act(() => { getCart().updateQuantity('prod_1', 3.7); });
    expect(getCart().items[0].quantity).toBe(3);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 18: مسح السلة بالكامل
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 18: مسح السلة clearCart', () => {
  it('يمسح جميع العناصر', () => {
    const getCart = renderCart();
    act(() => {
      getCart().addToCart(makeProduct({ id: 'p1' }));
      getCart().addToCart(makeProduct({ id: 'p2' }));
      getCart().addToCart(makeProduct({ id: 'p3' }));
    });
    expect(getCart().items.length).toBeGreaterThan(0);

    act(() => { getCart().clearCart(); });
    expect(getCart().items).toHaveLength(0);
    expect(getCart().total).toBe(0);
    expect(getCart().itemCount).toBe(0);
  });

  it('لا ينهار عند مسح سلة فارغة مسبقاً', () => {
    const getCart = renderCart();
    act(() => { getCart().clearCart(); });
    expect(getCart().items).toHaveLength(0);
  });
});

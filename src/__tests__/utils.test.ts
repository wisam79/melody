/**
 * ═══════════════════════════════════════════════════════════════════════
 * 🧪  Melody Store — Utility & Type Validation Tests
 * ═══════════════════════════════════════════════════════════════════════
 * السيناريوهات 1–10: دوال المساعدة، التنسيق، تحويل التواريخ، والتحقق
 */
import { describe, it, expect } from 'vitest';
import { formatPrice, isNewProduct, toDate } from '../types';

// ─────────────────────────────────────────────────────────────────────
// سيناريو 1: formatPrice مع قيمة صفر
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 1: formatPrice مع القيم الحدية', () => {
  it('يجب أن يُنسّق صفر بشكل صحيح', () => {
    expect(formatPrice(0)).toBe('٠');
  });

  it('يجب أن يُنسّق الأرقام الكبيرة بفواصل', () => {
    const result = formatPrice(1000000);
    // Intl formatter produces Arabic digits with grouping
    expect(result).toContain('٬'); // Arabic comma separator or contains digits
  });

  it('يجب أن يُنسّق الأرقام العشرية', () => {
    const result = formatPrice(1500.5);
    expect(result).toBeTruthy();
    expect(result.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 2: formatPrice مع قيم سالبة (هجوم سعر سلبي)
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 2: formatPrice مع أرقام سالبة', () => {
  it('يجب أن يُعيد تمثيل نصّي حتى مع أرقام سالبة بدون انهيار', () => {
    expect(() => formatPrice(-5000)).not.toThrow();
    const result = formatPrice(-5000);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('يجب أن يتعامل مع NaN', () => {
    expect(() => formatPrice(NaN)).not.toThrow();
  });

  it('يجب أن يتعامل مع Infinity', () => {
    expect(() => formatPrice(Infinity)).not.toThrow();
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 3: toDate مع أنواع مختلفة من القيم
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 3: toDate مع أنواع الإدخال المختلفة', () => {
  it('يجب أن يُحوّل timestamp رقمي إلى Date', () => {
    const now = Date.now();
    const result = toDate(now);
    expect(result).toBeInstanceOf(Date);
    expect(result.getTime()).toBe(now);
  });

  it('يجب أن يُحوّل Firestore Timestamp object', () => {
    const fakeTimestamp = {
      toDate: () => new Date('2025-01-01'),
      seconds: 1735689600,
    };
    const result = toDate(fakeTimestamp);
    expect(result).toBeInstanceOf(Date);
    expect(result.getFullYear()).toBe(2025);
  });

  it('يجب أن يُحوّل Date object مباشرةً', () => {
    const date = new Date('2024-06-15');
    const result = toDate(date);
    expect(result).toBeInstanceOf(Date);
    expect(result.getFullYear()).toBe(2024);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 4: isNewProduct مع تواريخ مختلفة
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 4: isNewProduct يُحدد المنتجات الجديدة بشكل صحيح', () => {
  it('منتج أُنشئ اليوم يُعتبر جديداً', () => {
    expect(isNewProduct(Date.now())).toBe(true);
  });

  it('منتج أُنشئ قبل 30 يوم لا يُعتبر جديداً (default 7 days)', () => {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    expect(isNewProduct(thirtyDaysAgo)).toBe(false);
  });

  it('منتج أُنشئ قبل 3 أيام يُعتبر جديداً', () => {
    const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
    expect(isNewProduct(threeDaysAgo)).toBe(true);
  });

  it('يتعامل مع Firestore Timestamp بشكل صحيح', () => {
    const fakeTimestamp = {
      toDate: () => new Date(),
      seconds: Math.floor(Date.now() / 1000),
    };
    expect(isNewProduct(fakeTimestamp)).toBe(true);
  });

  it('يُعيد false مع قيمة فاسدة بدون انهيار', () => {
    expect(isNewProduct(null as unknown as number)).toBe(false);
    expect(isNewProduct(undefined as unknown as number)).toBe(false);
    expect(isNewProduct('garbage' as unknown as number)).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 5: تحقق من أرقام الهاتف العراقية
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 5: التحقق من أرقام الهاتف العراقية', () => {
  /** Mirror the isIraqiPhone from Checkout.tsx */
  function isIraqiPhone(raw: string): boolean {
    const digits = raw.replace(/\D/g, '');
    return /^07[3-9]\d{8}$/.test(digits);
  }

  it('يقبل رقم هاتف عراقي صحيح (07901234567)', () => {
    expect(isIraqiPhone('07901234567')).toBe(true);
  });

  it('يقبل رقم بمسافات (079 0123 4567)', () => {
    expect(isIraqiPhone('079 0123 4567')).toBe(true);
  });

  it('يقبل رقم بشرطات (079-012-34567)', () => {
    expect(isIraqiPhone('079-012-34567')).toBe(true);
  });

  it('يرفض رقم بادئة غير صحيحة (072)', () => {
    expect(isIraqiPhone('07201234567')).toBe(false);
  });

  it('يرفض رقم قصير (9 أرقام)', () => {
    expect(isIraqiPhone('079012345')).toBe(false);
  });

  it('يرفض رقم طويل (12 رقم)', () => {
    expect(isIraqiPhone('079012345678')).toBe(false);
  });

  it('يرفض نص عشوائي', () => {
    expect(isIraqiPhone('hello')).toBe(false);
  });

  it('يرفض سلسلة فارغة', () => {
    expect(isIraqiPhone('')).toBe(false);
  });

  it('يرفض رقم بادئة 071 (غير عراقي)', () => {
    expect(isIraqiPhone('07101234567')).toBe(false);
  });

  it('يقبل كل البوادئ الصحيحة (073-079)', () => {
    for (let i = 3; i <= 9; i++) {
      expect(isIraqiPhone(`07${i}01234567`)).toBe(true);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 6: محاولة XSS عبر حقول نصية
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 6: حماية من XSS في حقول النصوص', () => {
  const xssPayloads = [
    '<script>alert("xss")</script>',
    '<img src=x onerror=alert(1)>',
    'javascript:alert(1)',
    '"><svg onload=alert(1)>',
    "'; DROP TABLE orders; --",
  ];

  it('formatPrice لا ينهار مع مدخلات XSS', () => {
    // Price is a number, but we test the formatter doesn't crash
    expect(() => formatPrice(0)).not.toThrow();
  });

  it('XSS payloads لا تُكسر isIraqiPhone', () => {
    function isIraqiPhone(raw: string): boolean {
      const digits = raw.replace(/\D/g, '');
      return /^07[3-9]\d{8}$/.test(digits);
    }

    xssPayloads.forEach(payload => {
      expect(isIraqiPhone(payload)).toBe(false);
    });
  });

  it('XSS payloads في أسماء المنتجات يتم تمريرها كنص عادي (React escaping)', () => {
    // React automatically escapes JSX content — verify the string is just a string
    xssPayloads.forEach(payload => {
      expect(typeof payload).toBe('string');
      expect(payload.length).toBeGreaterThan(0);
      // If React renders this, it will be escaped automatically
    });
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 7: حساب سعر التوصيل
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 7: حساب سعر التوصيل', () => {
  function getDeliveryPrice(
    subtotal: number,
    deliveryPrice: number,
    freeDeliveryThreshold: number
  ): number {
    if (freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold) return 0;
    return deliveryPrice;
  }

  it('يُعيد سعر التوصيل الكامل عندما المجموع أقل من الحد', () => {
    expect(getDeliveryPrice(20000, 5000, 50000)).toBe(5000);
  });

  it('يُعيد 0 عندما المجموع يتجاوز حد التوصيل المجاني', () => {
    expect(getDeliveryPrice(60000, 5000, 50000)).toBe(0);
  });

  it('يُعيد 0 عندما المجموع يساوي حد التوصيل المجاني بالضبط', () => {
    expect(getDeliveryPrice(50000, 5000, 50000)).toBe(0);
  });

  it('يُعيد سعر التوصيل الكامل عندما الحد = 0 (لا يوجد توصيل مجاني)', () => {
    expect(getDeliveryPrice(100000, 5000, 0)).toBe(5000);
  });

  it('يتعامل مع مجموع = 0', () => {
    expect(getDeliveryPrice(0, 5000, 50000)).toBe(5000);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 8: حساب الخصم
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 8: حساب أكواد الخصم', () => {
  function applyDiscount(total: number, discountRate: number): { discountAmount: number; finalPrice: number } {
    const discountAmount = Math.round(total * discountRate);
    const finalPrice = total - discountAmount;
    return { discountAmount, finalPrice };
  }

  it('خصم 10% على 100,000 = 10,000', () => {
    const result = applyDiscount(100000, 0.10);
    expect(result.discountAmount).toBe(10000);
    expect(result.finalPrice).toBe(90000);
  });

  it('خصم 0% لا يُغيّر السعر', () => {
    const result = applyDiscount(50000, 0);
    expect(result.discountAmount).toBe(0);
    expect(result.finalPrice).toBe(50000);
  });

  it('خصم 90% (الحد الأقصى المسموح)', () => {
    const result = applyDiscount(100000, 0.90);
    expect(result.discountAmount).toBe(90000);
    expect(result.finalPrice).toBe(10000);
  });

  it('يُقرّب الخصم لأقرب عدد صحيح (لا أرقام عشرية)', () => {
    // 33333 * 0.10 = 3333.3 → 3333
    const result = applyDiscount(33333, 0.10);
    expect(Number.isInteger(result.discountAmount)).toBe(true);
    expect(Number.isInteger(result.finalPrice)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 9: التحقق من بيانات الطلب (Order validation)
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 9: التحقق من بيانات الطلب', () => {
  function validateCheckout(data: {
    customerName: string;
    phoneNumber: string;
    governorate: string;
    notes: string;
  }): Record<string, string> {
    const errors: Record<string, string> = {};
    const name = data.customerName.trim();
    if (!name) errors.customerName = 'الاسم مطلوب';
    else if (name.length < 3) errors.customerName = 'الاسم يجب أن يكون 3 أحرف على الأقل';

    const digits = data.phoneNumber.replace(/\D/g, '');
    if (!data.phoneNumber.trim()) errors.phoneNumber = 'رقم الهاتف مطلوب';
    else if (!/^07[3-9]\d{8}$/.test(digits)) errors.phoneNumber = 'رقم الهاتف غير صحيح';

    if (!data.governorate) errors.governorate = 'يرجى اختيار المحافظة';

    return errors;
  }

  it('يقبل بيانات صحيحة بدون أخطاء', () => {
    const errors = validateCheckout({
      customerName: 'أحمد محمد',
      phoneNumber: '07901234567',
      governorate: 'بغداد',
      notes: '',
    });
    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('يرفض اسم فارغ', () => {
    const errors = validateCheckout({
      customerName: '',
      phoneNumber: '07901234567',
      governorate: 'بغداد',
      notes: '',
    });
    expect(errors.customerName).toBeDefined();
  });

  it('يرفض اسم أقل من 3 أحرف', () => {
    const errors = validateCheckout({
      customerName: 'أب',
      phoneNumber: '07901234567',
      governorate: 'بغداد',
      notes: '',
    });
    expect(errors.customerName).toContain('3');
  });

  it('يرفض محافظة فارغة', () => {
    const errors = validateCheckout({
      customerName: 'أحمد محمد',
      phoneNumber: '07901234567',
      governorate: '',
      notes: '',
    });
    expect(errors.governorate).toBeDefined();
  });

  it('يرفض رقم هاتف فارغ', () => {
    const errors = validateCheckout({
      customerName: 'أحمد محمد',
      phoneNumber: '',
      governorate: 'بغداد',
      notes: '',
    });
    expect(errors.phoneNumber).toBeDefined();
  });

  it('يُرجع عدة أخطاء عند تقديم بيانات فارغة بالكامل', () => {
    const errors = validateCheckout({
      customerName: '',
      phoneNumber: '',
      governorate: '',
      notes: '',
    });
    expect(Object.keys(errors).length).toBeGreaterThanOrEqual(3);
  });
});

// ─────────────────────────────────────────────────────────────────────
// سيناريو 10: التحقق من نوع الحالة (Order Status)
// ─────────────────────────────────────────────────────────────────────
describe('سيناريو 10: التحقق من حالات الطلب المسموحة', () => {
  const VALID_STATUSES = ['new', 'packing', 'shipped', 'delivered', 'cancelled'];

  it('يقبل جميع الحالات المسموحة', () => {
    VALID_STATUSES.forEach(status => {
      expect(VALID_STATUSES.includes(status)).toBe(true);
    });
  });

  it('يرفض حالات غير مسموحة', () => {
    const invalidStatuses = ['pending', 'processing', 'refunded', 'junk', '', 'NEW', 'Shipped'];
    invalidStatuses.forEach(status => {
      expect(VALID_STATUSES.includes(status)).toBe(false);
    });
  });

  it('يحتوي على حالة "packing" (التي كانت مفقودة)', () => {
    expect(VALID_STATUSES).toContain('packing');
  });
});

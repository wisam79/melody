# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: checkout.spec.ts >> Melody Store E2E >> Full Customer Flow: Search -> Add to Cart -> Checkout
- Location: e2e/checkout.spec.ts:4:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('a[href="/cart"]').first()
    - locator resolved to <a href="/cart" data-discover="true" class="flex items-center gap-2 px-4 h-10 rounded-2xl font-bold text-sm transition-all relative text-gray-500 dark:text-gray-400 hover:text-pink-600 dark:hover:text-pink-400 hover:bg-pink-50/60 dark:hover:bg-gray-800">…</a>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is not visible
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is not visible
    - retrying click action
      - waiting 100ms
    47 × waiting for element to be visible, enabled and stable
       - element is not visible
     - retrying click action
       - waiting 500ms

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - region "Notifications alt+T"
    - generic [ref=e4]:
      - banner [ref=e5]:
        - link "ميلودي 🌸 Melody Store" [ref=e6] [cursor=pointer]:
          - /url: /
          - img [ref=e8]
          - generic [ref=e14]:
            - generic [ref=e15]:
              - generic [ref=e16]: ميلودي
              - generic [ref=e17]: 🌸
            - generic [ref=e18]: Melody Store
      - generic [ref=e20]:
        - link "الرئيسية" [ref=e21] [cursor=pointer]:
          - /url: /
          - img [ref=e24]
          - generic [ref=e27]: الرئيسية
        - link "المفضلة" [ref=e28] [cursor=pointer]:
          - /url: /wishlist
          - img [ref=e30]
          - generic [ref=e32]: المفضلة
        - link "1 سلتي" [ref=e33] [cursor=pointer]:
          - /url: /cart
          - generic [ref=e34]:
            - img [ref=e35]
            - generic [ref=e38]: "1"
          - generic [ref=e39]: سلتي
        - link "تتبع طلبي" [ref=e40] [cursor=pointer]:
          - /url: /track
          - img [ref=e42]
          - generic [ref=e47]: تتبع طلبي
      - link "راسلنا على إنستجرام" [ref=e48] [cursor=pointer]:
        - /url: https://ig.me/m/w9_w9_0
        - img [ref=e49]
      - main [ref=e52]:
        - generic [ref=e54]:
          - generic [ref=e55]:
            - generic:
              - img
            - textbox "بحث عن منتجات" [ref=e56]:
              - /placeholder: ابحثي عن منتجاتك المفضلة...
            - button "فلاتر متقدمة" [ref=e57]:
              - img [ref=e58]
          - generic [ref=e60]:
            - button "✨ الكل" [ref=e61]:
              - generic [ref=e62]: ✨
              - text: الكل
            - button "👜 حقائب" [ref=e63]:
              - generic [ref=e64]: 👜
              - text: حقائب
            - button "💍 إكسسوارات" [ref=e65]:
              - generic [ref=e66]: 💍
              - text: إكسسوارات
            - button "📚 قرطاسية" [ref=e67]:
              - generic [ref=e68]: 📚
              - text: قرطاسية
            - button "🧸 ألعاب" [ref=e69]:
              - generic [ref=e70]: 🧸
              - text: ألعاب
            - button "🎀 أخرى" [ref=e71]:
              - generic [ref=e72]: 🎀
              - text: أخرى
          - generic [ref=e76] [cursor=pointer]:
            - generic [ref=e78]:
              - img [ref=e79]
              - text: جديد
            - generic [ref=e81]:
              - button "إضافة للمفضلة" [ref=e82]:
                - img [ref=e83]
              - button "نظرة سريعة" [ref=e86]:
                - img [ref=e87]
                - text: نظرة سريعة
              - generic [ref=e92]:
                - img [ref=e93]
                - generic [ref=e100]: بدون صورة
            - generic [ref=e101]:
              - generic [ref=e102]:
                - generic [ref=e103]: إكسسوارات
                - generic [ref=e104]:
                  - generic [ref=e105]:
                    - button [ref=e106]:
                      - img [ref=e107]
                    - button [ref=e109]:
                      - img [ref=e110]
                    - button [ref=e112]:
                      - img [ref=e113]
                    - button [ref=e115]:
                      - img [ref=e116]
                    - button [ref=e118]:
                      - img [ref=e119]
                  - generic [ref=e121]: جديد
              - heading "ميدالية" [level=4] [ref=e122]
              - paragraph [ref=e123]: منتج تجريبي
              - generic [ref=e124]:
                - generic [ref=e125]:
                  - paragraph [ref=e126]: السعر
                  - generic [ref=e127]: ٢٬٠٠٠ د.ع
                - button "إضافة للسلة" [ref=e128]:
                  - img [ref=e129]
      - contentinfo [ref=e132]:
        - generic [ref=e133]:
          - generic [ref=e134]:
            - img [ref=e135]
            - generic [ref=e141]: ميلودي
            - generic [ref=e142]: 🌸
          - paragraph [ref=e143]: ألطف المنتجات البناتية في العراق
          - paragraph [ref=e144]: مصنوع بحب © 2026 متجر ميلودي
  - iframe [ref=e145]:
    
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Melody Store E2E', () => {
  4  |   test('Full Customer Flow: Search -> Add to Cart -> Checkout', async ({ page }) => {
  5  |     // 1. Mock Firestore Add Document to prevent writing real orders during test
  6  |     await page.route('https://firestore.googleapis.com/**', async (route) => {
  7  |       const request = route.request();
  8  |       if (request.method() === 'POST' && request.url().includes('orders')) {
  9  |         // Mock success response for creating an order
  10 |         await route.fulfill({
  11 |           status: 200,
  12 |           contentType: 'application/json',
  13 |           body: JSON.stringify({
  14 |             name: `projects/demo/databases/(default)/documents/orders/mock-order-id-${Date.now()}`,
  15 |             fields: {},
  16 |             createTime: new Date().toISOString(),
  17 |             updateTime: new Date().toISOString(),
  18 |           }),
  19 |         });
  20 |       } else {
  21 |         await route.continue();
  22 |       }
  23 |     });
  24 | 
  25 |     // Add logging to debug
  26 |     page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  27 |     page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  28 | 
  29 |     // 2. Navigate to Home Page with test flag to render dummy product if DB is empty
  30 |     await page.goto('/?test=1');
  31 | 
  32 |     // Verify page loaded
  33 |     await expect(page.getByPlaceholder('ابحثي عن منتجاتك المفضلة...')).toBeVisible({ timeout: 10000 });
  34 | 
  35 |     // 3. Search for a product (assuming we have products, let's just click the first "إضافة للسلة" button)
  36 |     // We wait for the products to load from Firestore
  37 |     const addToCartBtn = page.getByRole('button', { name: 'إضافة للسلة' }).first();
  38 |     await expect(addToCartBtn).toBeVisible({ timeout: 15000 });
  39 |     
  40 |     // Get product title to verify later
  41 |     const productCard = addToCartBtn.locator('..').locator('..');
  42 |     const productTitle = await productCard.locator('h4').textContent() || '';
  43 | 
  44 |     // Click Add to Cart
  45 |     await addToCartBtn.click();
  46 |     
  47 |     // Verify Toast notification appeared
  48 |     await expect(page.getByText('تمت الإضافة! 🌸')).toBeVisible();
  49 | 
  50 |     // 4. Navigate to Cart
  51 |     const cartIcon = page.locator('a[href="/cart"]').first();
> 52 |     await cartIcon.click();
     |                    ^ Error: locator.click: Test timeout of 30000ms exceeded.
  53 | 
  54 |     // Verify we are in the cart
  55 |     await expect(page).toHaveURL('/cart');
  56 |     
  57 |     // Verify product is in cart
  58 |     await expect(page.getByText('سلة المشتريات')).toBeVisible();
  59 |     await expect(page.getByRole('link', { name: 'إتمام الشراء 🎀' })).toBeVisible();
  60 | 
  61 |     // 5. Proceed to Checkout
  62 |     await page.getByRole('link', { name: 'إتمام الشراء 🎀' }).click();
  63 | 
  64 |     // Verify we are on checkout page
  65 |     await expect(page).toHaveURL('/checkout');
  66 | 
  67 |     // 6. Fill Checkout Form (Step 1)
  68 |     await page.getByPlaceholder('الاسم الثلاثي').fill('اختبار تلقائي Playwright');
  69 |     // Using Arabic numerals to test normalization!
  70 |     await page.getByPlaceholder('07XX XXX XXXX').fill('٠٧٧١٢٣٤٥٦٧٨'); 
  71 |     
  72 |     // Select a Governorate
  73 |     await page.locator('select').selectOption({ label: 'بغداد' });
  74 |     
  75 |     await page.getByPlaceholder('أي تفاصيل إضافية للتوصيل...').fill('الكرادة - شارع 62 - منزل 1');
  76 | 
  77 |     // Click Next to go to Step 2
  78 |     await page.getByRole('button', { name: /التالي/ }).click();
  79 | 
  80 |     // Verify we are on Step 2 (Review)
  81 |     await expect(page.getByText('عناصر الطلب')).toBeVisible();
  82 | 
  83 |     // 7. Submit Order
  84 |     const submitBtn = page.getByRole('button', { name: '✅ تأكيد الطلب نهائياً' });
  85 |     await submitBtn.click();
  86 | 
  87 |     // 8. Verify Success Screen
  88 |     await expect(page.getByText('شكراً لطلبك! 🌸')).toBeVisible({ timeout: 10000 });
  89 |     
  90 |     // Verify governorate is mentioned in success text
  91 |     await expect(page.getByText('بغداد')).toBeVisible();
  92 |     await expect(page.getByRole('button', { name: 'العودة للمتجر 🛍️' })).toBeVisible();
  93 |   });
  94 | });
  95 | 
```
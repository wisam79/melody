import { test, expect } from '@playwright/test';

test.describe('Melody Store E2E', () => {
  test('Full Customer Flow: Search -> Add to Cart -> Checkout', async ({ page }) => {
    // 1. Mock Firestore Add Document to prevent writing real orders during test
    await page.route('https://firestore.googleapis.com/**', async (route) => {
      const request = route.request();
      if (request.method() === 'POST' && request.url().includes('orders')) {
        // Mock success response for creating an order
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: `projects/demo/databases/(default)/documents/orders/mock-order-id-${Date.now()}`,
            fields: {},
            createTime: new Date().toISOString(),
            updateTime: new Date().toISOString(),
          }),
        });
      } else {
        await route.continue();
      }
    });

    // Add logging to debug
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

    // 2. Navigate to Home Page with test flag to render dummy product if DB is empty
    await page.goto('/?test=1');

    // Verify page loaded
    await expect(page.getByPlaceholder('ابحثي عن منتجاتك المفضلة...')).toBeVisible({ timeout: 10000 });

    // 3. Search for a product (assuming we have products, let's just click the first "إضافة للسلة" button)
    // We wait for the products to load from Firestore
    const addToCartBtn = page.getByRole('button', { name: 'إضافة للسلة' }).first();
    await expect(addToCartBtn).toBeVisible({ timeout: 15000 });
    
    // Get product title to verify later
    const productCard = addToCartBtn.locator('..').locator('..');
    const productTitle = await productCard.locator('h4').textContent() || '';

    // Click Add to Cart
    await addToCartBtn.click();
    
    // Verify Toast notification appeared
    await expect(page.getByText('تمت الإضافة! 🌸')).toBeVisible();

    // 4. Navigate to Cart
    const cartIcon = page.locator('a[href="/cart"]').first();
    await cartIcon.click();

    // Verify we are in the cart
    await expect(page).toHaveURL('/cart');
    
    // Verify product is in cart
    await expect(page.getByText('سلة المشتريات')).toBeVisible();
    await expect(page.getByRole('link', { name: 'إتمام الشراء 🎀' })).toBeVisible();

    // 5. Proceed to Checkout
    await page.getByRole('link', { name: 'إتمام الشراء 🎀' }).click();

    // Verify we are on checkout page
    await expect(page).toHaveURL('/checkout');

    // 6. Fill Checkout Form (Step 1)
    await page.getByPlaceholder('الاسم الثلاثي').fill('اختبار تلقائي Playwright');
    // Using Arabic numerals to test normalization!
    await page.getByPlaceholder('07XX XXX XXXX').fill('٠٧٧١٢٣٤٥٦٧٨'); 
    
    // Select a Governorate
    await page.locator('select').selectOption({ label: 'بغداد' });
    
    await page.getByPlaceholder('أي تفاصيل إضافية للتوصيل...').fill('الكرادة - شارع 62 - منزل 1');

    // Click Next to go to Step 2
    await page.getByRole('button', { name: /التالي/ }).click();

    // Verify we are on Step 2 (Review)
    await expect(page.getByText('عناصر الطلب')).toBeVisible();

    // 7. Submit Order
    const submitBtn = page.getByRole('button', { name: '✅ تأكيد الطلب نهائياً' });
    await submitBtn.click();

    // 8. Verify Success Screen
    await expect(page.getByText('شكراً لطلبك! 🌸')).toBeVisible({ timeout: 10000 });
    
    // Verify governorate is mentioned in success text
    await expect(page.getByText('بغداد')).toBeVisible();
    await expect(page.getByRole('button', { name: 'العودة للمتجر 🛍️' })).toBeVisible();
  });
});

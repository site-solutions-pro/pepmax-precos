import { test, expect } from '@playwright/test';

const seed = (page, cart) => page.addInitScript(c => {
  if (!sessionStorage.getItem('seeded')) { localStorage.setItem('pepmax-cart', JSON.stringify(c)); sessionStorage.setItem('seeded', '1'); }
}, cart);

test('product page adds to the unified cart and checkout shows it', async ({ page }) => {
  await page.goto('/peptides/bpc-157/?sku=BC10');
  await page.locator('[data-plus]').click();
  await page.locator('[data-cart-add]').click();
  await expect(page.locator('.nav-cart-count')).toHaveText('2');
  await page.locator('a.cart-link').click();
  await expect(page).toHaveURL(/\/checkout\/$/);
  await expect(page.locator('.co-line')).toHaveCount(1);
  await expect(page.locator('.co-line')).toContainText('BPC-157');
  await expect(page.locator('.co-line')).toContainText('SKU BC10');
  await expect(page.locator('[data-total]')).toHaveText('$64.00');
});

test('legacy cart entries are migrated', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('pepmax-cart-v1', JSON.stringify({ RT5: 3 })); sessionStorage.setItem('seeded', '1'); } });
  await page.goto('/checkout/');
  await expect(page.locator('.co-line')).toContainText('Retatrutida');
  await expect(page.locator('[data-total]')).toHaveText('$90.00');
});

test('checkout re-prices from the catalog and requires research-use acknowledgments', async ({ page }) => {
  await seed(page, [{ key: 'x', slug: 'semaglutida', name: 'Semaglutida', sku: 'SM5', presentation: '5 mg', price: 0.01, qty: 2 }]);
  await page.goto('/checkout/');
  await expect(page.locator('[data-total]')).toHaveText('$50.00');
  await page.locator('[data-inc="0"]').click();
  await expect(page.locator('[data-total]')).toHaveText('$75.00');

  const fill = { name: 'Lab Buyer', email: 'buyer@example.com', phone: '+1 555 0100', address: '1 Research Way', city: 'Orlando', region: 'FL', postal: '32801', country: 'USA' };
  for (const [k, v] of Object.entries(fill)) await page.locator(`[name="${k}"]`).fill(v);
  await page.getByRole('button', { name: /Place order request/ }).click();
  await expect(page.locator('#checkoutError')).toBeVisible();
  await expect(page.locator('.co-done')).toHaveCount(0);

  for (const n of ['ackAge', 'ackRuo', 'ackQualified', 'ackTerms']) await page.locator(`[name="${n}"]`).check();
  await page.getByRole('button', { name: /Place order request/ }).click();
  const done = page.locator('.co-done');
  await expect(done).toBeVisible();
  await expect(done.locator('.co-order-id')).toHaveText(/^PMX-\d{8}-[0-9A-F]{6}$/);
  const href = await page.locator('#sendWhatsapp').getAttribute('href');
  expect(href).toContain('https://wa.me/14077519801?text=');
  const text = decodeURIComponent(href.split('text=')[1]);
  expect(text).toContain('Semaglutida 5 mg (SKU SM5) × 3 = $75.00');
  expect(text).toContain('research use only');
  const cart = await page.evaluate(() => localStorage.getItem('pepmax-cart'));
  expect(JSON.parse(cart)).toEqual([]);
});

test('empty checkout links back to the shop', async ({ page }) => {
  await page.goto('/checkout/');
  await expect(page.locator('.co-empty')).toContainText('Your cart is empty');
});

for (const path of ['/pt/checkout/', '/es/checkout/', '/faqs/', '/terms/']) {
  test(`${path} loads with research-use-only footer`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('footer')).toContainText(/research use only|pesquisa|investigación/i);
    await expect(page.locator('footer')).toContainText(/21/);
  });
}

test('shop cart drawer offers checkout', async ({ page }) => {
  await seed(page, [{ key: 'k', slug: 'tirzepatida', name: 'Tirzepatida', sku: 'TR5', presentation: '5 mg', price: 25, qty: 1 }]);
  await page.goto('/shop/');
  await page.evaluate(() => openCart());
  const a = page.locator('.cart-drawer [data-checkout]');
  await expect(a).toHaveText('Checkout');
  await expect(a).toHaveAttribute('href', '../checkout/');
});

test('no dosing or human-use wording on checkout pages', async ({ page }) => {
  for (const path of ['/checkout/', '/faqs/', '/terms/']) {
    await page.goto(path);
    const body = (await page.locator('body').innerText()).toLowerCase();
    for (const bad of ['dosage', 'per day', 'inject', 'weight loss', 'reconstitut']) expect(body).not.toContain(bad);
  }
});

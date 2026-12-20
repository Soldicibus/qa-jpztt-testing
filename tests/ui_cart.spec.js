// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * Допоміжна функція для безпечного закриття банера cookie на сайті AcademyBugs.
 * Якщо банер не з'явився протягом таймауту, тест продовжується без помилки.
 * @param {import('@playwright/test').Page} page
 */
async function dismissCookieBanner(page) {
  const acceptCookiesButton = page.getByRole('button', { name: /accept cookies/i }).first();
  try {
    await acceptCookiesButton.waitFor({ state: 'visible', timeout: 3000 });
    await acceptCookiesButton.click();
  } catch {
    // Банер cookie відсутній або вже прийнятий
  }
}

test.describe('UI E2E (Учасник 1): Каталог товарів та кошик AcademyBugs', () => {
  test('TC-UI-01: Перехід на сторінку товару «DNK Yellow Shoes»', async ({ page }) => {
    // 1. Відкрити каталог товарів AcademyBugs за повним URL
    await page.goto('https://academybugs.com/find-bugs/', { waitUntil: 'domcontentloaded' });

    // 2. Закрити cookie-банер за наявності
    await dismissCookieBanner(page);

    // 3. Обрати товар «DNK Yellow Shoes» у каталозі
    await page.getByRole('link', { name: 'DNK Yellow Shoes' }).first().click();

    // 4. Перевірити перехід та заголовок h1 на сторінці товару
    await expect(page).toHaveURL(/.*dnk-yellow-shoes/);
    await expect(page.locator('h1').first()).toHaveText('DNK Yellow Shoes');
  });

  test('TC-UI-03: Додавання товару «Blue Tshirt» у кошик', async ({ page }) => {
    // 1. Відкрити картку товару «Blue Tshirt» за повним URL
    await page.goto('https://academybugs.com/store/blue-tshirt/', { waitUntil: 'domcontentloaded' });

    // 2. Закрити cookie-банер за наявності
    await dismissCookieBanner(page);

    // 3. Натиснути кнопку «ADD TO CART»
    await page.getByRole('button', { name: 'ADD TO CART' }).click();

    // 4. Перевірити перехід у кошик /my-cart/ та наявність товару «Blue Tshirt»
    await expect(page).toHaveURL(/.*my-cart/);
    await expect(page.getByRole('link', { name: 'Blue Tshirt' }).first()).toBeVisible();
  });
});

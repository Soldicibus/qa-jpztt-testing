// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * Закриває банер згоди на використання cookies (Complianz), якщо він відображається.
 * @param {import('@playwright/test').Page} page
 */
async function dismissCookieBanner(page) {
  const acceptBtn = page.getByRole('button', { name: /accept cookies/i });
  try {
    await acceptBtn.waitFor({ state: 'visible', timeout: 3500 });
    await acceptBtn.click();
    await acceptBtn.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  } catch {
    // Банер не з'явився або вже був прийнятий у поточній сесії
  }
}

test.describe('Frontend UI: Каталог, сортування та пошук (AcademyBugs)', () => {
  test('TC-UI-05 (UC-3): Сортування каталогу за зростанням ціни (Price Low-High)', async ({ page }) => {
    // 1. Відкриваємо каталог за повним URL (baseURL у конфігурації налаштовано на Petstore API)
    await page.goto('https://academybugs.com/find-bugs/', { waitUntil: 'domcontentloaded' });
    const productCards = page.locator('li.ec_product_li');
    await productCards.first().waitFor({ state: 'visible' });
    await dismissCookieBanner(page);

    // 2. Перевіряємо початковий стан каталогу до застосування сортування
    const sortSelect = page.locator('#sortfield');
    await expect(sortSelect).toHaveValue('0');
    await expect(productCards).toHaveCount(18);
    await expect(page.locator('.ec_product_page_showing')).toContainText('Showing all 18 results');
    await expect(productCards.first().locator('.ec_product_title_type1 a')).toHaveText('DNK Yellow Shoes');

    // 3. Обираємо сортування "Price Low-High" (value="1") та очікуємо оновлення URL
    await Promise.all([
      page.waitForURL(/filternum=1/),
      sortSelect.selectOption('1'),
    ]);
    await productCards.first().waitFor({ state: 'visible' });

    // 4. Перевіряємо оновлений порядок товарів, кількість карток та межі цін
    await expect(sortSelect).toHaveValue('1');
    await expect(productCards).toHaveCount(18);
    await expect(productCards.first().locator('.ec_product_title_type1 a')).toHaveText('Flamingo Tshirt');
    await expect(productCards.first().locator('.ec_price_container_type1 .ec_price_type1')).toHaveText('$15.14');
    await expect(productCards.last().locator('.ec_product_title_type1 a')).toHaveText('Black Over-the-shoulder Handbag');
    await expect(productCards.last().locator('.ec_price_container_type1 .ec_price_type1')).toHaveText('$478.00');

    // 5. Валідуємо монотонне неспадання цін для всіх 17 товарів каталогу з видимим цінником
    const numericPrices = await productCards.evaluateAll((cards) =>
      cards
        .map((card) => card.querySelector('.ec_price_container_type1 .ec_price_type1')?.textContent?.trim() || null)
        .filter(Boolean)
        .map((priceText) => parseFloat(priceText.replace(/[^0-9.]/g, '')))
    );
    expect(numericPrices.length).toBe(17);
    for (let i = 0; i < numericPrices.length - 1; i++) {
      expect(numericPrices[i]).toBeLessThanOrEqual(numericPrices[i + 1]);
    }

    await expect(page.locator('.academy-bug-overlay, .academy-bug-info-overlay')).toHaveCount(0);
  });

  test('TC-UI-07 (UC-4): Пошук товарів через бічну панель Product Search у каталозі', async ({ page }) => {
    // 1. Відкриваємо сторінку магазину з бічною панеллю пошуку та фільтрів
    await page.goto('https://academybugs.com/store/', { waitUntil: 'domcontentloaded' });
    const productCards = page.locator('li.ec_product_li');
    await productCards.first().waitFor({ state: 'visible' });
    await dismissCookieBanner(page);

    await expect(productCards).toHaveCount(18);

    // 2. Вводимо пошуковий запит "Blue" у віджет Product Search і виконуємо пошук
    const searchInput = page.locator('input.ec_search_input[name="ec_search"]');
    const searchButton = page.locator('.ec_search_widget input[type="submit"]');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Blue');

    await Promise.all([
      page.waitForURL(/ec_search=Blue/),
      searchButton.click(),
    ]);
    await productCards.first().waitFor({ state: 'visible' });

    // 3. Перевіряємо лічильник результатів, точну кількість і відповідність усіх знайдених товарів
    await expect(page.locator('.ec_product_page_showing')).toContainText('Showing all 4 results');
    await expect(productCards).toHaveCount(4);

    const foundTitles = await productCards.locator('.ec_product_title_type1 a').allTextContents();
    const cleanedTitles = foundTitles.map((title) => title.trim());
    expect(cleanedTitles).toEqual([
      'Blue Hoodie',
      'Blue Tshirt',
      'Dark Blue Denim Jeans',
      'Faint Washed Denim Blue Jeans',
    ]);
    for (const title of cleanedTitles) {
      expect(title.toLowerCase()).toContain('blue');
    }

    await expect(page.locator('.academy-bug-overlay, .academy-bug-info-overlay')).toHaveCount(0);
  });
});

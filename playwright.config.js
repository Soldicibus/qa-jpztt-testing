// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Конфігурація Playwright для групового проєкту (ПЗ №13–20).
 * Для API-тестів вказано baseURL з кінцевим слешем (/v2/),
 * тому в API-тестах використовуються відносні шляхи без початкового '/'.
 * У UI-тестах завжди вказується повний URL із протоколом (https://academybugs.com/...).
 */
module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : 2,
  timeout: 45000,
  expect: {
    timeout: 15000,
  },
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: 'https://petstore.swagger.io/v2/',
    extraHTTPHeaders: {
      Accept: 'application/json',
    },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },

  /* За вимогою ТЗ активним залишено лише chromium, щоб уникнути конфліктів
     паралельного створення/видалення об'єктів на спільному сервері Petstore у CI/CD */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});

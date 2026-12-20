# QA E-Commerce Pipeline (Груповий проєкт ПЗ №13–20)

Комплексний конвеєр забезпечення якості для двокомпонентної платформи електронної комерції:
- **Frontend UI:** інтернет-магазин [AcademyBugs](https://academybugs.com/find-bugs/)
- **Backend REST API:** сервіс [Swagger Petstore](https://petstore.swagger.io/v2/)

> Проєкт оформлено з урахуванням оновлених методичних вимог (спрощення від 09.12): без дошки Trello та без окремих формальних баг-репортів — результати ручних перевірок, статус `Pass/Fail` та виявлені невідповідності одразу зафіксовані у загальному звіті команди та зведені на QA-дашборді.

## Склад команди та розподіл ролей

| Роль | Виконавець | Група | Git-гілка | Зона відповідальності | Code Review для |
|---|---|---|---|---|---|
| **Учасник 1:** QA Lead, CI/CD & E2E Architect | **Курсов Сергій Олександрович** | `ІПЗ-4.03` | `feat/serhii-ui-cart` | Ініціалізація репозиторію, `playwright.config.js`, CI/CD (`playwright.yml`), UC-1/UC-2, `tests/ui_cart.spec.js`, Merge | Учасник 4 |
| **Учасник 2:** Frontend UI QA Engineer | **Матвєєнко Олександра Олександрівна** | `ІПЗ-4.03` | `feat/oleksandra-ui-catalog` | Нові унікальні UC-3/UC-4, 4 тест-кейси (`2 Pass + 2 Fail`), `tests/ui_catalog.spec.js` | Учасник 3 |
| **Учасник 3:** Backend API QA Engineer | **Бандиш Ілля Володимирович** | `ІПЗ-4.03` | `feat/illya-api-pet` | Ручні CRUD-перевірки `/pet`, 4 негативні експерименти, `tests/api_pet.spec.js`, експеримент синхронізації зі Swagger | Учасник 2 |
| **Учасник 4:** Performance & Analytics QA Engineer | **Погоня Андрій Ігорович** | `ІПЗ-4.03` | `feat/andriy-perf-analytics` | API-тести `/store` (`tests/api_store.spec.js`), `load-test.yml` (Artillery 5 RPS / 50 RPS), QA-дашборд (Chart.js + Excel), аналіз SLA | Учасник 1 |

## Структура репозиторію

```text
qa-jpztt-testing/
├── .github/
│   └── workflows/
│       └── playwright.yml        # GitHub Actions CI/CD (Chromium, HTML-звіт артефактом)
├── dashboard/
│   └── index.html                # Інтерактивний QA-дашборд (4 віджети на Chart.js)
├── tests/
│   ├── ui_cart.spec.js           # 2 UI-автотести: картка DNK Yellow Shoes та кошик Blue Tshirt
│   ├── ui_catalog.spec.js        # 2 UI-автотести: каталог, фільтрація/сортування AcademyBugs
│   ├── api_pet.spec.js           # 2 API-автотести: CRUD /pet та пошук findByStatus + 404
│   └── api_store.spec.js         # 2 API-автотести: CRUD /store/order та /store/inventory
├── .gitignore
├── load-test.yml                 # Конфігурація навантажувального тестування Artillery
├── package.json
└── playwright.config.js          # baseURL Petstore + активний проєкт лише chromium
```

## Швидкий старт

```powershell
# 1. Встановити залежності та браузер Chromium
npm ci
npx playwright install chromium

# 2. Запустити всі 8 автотестів (4 UI + 4 API) у Chromium
npx playwright test

# 3. Запустити окремо UI або API тести
npm run test:ui
npm run test:api

# 4. Відкрити HTML-звіт Playwright
npx playwright show-report

# 5. Запустити навантажувальне тестування Artillery (стрес-сценарій)
npx artillery run load-test.yml
```

*(У Windows PowerShell за активної ExecutionPolicy замість `npm`/`npx` використовуйте `npm.cmd`/`npx.cmd`.)*

## Інтерактивний QA-дашборд
Відкрийте у браузері файл [`dashboard/index.html`](dashboard/index.html), щоб переглянути 4 зведені віджети:
1. Статус автотестів Playwright (UI vs API).
2. Розподіл виявлених невідповідностей за критичністю (`Critical` / `Major` / `Minor`).
3. Деградація часу відгуку API (`5 RPS` vs `50 RPS`) з пороговою лінією **SLA = 500 мс**.
4. Надійність сервера під стрес-навантаженням (`HTTP 200 OK` vs `ETIMEDOUT`).

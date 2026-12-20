// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Backend REST API: /store (Swagger Petstore)', () => {
  test('TC-API-STORE-01: Повний життєвий цикл замовлення (POST -> GET -> DELETE -> GET 404)', async ({ request }) => {
    const orderId = Math.floor(100000 + Math.random() * 899999);
    const orderPayload = {
      id: orderId,
      petId: 500000 + (orderId % 10000),
      quantity: 2,
      shipDate: new Date().toISOString(),
      status: 'placed',
      complete: true,
    };

    // 1. Створення замовлення (POST store/order)
    const createResponse = await request.post('store/order', {
      data: orderPayload,
    });
    expect(createResponse.status()).toBe(200);

    const createdOrder = await createResponse.json();
    expect(createdOrder.id).toBe(orderId);
    expect(createdOrder.petId).toBe(orderPayload.petId);
    expect(createdOrder.quantity).toBe(orderPayload.quantity);
    expect(createdOrder.status).toBe('placed');
    expect(createdOrder.complete).toBe(true);

    // 2. Отримання створеного замовлення (GET store/order/{orderId}) з урахуванням реплікації Petstore
    let fetchedOrder;
    await expect
      .poll(
        async () => {
          const res = await request.get(`store/order/${orderId}`);
          if (res.status() === 200) {
            fetchedOrder = await res.json();
          }
          return res.status();
        },
        {
          message: `Очікувалось отримання замовлення id=${orderId} зі статусом 200`,
          timeout: 15000,
          intervals: [500, 1000, 2000],
        }
      )
      .toBe(200);

    expect(fetchedOrder).toMatchObject({
      id: orderId,
      petId: orderPayload.petId,
      quantity: orderPayload.quantity,
      status: 'placed',
      complete: true,
    });

    // 3. Видалення замовлення (DELETE store/order/{orderId})
    await expect
      .poll(
        async () => {
          const res = await request.delete(`store/order/${orderId}`);
          if (res.status() === 200) {
            const body = await res.json();
            expect(body.code).toBe(200);
            expect(body.message).toBe(String(orderId));
          }
          return res.status();
        },
        {
          message: `Очікувалось успішне видалення замовлення id=${orderId}`,
          timeout: 15000,
          intervals: [500, 1000, 2000],
        }
      )
      .toBe(200);

    // 4. Перевірка, що замовлення більше не існує (GET store/order/{orderId} -> 404)
    await expect
      .poll(
        async () => {
          const res = await request.get(`store/order/${orderId}`);
          return res.status();
        },
        {
          message: `Очікувався статус 404 після видалення замовлення id=${orderId}`,
          timeout: 15000,
          intervals: [500, 1000, 2000],
        }
      )
      .toBe(404);
  });

  test('TC-API-STORE-02: Отримання та валідація інвентарю магазину (GET store/inventory)', async ({ request }) => {
    const response = await request.get('store/inventory');
    expect(response.status()).toBe(200);

    const inventory = await response.json();
    expect(inventory).not.toBeNull();
    expect(typeof inventory).toBe('object');
    expect(Array.isArray(inventory)).toBe(false);

    const entries = Object.entries(inventory);
    expect(entries.length).toBeGreaterThan(0);

    // Кожен лічильник статусів у інвентарі повинен бути невід'ємним цілим числом
    for (const [, count] of entries) {
      expect(typeof count).toBe('number');
      expect(Number.isFinite(count)).toBe(true);
      expect(count).toBeGreaterThanOrEqual(0);
    }

    // Перевірка наявності стандартних статусів Petstore ('available', 'sold' або 'pending')
    const hasKnownStatuses = ['available', 'sold', 'pending'].some(
      (key) => typeof inventory[key] === 'number'
    );
    expect(hasKnownStatuses).toBe(true);

    if ('available' in inventory) {
      expect(typeof inventory.available).toBe('number');
    }
    if ('sold' in inventory) {
      expect(typeof inventory.sold).toBe('number');
    }
    if ('pending' in inventory) {
      expect(typeof inventory.pending).toBe('number');
    }
  });
});

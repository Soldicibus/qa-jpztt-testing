// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * Генерує унікальний 9-значний числовий ідентифікатор,
 * щоб уникнути колізій із даними інших користувачів публічного Swagger Petstore.
 */
function generatePetId() {
  return Math.floor(100000000 + Math.random() * 900000000);
}

test.describe('Backend REST API: модуль /pet (Swagger Petstore)', () => {
  test('Повний життєвий цикл улюбленця (CRUD)', async ({ request }) => {
    const petId = generatePetId();
    let isDeleted = false;

    console.log(`Починаємо тест для котика з ID: ${petId}`);

    try {
      // 1. CREATE (POST) — створення нового улюбленця
      const createPayload = {
        id: petId,
        category: { id: 1, name: 'Cats' },
        name: 'QA-Student-Cat',
        photoUrls: ['https://example.com/qa-student-cat.jpg'],
        tags: [{ id: 1, name: 'qa-automation' }],
        status: 'available',
      };

      const createResponse = await request.post('pet', { data: createPayload });
      expect(createResponse.status()).toBe(200);
      const createdPet = await createResponse.json();
      expect(createdPet.id).toBe(petId);
      expect(createdPet.name).toBe('QA-Student-Cat');
      expect(createdPet.status).toBe('available');
      console.log(`✅ POST /pet: котик створений (ID=${petId})`);

      // 2. READ (GET) — очікування доступності запису з урахуванням eventual consistency
      await expect
        .poll(
          async () => {
            const getResponse = await request.get(`pet/${petId}`);
            if (getResponse.status() !== 200) {
              return { status: getResponse.status(), name: null };
            }
            const fetchedPet = await getResponse.json();
            return { status: getResponse.status(), name: fetchedPet.name };
          },
          {
            message: `Очікуємо, що GET pet/${petId} поверне 200 і name="QA-Student-Cat"`,
            intervals: [300, 500, 1000],
            timeout: 15000,
          }
        )
        .toEqual({ status: 200, name: 'QA-Student-Cat' });
      console.log(`✅ GET /pet/${petId}: запис підтверджено в базі`);

      // 3. UPDATE (PUT) — оновлення імені улюбленця
      const updatePayload = {
        ...createPayload,
        name: 'QA-Student-Cat-Updated',
      };

      const updateResponse = await request.put('pet', { data: updatePayload });
      expect(updateResponse.status()).toBe(200);
      const updatedPet = await updateResponse.json();
      expect(updatedPet.id).toBe(petId);
      expect(updatedPet.name).toBe('QA-Student-Cat-Updated');
      console.log(`✅ PUT /pet: ім'я оновлено на QA-Student-Cat-Updated`);

      // 4. READ AFTER UPDATE (GET) — перевірка оновленого стану
      await expect
        .poll(
          async () => {
            const getUpdatedResponse = await request.get(`pet/${petId}`);
            if (getUpdatedResponse.status() !== 200) {
              return { status: getUpdatedResponse.status(), name: null };
            }
            const fetchedUpdatedPet = await getUpdatedResponse.json();
            return { status: getUpdatedResponse.status(), name: fetchedUpdatedPet.name };
          },
          {
            message: `Очікуємо, що GET pet/${petId} поверне оновлене ім'я QA-Student-Cat-Updated`,
            intervals: [300, 500, 1000],
            timeout: 15000,
          }
        )
        .toEqual({ status: 200, name: 'QA-Student-Cat-Updated' });
      console.log(`✅ GET /pet/${petId}: оновлення підтверджено`);

      // 5. DELETE — видалення тестового запису (post-condition cleanup)
      await expect
        .poll(
          async () => {
            const deleteResponse = await request.delete(`pet/${petId}`);
            return deleteResponse.status();
          },
          {
            message: `Очікуємо 200 від DELETE pet/${petId}`,
            intervals: [300, 500, 1000],
            timeout: 15000,
          }
        )
        .toBe(200);
      isDeleted = true;
      console.log(`✅ DELETE /pet/${petId}: котика видалено`);

      // 6. VERIFY DELETED (GET) — підтвердження відсутності запису (404 Not Found)
      await expect
        .poll(
          async () => {
            const verifyDeleteResponse = await request.get(`pet/${petId}`);
            return verifyDeleteResponse.status();
          },
          {
            message: `Очікуємо 404 Not Found після видалення pet/${petId}`,
            intervals: [300, 500, 1000],
            timeout: 15000,
          }
        )
        .toBe(404);
      console.log(`✅ GET /pet/${petId}: видалення підтверджено (404 Not Found)`);
    } finally {
      if (!isDeleted) {
        await request.delete(`pet/${petId}`).catch(() => {});
      }
    }
  });

  test('Пошук улюбленців за статусом та негативна перевірка 404', async ({ request }) => {
    // 1. Позитивна перевірка: пошук за статусом available
    const listResponse = await request.get('pet/findByStatus?status=available');
    expect(listResponse.status()).toBe(200);

    const pets = await listResponse.json();
    expect(Array.isArray(pets)).toBe(true);
    expect(pets.length).toBeGreaterThan(0);
    expect(pets[0]).toHaveProperty('id');
    expect(pets[0].status).toBe('available');
    expect(
      pets.every((pet) => typeof pet.id === 'number' && pet.status === 'available')
    ).toBe(true);
    console.log(`✅ GET /pet/findByStatus?status=available повернув ${pets.length} записів`);

    // 2. Негативна перевірка: запит неіснуючого ID має повертати 404 Not Found
    const nonExistentId = 999000000000 + Math.floor(Math.random() * 99999999);
    await request.delete(`pet/${nonExistentId}`).catch(() => {});

    const notFoundResponse = await request.get(`pet/${nonExistentId}`);
    expect(notFoundResponse.status()).toBe(404);
    const errorBody = await notFoundResponse.json();
    expect(errorBody.message).toBe('Pet not found');
    console.log(`✅ GET /pet/${nonExistentId} коректно повернув 404 (${errorBody.message})`);
  });
});

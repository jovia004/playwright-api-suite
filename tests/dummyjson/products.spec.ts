import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { MessageSchema, ProductPageSchema, ProductSchema } from '@src/schemas/dummyJson';

test.describe('DummyJSON: products', () => {
  test('limit and skip paginate without overlap', { tag: '@smoke' }, async ({ dummyJson }) => {
    const first = await parseBody(await dummyJson.listProducts({ limit: 5, skip: 0 }), ProductPageSchema);
    const second = await parseBody(await dummyJson.listProducts({ limit: 5, skip: 5 }), ProductPageSchema);
    expect(first.products).toHaveLength(5);
    expect(second).toMatchObject({ skip: 5, limit: 5, total: first.total });
    const firstIds = new Set(first.products.map((p) => p.id));
    expect(second.products.some((p) => firstIds.has(p.id))).toBe(false);
  });

  test('search returns only matching products', async ({ dummyJson }) => {
    const res = await dummyJson.searchProducts('phone');
    await expectStatus(res, 200);
    const page = await parseBody(res, ProductPageSchema);
    expect(page.products.length).toBeGreaterThan(0);
    // Search matches title or description; check that every hit mentions the term somewhere.
    const raw = (await res.json()) as { products: Array<{ title: string; description: string }> };
    expect(raw.products.every((p) => `${p.title} ${p.description}`.toLowerCase().includes('phone'))).toBe(true);
  });

  test('get a product by id', async ({ dummyJson }) => {
    const res = await dummyJson.getProduct(1);
    await expectStatus(res, 200);
    expect((await parseBody(res, ProductSchema)).id).toBe(1);
  });

  test('unknown product returns 404 with a message', async ({ dummyJson }) => {
    const res = await dummyJson.getProduct(999_999);
    await expectStatus(res, 404);
    expect((await parseBody(res, MessageSchema)).message).toContain('999999');
  });
});

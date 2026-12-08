import { z } from 'zod';
import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { GoRestUserSchema } from '@src/schemas/goRest';
import { buildGoRestUser } from '@src/data/factories';

test.describe('GoRest: public reads (no token)', () => {
  test('list users is public and matches the schema', { tag: '@smoke' }, async ({ goRest }) => {
    const res = await goRest.listUsers();
    await expectStatus(res, 200);
    const users = await parseBody(res, z.array(GoRestUserSchema));
    expect(users.length).toBeGreaterThan(0);
  });

  test('per_page is honoured and pagination headers are present', async ({ goRest }) => {
    const res = await goRest.listUsers({ page: 1, per_page: 5 });
    await expectStatus(res, 200);
    expect(await res.json()).toHaveLength(5);
    const headers = res.headers();
    expect(headers['x-pagination-limit']).toBe('5');
    expect(Number(headers['x-pagination-page'])).toBe(1);
  });

  test('create without a token is rejected with 401', async ({ goRest }) => {
    await expectStatus(await goRest.createUser(buildGoRestUser()), 401);
  });
});

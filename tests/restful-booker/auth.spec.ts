import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { AuthFailureSchema, AuthTokenSchema } from '@src/schemas/restfulBooker';
import { env } from '@src/config/env';

test.describe('Restful-Booker: health and auth', () => {
  test('health check responds', { tag: '@smoke' }, async ({ booker }) => {
    // The API returns 201 Created for /ping. Documented quirk, asserted as-is.
    await expectStatus(await booker.ping(), 201);
  });

  test('valid credentials return a token', { tag: '@smoke' }, async ({ booker }) => {
    const res = await booker.createToken(env.booker.username, env.booker.password);
    await expectStatus(res, 200);
    const { token } = await parseBody(res, AuthTokenSchema);
    expect(token).toMatch(/^[a-z0-9]+$/i);
  });

  test('bad credentials return a reason, not a token', async ({ booker }) => {
    const res = await booker.createToken(env.booker.username, 'definitely-wrong');
    // Quirk: failure is a 200 with a reason body, so assert on the body shape.
    await expectStatus(res, 200);
    const body = await parseBody(res, AuthFailureSchema);
    expect(body.reason).toBe('Bad credentials');
    expect(body).not.toHaveProperty('token');
  });
});

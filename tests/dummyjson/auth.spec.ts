import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { LoginSchema, MeSchema, MessageSchema } from '@src/schemas/dummyJson';
import { env } from '@src/config/env';

test.describe('DummyJSON: JWT auth', () => {
  test('login returns access and refresh tokens', { tag: '@smoke' }, async ({ dummyJson }) => {
    const res = await dummyJson.login(env.dummyJson.username, env.dummyJson.password);
    await expectStatus(res, 200);
    const body = await parseBody(res, LoginSchema);
    expect(body.username).toBe(env.dummyJson.username);
    // A JWT has three dot-separated base64url segments.
    expect(body.accessToken.split('.')).toHaveLength(3);
  });

  test('bearer token identifies the logged-in user', async ({ dummyJson }) => {
    const login = await parseBody(await dummyJson.login(env.dummyJson.username, env.dummyJson.password), LoginSchema);
    const res = await dummyJson.me(login.accessToken);
    await expectStatus(res, 200);
    expect(await parseBody(res, MeSchema)).toMatchObject({ id: login.id, username: login.username });
  });

  test('refresh token issues a new access token', async ({ dummyJson }) => {
    const login = await parseBody(await dummyJson.login(env.dummyJson.username, env.dummyJson.password), LoginSchema);
    const res = await dummyJson.refresh(login.refreshToken);
    await expectStatus(res, 200);
    const body = (await res.json()) as { accessToken?: string };
    expect(body.accessToken).toBeTruthy();
    await expectStatus(await dummyJson.me(body.accessToken), 200);
  });

  test('wrong password is rejected', async ({ dummyJson }) => {
    const res = await dummyJson.login(env.dummyJson.username, 'wrong-password');
    await expectStatus(res, 400);
    expect((await parseBody(res, MessageSchema)).message).toMatch(/invalid credentials/i);
  });

  test('protected route without a token is unauthorized', async ({ dummyJson }) => {
    await expectStatus(await dummyJson.me(), 401);
  });
});

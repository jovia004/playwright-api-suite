import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { env, missingEnvReason } from '../config/env';
import { expectStatus, parseBody } from '../clients/BaseClient';
import { RestfulBookerClient } from '../clients/RestfulBookerClient';
import { JsonPlaceholderClient } from '../clients/JsonPlaceholderClient';
import { DummyJsonClient } from '../clients/DummyJsonClient';
import { GoRestClient, type NewGoRestUser } from '../clients/GoRestClient';
import { AuthTokenSchema, CreatedBookingSchema, type Booking } from '../schemas/restfulBooker';
import { GoRestUserSchema, type GoRestUser } from '../schemas/goRest';
import { buildBooking, buildGoRestUser } from '../data/factories';

type WorkerFixtures = {
  booker: RestfulBookerClient;
  bookerToken: string;
  jsonPlaceholder: JsonPlaceholderClient;
  dummyJson: DummyJsonClient;
  goRest: GoRestClient;
};

type TestFixtures = {
  /** Creates bookings and deletes them after the test, pass or fail. */
  bookings: { create(overrides?: Partial<Booking>): Promise<{ id: number; booking: Booking }> };
  /** GoRest client with a bearer token. Skips the test when GOREST_TOKEN is missing. */
  goRestAuthed: GoRestClient;
  /** Creates GoRest users and deletes them after the test. Needs GOREST_TOKEN. */
  goRestUsers: { create(overrides?: Partial<NewGoRestUser>): Promise<GoRestUser> };
};

/**
 * Request contexts are worker-scoped: one connection pool per service per worker,
 * disposed when the worker exits. Clients are stateless wrappers around them.
 */
async function workerContext(
  playwright: { request: { newContext(o: object): Promise<APIRequestContext> } },
  baseURL: string,
  extraHTTPHeaders: Record<string, string> = {},
) {
  return playwright.request.newContext({
    baseURL,
    extraHTTPHeaders: { Accept: 'application/json', ...extraHTTPHeaders },
    timeout: 20_000,
  });
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  booker: [
    async ({ playwright }, use) => {
      const ctx = await workerContext(playwright, env.booker.baseURL);
      await use(new RestfulBookerClient(ctx));
      await ctx.dispose();
    },
    { scope: 'worker' },
  ],

  // One login per worker rather than per test: fewer calls against a shared free host.
  bookerToken: [
    async ({ booker }, use) => {
      const res = await booker.createToken(env.booker.username, env.booker.password);
      await expectStatus(res, 200);
      const body: unknown = await res.json();
      const parsed = AuthTokenSchema.safeParse(body);
      if (!parsed.success) {
        // Restful-Booker answers bad credentials with 200 and {"reason":"Bad credentials"}.
        throw new Error(`Restful-Booker login failed for "${env.booker.username}": ${JSON.stringify(body)}`);
      }
      await use(parsed.data.token);
    },
    { scope: 'worker' },
  ],

  jsonPlaceholder: [
    async ({ playwright }, use) => {
      const ctx = await workerContext(playwright, env.jsonPlaceholder.baseURL);
      await use(new JsonPlaceholderClient(ctx));
      await ctx.dispose();
    },
    { scope: 'worker' },
  ],

  dummyJson: [
    async ({ playwright }, use) => {
      const ctx = await workerContext(playwright, env.dummyJson.baseURL);
      await use(new DummyJsonClient(ctx));
      await ctx.dispose();
    },
    { scope: 'worker' },
  ],

  goRest: [
    async ({ playwright }, use) => {
      const ctx = await workerContext(playwright, env.goRest.baseURL);
      await use(new GoRestClient(ctx));
      await ctx.dispose();
    },
    { scope: 'worker' },
  ],

  bookings: async ({ booker, bookerToken }, use) => {
    const created: number[] = [];
    await use({
      async create(overrides = {}) {
        const res = await booker.createBooking(buildBooking(overrides));
        await expectStatus(res, 200);
        const { bookingid, booking } = await parseBody(res, CreatedBookingSchema);
        created.push(bookingid);
        return { id: bookingid, booking };
      },
    });
    // Best-effort cleanup; a test may already have deleted its booking.
    for (const id of created) await booker.deleteBooking(id, bookerToken);
  },

  goRestAuthed: async ({ playwright }, use, testInfo) => {
    const reason = missingEnvReason('GOREST_TOKEN');
    testInfo.skip(!!reason, reason);
    const ctx = await workerContext(playwright, env.goRest.baseURL, {
      Authorization: `Bearer ${env.goRest.token}`,
    });
    await use(new GoRestClient(ctx));
    await ctx.dispose();
  },

  goRestUsers: async ({ goRestAuthed }, use) => {
    const created: number[] = [];
    await use({
      async create(overrides = {}) {
        const res = await goRestAuthed.createUser(buildGoRestUser(overrides));
        await expectStatus(res, 201);
        const user = await parseBody(res, GoRestUserSchema);
        created.push(user.id);
        return user;
      },
    });
    for (const id of created) await goRestAuthed.deleteUser(id);
  },
});

export { expect };

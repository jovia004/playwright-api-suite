import { test } from '@src/fixtures';
import { expectStatus } from '@src/clients/BaseClient';
import { buildBooking } from '@src/data/factories';

test.describe('Restful-Booker: authorization and errors', () => {
  test('update without a token is forbidden', async ({ booker, bookings }) => {
    const { id } = await bookings.create();
    await expectStatus(await booker.updateBooking(id, buildBooking()), 403);
  });

  test('delete with an invalid token is forbidden', async ({ booker, bookings }) => {
    const { id } = await bookings.create();
    await expectStatus(await booker.deleteBooking(id, 'not-a-real-token'), 403);
  });

  test('unknown booking id returns 404', async ({ booker }) => {
    await expectStatus(await booker.getBooking(987_654_321), 404);
  });
});

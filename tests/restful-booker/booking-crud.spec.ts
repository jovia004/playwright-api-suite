import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { BookingIdListSchema, BookingSchema, CreatedBookingSchema } from '@src/schemas/restfulBooker';
import { buildBooking } from '@src/data/factories';

test.describe('Restful-Booker: booking lifecycle', () => {
  test('create a booking and read it back', { tag: '@smoke' }, async ({ booker, bookings }) => {
    const { id, booking } = await bookings.create();
    const res = await booker.getBooking(id);
    await expectStatus(res, 200);
    expect(await parseBody(res, BookingSchema)).toEqual(booking);
  });

  test('create echoes the payload with a new id', async ({ booker, bookerToken }) => {
    const payload = buildBooking({ additionalneeds: 'Late checkout' });
    const res = await booker.createBooking(payload);
    await expectStatus(res, 200);
    const created = await parseBody(res, CreatedBookingSchema);
    expect(created.booking).toEqual(payload);
    await booker.deleteBooking(created.bookingid, bookerToken);
  });

  test('filter bookings by name finds the new booking', async ({ booker, bookings }) => {
    const { id, booking } = await bookings.create();
    const res = await booker.listBookingIds({ firstname: booking.firstname, lastname: booking.lastname });
    await expectStatus(res, 200);
    const ids = (await parseBody(res, BookingIdListSchema)).map((b) => b.bookingid);
    expect(ids).toContain(id);
  });

  test('full update replaces every field', async ({ booker, bookerToken, bookings }) => {
    const { id } = await bookings.create();
    const replacement = buildBooking({ lastname: 'Updated', totalprice: 999, depositpaid: false });
    const res = await booker.updateBooking(id, replacement, bookerToken);
    await expectStatus(res, 200);
    expect(await parseBody(res, BookingSchema)).toEqual(replacement);
  });

  test('partial update changes only the given fields', async ({ booker, bookerToken, bookings }) => {
    const { id, booking } = await bookings.create();
    const res = await booker.partialUpdateBooking(id, { totalprice: 42 }, bookerToken);
    await expectStatus(res, 200);
    expect(await parseBody(res, BookingSchema)).toEqual({ ...booking, totalprice: 42 });
  });

  test('delete removes the booking', async ({ booker, bookerToken, bookings }) => {
    const { id } = await bookings.create();
    // Quirk: a successful DELETE returns 201 Created.
    await expectStatus(await booker.deleteBooking(id, bookerToken), 201);
    await expectStatus(await booker.getBooking(id), 404);
  });
});

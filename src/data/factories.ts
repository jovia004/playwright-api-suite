import { randomUUID } from 'node:crypto';
import type { Booking } from '../schemas/restfulBooker';
import type { NewGoRestUser } from '../clients/GoRestClient';

/** Short unique suffix so parallel workers and reruns never collide on shared public data. */
export const uid = () => randomUUID().slice(0, 8);

function isoDate(daysFromToday: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: `Pw${uid()}`,
    lastname: 'ApiSuite',
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: isoDate(30), checkout: isoDate(33) },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

export function buildGoRestUser(overrides: Partial<NewGoRestUser> = {}): NewGoRestUser {
  const id = uid();
  return {
    name: `Playwright Suite ${id}`,
    // example.com is reserved (RFC 2606) so no real inbox is ever addressed.
    email: `pw-suite-${id}@example.com`,
    gender: 'female',
    status: 'active',
    ...overrides,
  };
}

import { BaseClient } from './BaseClient';
import type { Booking } from '../schemas/restfulBooker';

/** https://restful-booker.herokuapp.com/apidoc/index.html */
export class RestfulBookerClient extends BaseClient {
  ping() {
    return this.get('/ping');
  }

  createToken(username: string, password: string) {
    return this.post('/auth', { data: { username, password } });
  }

  listBookingIds(filter: { firstname?: string; lastname?: string } = {}) {
    return this.get('/booking', { params: filter });
  }

  getBooking(id: number) {
    return this.get(`/booking/${id}`);
  }

  createBooking(booking: Booking) {
    return this.post('/booking', { data: booking });
  }

  /** Writes authenticate with a cookie token; omit it to exercise the 403 path. */
  updateBooking(id: number, booking: Booking, token?: string) {
    return this.put(`/booking/${id}`, { data: booking, headers: this.auth(token) });
  }

  partialUpdateBooking(id: number, changes: Partial<Booking>, token?: string) {
    return this.patch(`/booking/${id}`, { data: changes, headers: this.auth(token) });
  }

  deleteBooking(id: number, token?: string) {
    return this.delete(`/booking/${id}`, { headers: this.auth(token) });
  }

  private auth(token?: string): Record<string, string> {
    return token ? { Cookie: `token=${token}` } : {};
  }
}

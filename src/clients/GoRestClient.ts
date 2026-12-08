import { BaseClient } from './BaseClient';
import type { GoRestUser } from '../schemas/goRest';

export type NewGoRestUser = Omit<GoRestUser, 'id'>;

/**
 * https://gorest.co.in/ - reads are public, writes need a bearer token.
 * The token is bound to the request context in the fixture, not passed per call.
 */
export class GoRestClient extends BaseClient {
  listUsers(page: { page?: number; per_page?: number } = {}) {
    return this.get('/public/v2/users', { params: page });
  }

  getUser(id: number) {
    return this.get(`/public/v2/users/${id}`);
  }

  createUser(user: Partial<NewGoRestUser>) {
    return this.post('/public/v2/users', { data: user });
  }

  updateUser(id: number, changes: Partial<NewGoRestUser>) {
    return this.patch(`/public/v2/users/${id}`, { data: changes });
  }

  deleteUser(id: number) {
    return this.delete(`/public/v2/users/${id}`);
  }
}

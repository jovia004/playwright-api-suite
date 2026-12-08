import { BaseClient } from './BaseClient';

/** https://dummyjson.com/docs (JWT auth plus a paginated product catalogue) */
export class DummyJsonClient extends BaseClient {
  login(username: string, password: string, expiresInMins = 30) {
    return this.post('/auth/login', { data: { username, password, expiresInMins } });
  }

  me(accessToken?: string) {
    return this.get('/auth/me', { headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {} });
  }

  refresh(refreshToken: string) {
    return this.post('/auth/refresh', { data: { refreshToken, expiresInMins: 30 } });
  }

  listProducts(page: { limit?: number; skip?: number; select?: string } = {}) {
    return this.get('/products', { params: page });
  }

  searchProducts(q: string) {
    return this.get('/products/search', { params: { q } });
  }

  getProduct(id: number) {
    return this.get(`/products/${id}`);
  }
}

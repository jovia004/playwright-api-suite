import { BaseClient } from './BaseClient';
import type { Post } from '../schemas/jsonPlaceholder';

/** https://jsonplaceholder.typicode.com/guide/ (writes are faked, nothing persists) */
export class JsonPlaceholderClient extends BaseClient {
  listPosts(filter: { userId?: number } = {}) {
    return this.get('/posts', { params: filter });
  }

  getPost(id: number) {
    return this.get(`/posts/${id}`);
  }

  getPostComments(id: number) {
    return this.get(`/posts/${id}/comments`);
  }

  createPost(post: Omit<Post, 'id'>) {
    return this.post('/posts', { data: post });
  }

  patchPost(id: number, changes: Partial<Post>) {
    return this.patch(`/posts/${id}`, { data: changes });
  }

  deletePost(id: number) {
    return this.delete(`/posts/${id}`);
  }

  listUsers() {
    return this.get('/users');
  }

  getUserTodos(userId: number, filter: { completed?: boolean } = {}) {
    return this.get(`/users/${userId}/todos`, { params: filter });
  }
}

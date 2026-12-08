import { z } from 'zod';
import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { CommentSchema, PostSchema } from '@src/schemas/jsonPlaceholder';

test.describe('JSONPlaceholder: posts', () => {
  test('list returns 100 posts matching the schema', { tag: '@smoke' }, async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.listPosts();
    await expectStatus(res, 200);
    expect(res.headers()['content-type']).toContain('application/json');
    const posts = await parseBody(res, z.array(PostSchema));
    expect(posts).toHaveLength(100);
    expect(new Set(posts.map((p) => p.id)).size).toBe(100);
  });

  test('get a single post by id', async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.getPost(1);
    await expectStatus(res, 200);
    const post = await parseBody(res, PostSchema);
    expect(post).toMatchObject({ id: 1, userId: 1 });
  });

  test('filter by userId returns only that user\'s posts', async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.listPosts({ userId: 3 });
    await expectStatus(res, 200);
    const posts = await parseBody(res, z.array(PostSchema));
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every((p) => p.userId === 3)).toBe(true);
  });

  test('nested comments belong to the post', async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.getPostComments(2);
    await expectStatus(res, 200);
    const comments = await parseBody(res, z.array(CommentSchema));
    expect(comments.length).toBeGreaterThan(0);
    expect(comments.every((c) => c.postId === 2)).toBe(true);
  });

  test('unknown post returns 404 with an empty object', async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.getPost(99_999);
    await expectStatus(res, 404);
    expect(await res.json()).toEqual({});
  });

  test('create returns 201 and echoes the payload', async ({ jsonPlaceholder }) => {
    const payload = { userId: 1, title: 'Playwright API suite', body: 'created by a test' };
    const res = await jsonPlaceholder.createPost(payload);
    await expectStatus(res, 201);
    const created = await parseBody(res, PostSchema);
    expect(created).toMatchObject(payload);
    // Writes are faked: the server always assigns id 101 and persists nothing.
    expect(created.id).toBe(101);
  });

  test('patch merges the change into the post', async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.patchPost(1, { title: 'patched' });
    await expectStatus(res, 200);
    expect(await parseBody(res, PostSchema)).toMatchObject({ id: 1, title: 'patched', userId: 1 });
  });

  test('delete returns 200', async ({ jsonPlaceholder }) => {
    await expectStatus(await jsonPlaceholder.deletePost(1), 200);
  });
});

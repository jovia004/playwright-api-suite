import { z } from 'zod';
import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { TodoSchema, UserSchema } from '@src/schemas/jsonPlaceholder';

test.describe('JSONPlaceholder: users', () => {
  test('list users matches the schema', { tag: '@smoke' }, async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.listUsers();
    await expectStatus(res, 200);
    const users = await parseBody(res, z.array(UserSchema));
    expect(users).toHaveLength(10);
  });

  test('completed filter on a user\'s todos', async ({ jsonPlaceholder }) => {
    const res = await jsonPlaceholder.getUserTodos(1, { completed: true });
    await expectStatus(res, 200);
    const todos = await parseBody(res, z.array(TodoSchema));
    expect(todos.length).toBeGreaterThan(0);
    expect(todos.every((t) => t.userId === 1 && t.completed)).toBe(true);
  });
});

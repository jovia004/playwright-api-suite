import { test, expect } from '@src/fixtures';
import { expectStatus, parseBody } from '@src/clients/BaseClient';
import { GoRestUserSchema, ValidationErrorsSchema } from '@src/schemas/goRest';
import { buildGoRestUser } from '@src/data/factories';

// Every test here uses goRestAuthed or goRestUsers, which skip with a clear
// reason when GOREST_TOKEN is not set (see src/fixtures/index.ts).
test.describe('GoRest: authenticated writes (needs GOREST_TOKEN)', () => {
  test('create a user and read it back', { tag: '@smoke' }, async ({ goRestAuthed, goRestUsers }) => {
    const user = await goRestUsers.create();
    const res = await goRestAuthed.getUser(user.id);
    await expectStatus(res, 200);
    expect(await parseBody(res, GoRestUserSchema)).toEqual(user);
  });

  test('update a user\'s status', async ({ goRestAuthed, goRestUsers }) => {
    const user = await goRestUsers.create({ status: 'active' });
    const res = await goRestAuthed.updateUser(user.id, { status: 'inactive' });
    await expectStatus(res, 200);
    expect(await parseBody(res, GoRestUserSchema)).toEqual({ ...user, status: 'inactive' });
  });

  test('delete a user, then it is gone', async ({ goRestAuthed }) => {
    const created = await parseBody(await goRestAuthed.createUser(buildGoRestUser()), GoRestUserSchema);
    await expectStatus(await goRestAuthed.deleteUser(created.id), 204);
    await expectStatus(await goRestAuthed.getUser(created.id), 404);
  });

  test('missing required fields return 422 with field errors', async ({ goRestAuthed }) => {
    const res = await goRestAuthed.createUser({ name: 'No Email' });
    await expectStatus(res, 422);
    const fields = (await parseBody(res, ValidationErrorsSchema)).map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'gender', 'status']));
  });

  test('duplicate email is rejected', async ({ goRestAuthed, goRestUsers }) => {
    const user = await goRestUsers.create();
    const res = await goRestAuthed.createUser(buildGoRestUser({ email: user.email }));
    await expectStatus(res, 422);
    const errors = await parseBody(res, ValidationErrorsSchema);
    expect(errors).toContainEqual(expect.objectContaining({ field: 'email', message: 'has already been taken' }));
  });
});

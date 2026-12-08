# Playwright API Suite

API tests in Playwright + TypeScript against four free public APIs, built to run the same way on a laptop and in CI.

## What it covers

| Service | Client | What the tests prove | Auth |
|---|---|---|---|
| [Restful-Booker](https://restful-booker.herokuapp.com/apidoc/) | `RestfulBookerClient` | Token login, full booking CRUD, filter by name, 403 without a token, 404 after delete | Cookie token (public sandbox login, overridable) |
| [JSONPlaceholder](https://jsonplaceholder.typicode.com/) | `JsonPlaceholderClient` | Schemas, filtering, nested resources, faked writes, 404 shape | None |
| [DummyJSON](https://dummyjson.com/docs) | `DummyJsonClient` | JWT login, bearer `/auth/me`, refresh flow, 400/401 paths, pagination without overlap, search | JWT (public demo user) |
| [GoRest](https://gorest.co.in/) | `GoRestClient` | Public reads with pagination headers, 401 without a token; with `GOREST_TOKEN`: create, update, delete, 422 validation, duplicate email | Bearer token, **optional** |

**39 tests in 9 files, 9 tagged `@smoke`.** Every response body is checked against a [zod](https://zod.dev) schema, so contract drift fails with the exact field path.

### Design

```
src/
  clients/     one class per service, extends BaseClient; methods return raw APIResponse
  fixtures/    per-test request contexts + clients, worker-cached auth token,
               test-scoped data fixtures that clean up what they create
  schemas/     zod response contracts
  data/        factories with unique ids, so parallel workers never collide
  config/env   the only place that reads process.env
tests/<service>/*.spec.ts
```

- **Missing credentials skip, never fail.** `goRestAuthed` calls `testInfo.skip()` with the missing variable's name when `GOREST_TOKEN` is unset, so a fork or a fresh clone gets a green run with 5 clearly labelled skips.
- **Tests own their data.** `bookings.create()` and `goRestUsers.create()` delete what they made in teardown, pass or fail.
- **Isolated per test, auth cached per worker.** Each test gets its own request context (and cookie jar); only the Restful-Booker token is worker-scoped, so a CI run logs in twice instead of once per test.
- **Failures are readable.** `expectStatus()` puts the URL and the first 500 bytes of the body in the assertion message.

## Run it locally

Node 20+ (CI uses 22 from `.nvmrc`). No browsers needed.

```bash
npm ci
npm run typecheck
npm test                 # full suite
npm run test:smoke       # @smoke only
npm run test:ci          # CI settings: 2 workers, 1 retry, JUnit + HTML
npm run report           # open the HTML report
```

Optional: `cp .env.example .env` and set `GOREST_TOKEN` (free at gorest.co.in) to un-skip the GoRest write tests.

## CI

`.github/workflows/api-tests.yml` (GitHub Actions):

| Trigger | Runs |
|---|---|
| Pull request | typecheck, then `@smoke` |
| Push to `main`, daily 06:00 UTC, manual | typecheck, then the full suite (manual runs accept a `--grep`) |

- `CI=true` switches the config to 2 workers, 1 retry, `forbidOnly`, traces on first retry, and `list`, `github`, `junit`, `json` and `html` reporters.
- npm is cached by `actions/setup-node`; no `playwright install`, because API tests need no browser.
- Secrets (`GOREST_TOKEN`, `BOOKER_USERNAME`, `BOOKER_PASSWORD`) come from repository secrets via `env`. All are optional.
- `scripts/ci-summary.mjs` writes pass/fail/flaky/skip counts, the first error of each failed or flaky test, and skip reasons to the job summary. HTML report and JUnit XML are uploaded as artifacts even when tests fail.
- The workflow is checked with [actionlint](https://github.com/rhysd/actionlint).

Porting to GitLab CI, Azure Pipelines or Jenkins is three commands (`npm ci`, `npm run typecheck`, `npx playwright test`) plus publishing `reports/junit/results.xml` and `reports/html`, which every one of them supports natively.

## What broke during development, and why

1. **A "no token gives 401" test passed only on retry.** DummyJSON's `/auth/me` returned 200 with no `Authorization` header. The first version shared one `APIRequestContext` per worker, and an API request context keeps cookies like a browser. DummyJSON's login sets an `accessToken` cookie, so when a login test ran earlier on the same worker, the "anonymous" call was authenticated by the cookie. The retry ran on a fresh worker and passed, which is how it showed up as flaky rather than failed. Fix: request contexts are now test-scoped, so every test starts with an empty cookie jar; only the Restful-Booker token (returned in the body, never as a cookie) is still cached per worker.

2. **The CI summary hid that flake.** The first summary script parsed JUnit XML, which records a test that failed and then passed on retry as a plain pass: it reported 34 passed while Playwright reported 33 passed and 1 flaky. A retry policy that silently absorbs failures is how flakiness goes unnoticed, so the summary now reads Playwright's JSON reporter and lists flaky tests, with their first error, in their own table. JUnit stays as an artifact for tools that want it.

3. **The public APIs were unreachable from the build sandbox.** All four hosts were blocked by the development container's egress allowlist, so nothing could run where the code was written; the runs were done on a laptop. The same thing happens on locked-down CI runners, which is why the workflow uploads reports and writes a summary even when the test step fails, and why a failure message includes the URL and response body.

4. **Skipping from a worker fixture isn't possible.** The first plan was a worker-scoped "authenticated GoRest" fixture, but worker fixtures receive `WorkerInfo`, which has no `skip()`. The token check lives in the test-scoped `goRestAuthed` fixture, which every write test depends on, so the skip reason is defined in one place.

5. **Restful-Booker answers in surprising ways**, and the tests assert the real behaviour rather than the expected one: `/ping` returns 201, a successful DELETE returns 201, and bad credentials return **200** with `{"reason":"Bad credentials"}`. The token fixture therefore validates the body shape, not just the status, or a wrong password would surface later as confusing 403s.

## Results

Last local run in CI mode (`CI=true`, 2 workers, 1 retry), Node 24, no `GOREST_TOKEN`:

| Run | Passed | Failed | Flaky | Skipped |
|---|---:|---:|---:|---:|
| `@smoke` | 8 | 0 | 0 | 1 |
| Full suite, 3 runs in a row | 34 each | 0 | 0 | 5 each |

The skips are the 5 GoRest write tests, each reported as `Missing env: GOREST_TOKEN`. The cookie-leak fix was confirmed by running `tests/dummyjson/auth.spec.ts` on one worker with no retries: the no-token test failed every time before the fix and passes after it.


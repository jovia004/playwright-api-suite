import 'dotenv/config';

/** Read an env var, treating empty or whitespace-only values as "not set". */
function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/**
 * Single source of truth for configuration. Base URLs and the Restful-Booker
 * login have public defaults; GOREST_TOKEN has none on purpose, so the tests
 * that need it demonstrate the skip-with-reason path.
 */
export const env = {
  booker: {
    baseURL: read('BOOKER_BASE_URL') ?? 'https://restful-booker.herokuapp.com',
    // Public sandbox credentials published in the Restful-Booker docs.
    username: read('BOOKER_USERNAME') ?? 'admin',
    password: read('BOOKER_PASSWORD') ?? 'password123',
  },
  jsonPlaceholder: {
    baseURL: read('JSONPLACEHOLDER_BASE_URL') ?? 'https://jsonplaceholder.typicode.com',
  },
  dummyJson: {
    baseURL: read('DUMMYJSON_BASE_URL') ?? 'https://dummyjson.com',
    // Demo user published in the DummyJSON docs.
    username: read('DUMMYJSON_USERNAME') ?? 'emilys',
    password: read('DUMMYJSON_PASSWORD') ?? 'emilyspass',
  },
  goRest: {
    baseURL: read('GOREST_BASE_URL') ?? 'https://gorest.co.in',
    token: read('GOREST_TOKEN'),
  },
} as const;

/**
 * Returns a human-readable skip reason when any of the given env vars is missing,
 * or undefined when they are all present.
 */
export function missingEnvReason(...names: string[]): string | undefined {
  const missing = names.filter((name) => !read(name));
  if (missing.length === 0) return undefined;
  return `Missing env: ${missing.join(', ')}. Set it in .env locally or as a CI secret to run this test.`;
}

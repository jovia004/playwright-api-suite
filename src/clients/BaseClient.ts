import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { z } from 'zod';

type RequestOptions = NonNullable<Parameters<APIRequestContext['fetch']>[1]>;

/**
 * Thin base for every service client. Clients expose intent-named methods
 * (createBooking, getPost...) and return raw APIResponse objects, so specs keep
 * full control over status assertions. Parsing and schema checks live here.
 */
export abstract class BaseClient {
  constructor(protected readonly request: APIRequestContext) {}

  protected get(url: string, options?: RequestOptions) {
    return this.request.get(url, options);
  }
  protected post(url: string, options?: RequestOptions) {
    return this.request.post(url, options);
  }
  protected put(url: string, options?: RequestOptions) {
    return this.request.put(url, options);
  }
  protected patch(url: string, options?: RequestOptions) {
    return this.request.patch(url, options);
  }
  protected delete(url: string, options?: RequestOptions) {
    return this.request.delete(url, options);
  }
}

/** Assert a status and include the response body in the failure message. */
export async function expectStatus(response: APIResponse, status: number): Promise<void> {
  if (response.status() !== status) {
    const body = await response.text().catch(() => '<unreadable body>');
    expect(
      response.status(),
      `${response.url()} returned ${response.status()}, expected ${status}. Body: ${body.slice(0, 500)}`,
    ).toBe(status);
  }
}

/** Parse a JSON body against a zod schema; a mismatch fails with the exact paths. */
export async function parseBody<S extends z.ZodType>(response: APIResponse, schema: S): Promise<z.infer<S>> {
  const json: unknown = await response.json();
  const result = schema.safeParse(json);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`).join('; ');
    throw new Error(`Schema mismatch for ${response.url()}: ${issues}`);
  }
  return result.data;
}

import { defineConfig } from '@playwright/test';
import 'dotenv/config';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  // Public APIs are shared and occasionally slow; keep per-test time generous but bounded.
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [
        ['list'],
        ['github'],
        ['junit', { outputFile: 'reports/junit/results.xml' }],
        // JSON feeds the job summary: unlike JUnit it distinguishes flaky from passed.
        ['json', { outputFile: 'reports/json/results.json' }],
        ['html', { outputFolder: 'reports/html', open: 'never' }],
      ]
    : [['list'], ['html', { outputFolder: 'reports/html', open: 'never' }]],
  use: {
    extraHTTPHeaders: { Accept: 'application/json' },
    // Record request/response traces only when a test is retried, to keep CI artifacts small.
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
  },
  outputDir: 'test-results',
});

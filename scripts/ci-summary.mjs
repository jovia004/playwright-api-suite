#!/usr/bin/env node
// Writes a Markdown summary of a Playwright JSON report to $GITHUB_STEP_SUMMARY
// (or stdout locally). Reads the JSON reporter rather than JUnit because JUnit
// reports a test that failed and then passed on retry as a plain pass, which
// hides flakiness. Dependency-free so it runs even if `npm ci` failed.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const [file = 'reports/json/results.json', title = 'API test results'] = process.argv.slice(2);
const out = process.env.GITHUB_STEP_SUMMARY;
const write = (md) => (out ? appendFileSync(out, md + '\n') : process.stdout.write(md + '\n'));

if (!existsSync(file)) {
  write(`### :warning: ${title}\n\nNo report at \`${file}\`: the test step did not get far enough to write one.`);
  process.exit(0);
}

const report = JSON.parse(readFileSync(file, 'utf8'));
const { expected = 0, unexpected = 0, flaky = 0, skipped = 0, duration = 0 } = report.stats ?? {};
const oneLine = (s = '') => s.replace(/\u001b\[[0-9;]*m/g, '').split('\n').find((l) => l.trim())?.trim().slice(0, 200) ?? '';

const rows = { failed: [], flaky: [], skipped: [] };
function walk(suite, trail) {
  const path = suite.title ? [...trail, suite.title] : trail;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      const name = [...path.slice(1), spec.title].join(' › ');
      const where = `${spec.file}:${spec.line}`;
      const firstError = t.results?.find((r) => r.error)?.error?.message;
      if (t.status === 'unexpected') rows.failed.push(`| \`${where}\` | ${name} | ${oneLine(firstError)} |`);
      else if (t.status === 'flaky') rows.flaky.push(`| \`${where}\` | ${name} | ${oneLine(firstError)} |`);
      else if (t.status === 'skipped') {
        const reason = t.annotations?.find((a) => a.type === 'skip')?.description;
        rows.skipped.push(`- ${name}${reason ? ` — ${reason}` : ''}`);
      }
    }
  }
  for (const child of suite.suites ?? []) walk(child, path);
}
for (const suite of report.suites ?? []) walk(suite, []);

const icon = unexpected > 0 ? ':x:' : flaky > 0 ? ':warning:' : ':white_check_mark:';
const total = expected + unexpected + flaky + skipped;
let md = `### ${icon} ${title}\n\n| Total | Passed | Failed | Flaky | Skipped | Duration |\n|---:|---:|---:|---:|---:|---:|\n`;
md += `| ${total} | ${expected} | ${unexpected} | ${flaky} | ${skipped} | ${(duration / 1000).toFixed(1)}s |\n`;
const table = (h, r) => `\n#### ${h}\n\n| Location | Test | First error |\n|---|---|---|\n${r.join('\n')}\n`;
if (rows.failed.length) md += table('Failed', rows.failed);
if (rows.flaky.length) md += table('Flaky (passed on retry)', rows.flaky);
if (rows.skipped.length) md += `\n<details><summary>Skipped (${rows.skipped.length})</summary>\n\n${rows.skipped.join('\n')}\n\n</details>\n`;
md += `\nFull details: the \`html-report\` and \`junit-results\` artifacts of this run.\n`;
write(md);

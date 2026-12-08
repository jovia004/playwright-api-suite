#!/usr/bin/env node
// Turns Playwright's JUnit XML into a Markdown table for $GITHUB_STEP_SUMMARY.
// Dependency-free on purpose: it runs after `if: always()` even when npm ci failed.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const [file = 'reports/junit/results.xml', title = 'API test results'] = process.argv.slice(2);
const out = process.env.GITHUB_STEP_SUMMARY;
const write = (md) => (out ? appendFileSync(out, md + '\n') : process.stdout.write(md + '\n'));

if (!existsSync(file)) {
  write(`### ${title}\n\n:warning: No JUnit report at \`${file}\`: the test step did not get far enough to write one.`);
  process.exit(0);
}

const xml = readFileSync(file, 'utf8');
const attr = (tag, name) => Number(new RegExp(`<${tag}\\b[^>]*\\b${name}="([\\d.]+)"`).exec(xml)?.[1] ?? 0);
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const tests = attr('testsuites', 'tests');
const failures = attr('testsuites', 'failures') + attr('testsuites', 'errors');
const skipped = attr('testsuites', 'skipped');
const seconds = attr('testsuites', 'time');
const passed = tests - failures - skipped;

const failed = [];
const skips = [];
for (const m of xml.matchAll(/<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g)) {
  const name = decode(/\bname="([^"]*)"/.exec(m[1])?.[1] ?? '?');
  const suite = decode(/\bclassname="([^"]*)"/.exec(m[1])?.[1] ?? '');
  const inner = m[3] ?? '';
  const fail = /<(failure|error)\b[^>]*?(?:message="([^"]*)")?/.exec(inner);
  if (fail) failed.push(`| ${suite} | ${name} | ${decode(fail[2] ?? '').split('\n')[0].slice(0, 160)} |`);
  else if (/<skipped\b/.test(inner)) {
    const reason = /<property name="skip" value="([^"]*)"/.exec(inner)?.[1];
    skips.push(`- ${name}${reason ? ` — ${decode(reason)}` : ''}`);
  }
}

const icon = failures > 0 ? ':x:' : ':white_check_mark:';
let md = `### ${icon} ${title}\n\n| Total | Passed | Failed | Skipped | Duration |\n|---:|---:|---:|---:|---:|\n`;
md += `| ${tests} | ${passed} | ${failures} | ${skipped} | ${seconds.toFixed(1)}s |\n`;
if (failed.length) md += `\n#### Failures\n\n| File | Test | Message |\n|---|---|---|\n${failed.join('\n')}\n`;
if (skips.length) md += `\n<details><summary>Skipped (${skips.length})</summary>\n\n${skips.join('\n')}\n\n</details>\n`;
md += `\nFull HTML report: download the \`html-report\` artifact from this run.\n`;
write(md);

#!/usr/bin/env node
// End-to-end check: generation speed, local-only execution, and custom website match.
// Usage: node tools/verify-e2e.mjs
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { performance } from 'node:perf_hooks';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import dns from 'node:dns';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const g = require(join(root, 'generator.js'));

const BANNED = /quantum-safe|quantum-proof|air-gapped|legally binding|\bguarantee\b|\bviolation\b|\bcertified\b/i;
const ALLOWED_EMAILS = new Set(['info@deadlinesf.net', 'nicholles@deadlinesf.net']);
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const NET_APIS = ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'EventSource', 'importScripts'];
const SKIP_SCAN = new Set(['.git', 'node_modules']);

const calls = [];
function trap(name) {
  return function (...args) {
    calls.push({ name, target: String(args[0]).slice(0, 160) });
    throw new Error('NETWORK CALL BLOCKED: ' + name);
  };
}
globalThis.fetch = trap('fetch');
http.request = trap('http.request');
http.get = trap('http.get');
https.request = trap('https.request');
https.get = trap('https.get');
net.connect = trap('net.connect');
net.createConnection = trap('net.createConnection');
dns.lookup = trap('dns.lookup');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_SCAN.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function answersFor(lines) {
  return Object.fromEntries(g.FIELDS.map((f, i) => [f.id, lines[i]]));
}

const customers = [
  {
    answers: answersFor([
      'Licensed crawl of northwind-analytics.example help-center articles plus first-party Harbor Chat support tickets.',
      'The tickets teach Harbor Chat to answer billing and shipping questions for Northwind Analytics customers.',
      'About 1.2 million tickets and 48,000 help-center articles.',
      'Labeled intent tags (billing, shipping, returns) and unlabeled article text.',
      'Help-center articles are copyrighted by Northwind Analytics; ticket text is first-party.',
      'Help-center CMS export was licensed internally; tickets were not purchased.',
      'Yes. Support tickets can include customer names and order emails.',
      'No.',
      'PII was redacted and tickets were deduplicated so Harbor Chat trains on cleaned support language.',
      'January 2024 through October 2026; collection is ongoing.',
      'Tickets first used 2024-03-12; articles first used 2024-04-01.',
      'No. Harbor Chat does not use synthetic data generation.'
    ]),
    meta: {
      developer: 'Northwind Analytics',
      website: 'https://northwind-analytics.example',
      system: 'Harbor Chat',
      version: '3.4.1',
      released: '2026-11-02',
      date: '2026-12-25',
      contact: 'privacy@northwind-analytics.example',
      mode: 'standalone',
      brand: {
        primary: '#0b3d91',
        text: '#102033',
        background: '#f4f7fb',
        accent: '#1f6feb',
        headingFont: 'Georgia, serif',
        bodyFont: 'Inter, system-ui, sans-serif'
      }
    }
  },
  {
    answers: answersFor([
      'Public-domain Project Gutenberg books and a purchased news archive from lumenforge.example editorial partners.',
      'The books and news archive teach Quill Draft 7B to continue long-form articles in Lumen Forge Labs house style.',
      '62,000 books and 8-10 million news paragraphs.',
      'Unlabeled prose: novels, essays, and news paragraphs with publication dates.',
      'Gutenberg texts are public domain; the news archive is copyrighted and licensed.',
      'News archive was purchased; Gutenberg texts were neither purchased nor licensed.',
      'No.',
      'No.',
      'Boilerplate headers were stripped and near-duplicate articles were removed to keep Quill Draft 7B on clean prose.',
      'Gutenberg snapshot 2023-06; news archive 2018-01 through 2026-11.',
      'Gutenberg first used 2025-02-18; news archive first used 2025-09-04.',
      'Yes. Synthetic paraphrases were generated to balance rare editorial styles.'
    ]),
    meta: {
      developer: 'Lumen Forge Labs',
      website: 'https://lumenforge.example',
      system: 'Quill Draft 7B',
      version: '2026.12-rc2',
      released: '2026-12-10',
      date: '2026-12-25',
      contact: 'trust@lumenforge.example',
      mode: 'standalone',
      brand: {
        primary: '#7a1f3d',
        text: '#2b1218',
        background: '#fff8f2',
        accent: '#c45c26',
        headingFont: 'Palatino, serif',
        bodyFont: 'Source Serif 4, Georgia, serif'
      }
    }
  }
];

const problems = [];
function fail(msg) { problems.push(msg); }

const files = walk(root);
for (const file of files) {
  const rel = relative(root, file);
  if (!/\.(js|mjs|html|md|py|toml|txt)$/i.test(rel)) continue;
  const text = readFileSync(file, 'utf8');
  if (!rel.startsWith('tests/') && rel !== 'tools/verify-e2e.mjs' && BANNED.test(text)) {
    fail('banned terminology in ' + rel + ': ' + text.match(BANNED)[0]);
  }
  if (rel.startsWith('tests/')) continue;
  const emails = text.match(EMAIL_RE) || [];
  for (const email of emails) {
    const lower = email.toLowerCase();
    if (ALLOWED_EMAILS.has(lower)) continue;
    if (/@example\.com$/i.test(lower) || /\.example$/i.test(lower)) continue;
    fail('unexpected email in ' + rel + ': ' + email);
  }
}

const genSrc = readFileSync(join(root, 'generator.js'), 'utf8');
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
const siteIndex = readFileSync(join(root, 'site/index.html'), 'utf8');
for (const api of NET_APIS) {
  if (genSrc.includes(api)) fail('generator.js contains ' + api);
  if (indexHtml.includes(api)) fail('index.html contains ' + api);
}
if (/fonts\.googleapis|fonts\.gstatic/.test(siteIndex)) fail('site/index.html still loads Google Fonts');
if (!/id="site"/.test(indexHtml)) fail('index.html is missing the Website field');
if (!/connect-src 'none'/.test(readFileSync(join(root, 'netlify.toml'), 'utf8'))) fail('CSP missing connect-src none');

g.render(customers[0].answers, customers[0].meta);
const N = 200;
const t0 = performance.now();
const outputs = [];
for (let i = 0; i < N; i++) {
  outputs[0] = g.render(customers[0].answers, customers[0].meta);
  outputs[1] = g.render(customers[1].answers, customers[1].meta);
}
const elapsed = performance.now() - t0;
const per = elapsed / (N * 2);
if (per > 5) fail('generation too slow: ' + per.toFixed(3) + ' ms per render');

const [a, b] = outputs;
const needlesA = [
  'Northwind Analytics', 'https://northwind-analytics.example', 'Harbor Chat', '3.4.1',
  'privacy@northwind-analytics.example', '#0b3d91', '1.2 million tickets'
];
const needlesB = [
  'Lumen Forge Labs', 'https://lumenforge.example', 'Quill Draft 7B', '2026.12-rc2',
  'trust@lumenforge.example', '#7a1f3d', '62,000 books'
];
for (const n of needlesA) if (!a.html.includes(n)) fail('customer A output missing ' + n);
for (const n of needlesB) if (!b.html.includes(n)) fail('customer B output missing ' + n);
for (const n of needlesB) if (a.html.includes(n)) fail('customer A output leaked ' + n);
for (const n of needlesA) if (b.html.includes(n)) fail('customer B output leaked ' + n);
if (a.html === b.html) fail('customer outputs are identical');
const sample = readFileSync(join(root, 'ab2013-disclosure.html'), 'utf8');
if (a.html === sample || b.html === sample) fail('generator fell back to the sample template');
if (!g.checkHtml(a.html).ok) fail('customer A disclosure failed completeness check');
if (!g.checkHtml(b.html).ok) fail('customer B disclosure failed completeness check');
if (calls.length) fail('network calls during generation: ' + JSON.stringify(calls));

const report = {
  ok: problems.length === 0,
  renders: N * 2,
  total_ms: Number(elapsed.toFixed(3)),
  per_render_ms: Number(per.toFixed(4)),
  network_calls: calls,
  customer_a_bytes: a.html.length,
  customer_b_bytes: b.html.length,
  outputs_differ: a.html !== b.html,
  problems
};
console.log(JSON.stringify(report, null, 2));
process.exit(problems.length ? 1 : 0);

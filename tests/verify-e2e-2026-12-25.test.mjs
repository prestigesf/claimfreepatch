import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { performance } from 'node:perf_hooks';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import https from 'node:https';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const g = require('../generator.js');
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const BANNED = /quantum-safe|quantum-proof|air-gapped|legally binding|\bguarantee\b|\bviolation\b|\bcertified\b/i;
const ALLOWED_EMAILS = new Set(['info@deadlinesf.net', 'nicholles@deadlinesf.net']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function answersFor(lines) {
  return Object.fromEntries(g.FIELDS.map((f, i) => [f.id, lines[i]]));
}

const CUSTOMER_A = {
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
};

const CUSTOMER_B = {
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
};

test('generation stays local: no network APIs, CSP blocks connect, site page has no Google Fonts', () => {
  const gen = read('generator.js');
  const html = read('index.html');
  for (const api of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'EventSource', 'importScripts']) {
    assert.equal(gen.includes(api), false, api);
    assert.equal(html.includes(api), false, 'index ' + api);
  }
  assert.match(read('netlify.toml'), /connect-src 'none'/);
  assert.match(html, /id="site"/);
  assert.doesNotMatch(read('site/index.html'), /fonts\.googleapis|fonts\.gstatic/);
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/);

  const calls = [];
  const origFetch = globalThis.fetch;
  const origHttp = http.request;
  const origHttps = https.request;
  globalThis.fetch = (...args) => { calls.push(['fetch', String(args[0])]); throw new Error('fetch'); };
  http.request = (...args) => { calls.push(['http', String(args[0])]); throw new Error('http'); };
  https.request = (...args) => { calls.push(['https', String(args[0])]); throw new Error('https'); };
  try {
    g.render(CUSTOMER_A.answers, CUSTOMER_A.meta);
    g.render(CUSTOMER_B.answers, CUSTOMER_B.meta);
    g.toManifest(CUSTOMER_A.answers, CUSTOMER_A.meta);
    g.parseBrandCss('--primary: #0b3d91; --bg: #f4f7fb;');
  } finally {
    globalThis.fetch = origFetch;
    http.request = origHttp;
    https.request = origHttps;
  }
  assert.deepEqual(calls, []);
});

test('generation is fast: 200 paired renders stay well under a tenth of a second', () => {
  g.render(CUSTOMER_A.answers, CUSTOMER_A.meta);
  const t0 = performance.now();
  for (let i = 0; i < 200; i++) {
    g.render(CUSTOMER_A.answers, CUSTOMER_A.meta);
    g.render(CUSTOMER_B.answers, CUSTOMER_B.meta);
  }
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 100, '400 renders took ' + elapsed.toFixed(2) + ' ms');
});

test('two customer websites produce distinct disclosures that keep each site, company, system, and contact', () => {
  const a = g.render(CUSTOMER_A.answers, CUSTOMER_A.meta);
  const b = g.render(CUSTOMER_B.answers, CUSTOMER_B.meta);
  const sample = read('ab2013-disclosure.html');
  assert.notEqual(a.html, b.html);
  assert.notEqual(a.html, sample);
  assert.notEqual(b.html, sample);
  assert.equal(g.checkHtml(a.html).ok, true);
  assert.equal(g.checkHtml(b.html).ok, true);

  for (const needle of [
    'Northwind Analytics',
    'https://northwind-analytics.example',
    'Harbor Chat',
    '3.4.1',
    'privacy@northwind-analytics.example',
    '#0b3d91',
    '1.2 million tickets',
    'Harbor Chat does not use synthetic'
  ]) assert.ok(a.html.includes(needle), 'A missing ' + needle);

  for (const needle of [
    'Lumen Forge Labs',
    'https://lumenforge.example',
    'Quill Draft 7B',
    '2026.12-rc2',
    'trust@lumenforge.example',
    '#7a1f3d',
    '62,000 books',
    'Synthetic paraphrases'
  ]) assert.ok(b.html.includes(needle), 'B missing ' + needle);

  for (const leak of ['Lumen Forge Labs', 'https://lumenforge.example', 'Quill Draft 7B', 'trust@lumenforge.example', '#7a1f3d']) {
    assert.equal(a.html.includes(leak), false, 'A leaked ' + leak);
  }
  for (const leak of ['Northwind Analytics', 'https://northwind-analytics.example', 'Harbor Chat', 'privacy@northwind-analytics.example', '#0b3d91']) {
    assert.equal(b.html.includes(leak), false, 'B leaked ' + leak);
  }

  const manA = g.toManifest(CUSTOMER_A.answers, CUSTOMER_A.meta);
  const manB = g.toManifest(CUSTOMER_B.answers, CUSTOMER_B.meta);
  assert.equal(manA.website, CUSTOMER_A.meta.website);
  assert.equal(manB.website, CUSTOMER_B.meta.website);
  assert.equal(manA.contact, CUSTOMER_A.meta.contact);
  assert.equal(manB.contact, CUSTOMER_B.meta.contact);
  assert.notEqual(JSON.stringify(manA), JSON.stringify(manB));
});

test('repo copy avoids banned terminology and legacy contact emails', () => {
  const files = walk(new URL('.', root).pathname);
  for (const file of files) {
    const rel = relative(new URL('.', root).pathname, file);
    if (!/\.(js|mjs|html|md|py|toml|txt)$/i.test(rel)) continue;
    const text = readFileSync(file, 'utf8');
    if (!rel.startsWith('tests/') && rel !== 'tools/verify-e2e.mjs') assert.doesNotMatch(text, BANNED, rel);
    if (rel.startsWith('tests/')) continue;
    const emails = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
    for (const email of emails) {
      const lower = email.toLowerCase();
      if (ALLOWED_EMAILS.has(lower)) continue;
      if (lower.endsWith('@example.com') || lower.endsWith('.example')) continue;
      assert.fail(rel + ' has unexpected email ' + email);
    }
  }
});

test('verify-e2e script reports speed, local-only generation, and custom match', () => {
  const run = spawnSync(process.execPath, [new URL('../tools/verify-e2e.mjs', import.meta.url).pathname], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const report = JSON.parse(run.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.network_calls.length, 0);
  assert.equal(report.outputs_differ, true);
  assert.ok(report.per_render_ms < 5);
});

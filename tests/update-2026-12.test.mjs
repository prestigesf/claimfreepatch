import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const g = require('../generator.js');
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const ALL = Object.fromEntries(g.FIELDS.map((f, i) => [f.id, `Answer ${i + 1} for ${f.sub}`]));
const META = { developer: 'Acme', system: 'Acme Gen', version: '2.1', released: '2026-12-01', date: '2026-12-04', contact: 'legal@example.com' };
const cli = (file) => spawnSync(process.execPath, [new URL('tools/check-disclosure.mjs', root).pathname, file], { encoding: 'utf8' });
const tmp = () => mkdtempSync(join(tmpdir(), 'ab2013-'));

test('statute metadata names the AB 1170 amendment and the section URLs', () => {
  assert.match(g.STATUTE.amendment, /AB 1170/);
  assert.match(g.STATUTE.amendment, /2026-01-01/);
  assert.match(g.STATUTE.url, /sectionNum=3111\.$/);
  assert.match(g.STATUTE.definitionsUrl, /sectionNum=3110\.$/);
  assert.equal(g.EXEMPTIONS.length, 3);
});

test('every item has a hint, and hints do not trip placeholder detection', () => {
  for (const f of g.FIELDS) { assert.ok(f.hint.length > 10, f.id); assert.equal(g.isPlaceholder(f.hint), false, f.id); }
  assert.match(g.FIELDS[2].hint, /estimate/i);
  assert.match(g.FIELDS[11].hint, /synthetic/i);
});

test('complete disclosure says posted under sec. 3111, carries version and dates, has no draft banner', () => {
  const out = g.render(ALL, META);
  assert.equal(out.complete, true);
  assert.match(out.fragment, /Posted under Cal\. Civ\. Code sec\. 3111\(a\)\(1\)-\(12\)\./);
  assert.match(out.fragment, /Acme Gen 2\.1/);
  assert.match(out.fragment, /Made available to Californians 2026-12-01\./);
  assert.match(out.fragment, /Posted 2026-12-04\./);
  assert.doesNotMatch(out.fragment, /ab2013-disclosure__draft/);
});

test('incomplete disclosure is marked as a draft and never claims to be posted under sec. 3111', () => {
  const out = g.render({ ...ALL, 'ctl-collection-period': '', 'ctl-synthetic-data': '' }, META);
  assert.equal(out.complete, false);
  assert.match(out.fragment, /ab2013-disclosure__draft/);
  assert.match(out.fragment, /Unanswered: \(a\)\(10\) \(a\)\(12\)\./);
  assert.match(out.fragment, /Not yet posted under Cal\. Civ\. Code sec\. 3111\./);
  assert.doesNotMatch(out.fragment, /Posted under Cal\. Civ\. Code/);
  assert.ok(!out.html.includes('data-control="ctl-collection-period"'));
});

test('version and dates are escaped', () => {
  const out = g.render(ALL, { ...META, version: '<img src=x onerror=1>', released: '<b>', date: '"><script>' });
  assert.doesNotMatch(out.fragment, /<img src=x|<b>|<script>/);
});

test('completeness lists omitted ids and placeholder ids', () => {
  const c = g.completeness({ ...ALL, 'ctl-dataset-licensing': ' ', 'ctl-collection-period': 'TBD' });
  assert.deepEqual(c.omitted, ['ctl-dataset-licensing']);
  assert.deepEqual(c.placeholders, ['ctl-collection-period']);
  assert.equal(c.complete, false);
});

test('manifest has all twelve items in statutory order and round-trips through the checker', () => {
  const m = g.toManifest(ALL, META);
  assert.equal(m.schema, g.MANIFEST_SCHEMA);
  assert.equal(m.items.length, 12);
  assert.deepEqual(m.items.map((i) => i.ref), Array.from({ length: 12 }, (_, i) => `sec. 3111(a)(${i + 1})`));
  assert.equal(m.complete, true);
  assert.deepEqual(m.omitted, []);
  assert.deepEqual(g.checkManifest(JSON.parse(JSON.stringify(m))), { ok: true, problems: [], missing: [] });
});

test('manifest checker finds missing items, placeholders, empty names, and wrong schema', () => {
  const m = g.toManifest({ ...ALL, 'ctl-first-use-dates': '', 'ctl-synthetic-data': 'TODO' }, { developer: '', system: 'S' });
  assert.deepEqual(m.omitted, ['(a)(11)']);
  const r = g.checkManifest(m);
  assert.equal(r.ok, false);
  assert.deepEqual(r.missing, ['(a)(11)']);
  assert.ok(r.problems.some((p) => /\(a\)\(12\) contains placeholder/.test(p)));
  assert.ok(r.problems.some((p) => /developer name is empty/.test(p)));
  assert.equal(g.checkManifest({ schema: 'other', items: [] }).ok, false);
  assert.equal(g.checkManifest(null).ok, false);
});

test('html checker passes a complete page and fails drafts, gaps, duplicates, and the sample', () => {
  assert.equal(g.checkHtml(g.render(ALL, META).html).ok, true);
  const draft = g.checkHtml(g.render({ ...ALL, 'ctl-collection-period': '' }, META).html);
  assert.equal(draft.ok, false);
  assert.deepEqual(draft.missing, ['(a)(10)']);
  const dup = g.render(ALL, META).html.replace('</article>', '<section data-control="ctl-synthetic-data"></section></article>');
  assert.ok(g.checkHtml(dup).problems.some((p) => /\(a\)\(12\) appears 2 times/.test(p)));
  assert.equal(g.checkHtml(read('ab2013-disclosure.html')).ok, false);
  assert.equal(g.checkHtml('').ok, false);
});

test('cli: exit 0 for a complete json and html, 1 for gaps, 2 for bad input', () => {
  const d = tmp();
  const okJson = join(d, 'ok.json'); writeFileSync(okJson, JSON.stringify(g.toManifest(ALL, META)));
  const okHtml = join(d, 'ok.html'); writeFileSync(okHtml, g.render(ALL, { ...META, mode: 'standalone' }).html);
  const badJson = join(d, 'bad.json'); writeFileSync(badJson, JSON.stringify(g.toManifest({ ...ALL, 'ctl-collection-period': '' }, META)));
  const notJson = join(d, 'nope.json'); writeFileSync(notJson, '{oops');
  assert.equal(cli(okJson).status, 0);
  assert.equal(cli(okHtml).status, 0);
  const bad = cli(badJson);
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /unanswered: \(a\)\(10\)/);
  assert.equal(cli(notJson).status, 2);
  assert.equal(cli(join(d, 'missing.json')).status, 2);
  assert.equal(spawnSync(process.execPath, [new URL('tools/check-disclosure.mjs', root).pathname], { encoding: 'utf8' }).status, 2);
});

test('page: version, release date, JSON button, exemption note, direct sec. 3111 link; still no network or inline script', () => {
  const html = read('index.html');
  assert.match(html, /id="ver"/);
  assert.match(html, /id="rel"[^>]*type="date"|type="date"[^>]*id="rel"/);
  assert.match(html, /id="json"/);
  assert.match(html, /sectionNum=3111\./);
  assert.match(html, /AB 1170/);
  assert.match(html, /§ 3111\(b\)/);
  assert.match(html, /substantial modification/);
  assert.doesNotMatch(html, /guarantee|violation|patent pending|statutory audit/i);
  assert.ok(!/<script>[^<]/.test(html));
  assert.ok(!/ on[a-z]+="/.test(html));
  assert.doesNotMatch(read('generator.js'), /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket)\b/);
});

test('sample page is not presented as posted under sec. 3111', () => {
  const s = read('ab2013-disclosure.html');
  assert.match(s, /Sample only\. Not posted under Cal\. Civ\. Code sec\. 3111\./);
  assert.doesNotMatch(s, />Posted under/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { closeSync, ftruncateSync, mkdtempSync, openSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const g = require('../generator.js');
const root = new URL('../', import.meta.url);
const ALL = Object.fromEntries(g.FIELDS.map((f, i) => [f.id, `Answer ${i + 1} for ${f.sub}`]));
const META = { developer: 'Acme', system: 'Acme Gen', version: '2.1', released: '2026-12-01', date: '2026-12-04', contact: 'legal@example.com' };
const cli = (file) => spawnSync(process.execPath, [new URL('../tools/check-disclosure.mjs', import.meta.url).pathname, file], { encoding: 'utf8' });
const sections = (answer) => g.FIELDS.map((f) => `<section data-control="${f.id}"><h2>${f.label}</h2><p>${answer(f)}</p></section>`).join('');

test('html checker ignores markers hidden in comments, scripts, or empty sections', () => {
  assert.equal(g.checkHtml(g.render(ALL, META).html).ok, true);

  const commented = '<!-- ' + sections(() => 'Hidden answer that should not count') + ' -->';
  const hidden = g.checkHtml(commented);
  assert.equal(hidden.ok, false);
  assert.equal(hidden.missing.length, 12);

  const scripted = '<script>' + g.FIELDS.map((f) => `data-control="${f.id}"`).join(' ') + '</script>';
  assert.equal(g.checkHtml(scripted).ok, false);
  assert.equal(g.checkHtml(scripted).missing.length, 12);

  const empty = g.checkHtml(sections(() => '   '));
  assert.equal(empty.ok, false);
  assert.equal(empty.missing.length, 12);

  const encoded = g.checkHtml(sections(() => '&#84;BD'));
  assert.equal(encoded.ok, false);
  assert.ok(encoded.problems.some((p) => /placeholder/i.test(p)));
});

test('manifest checker rejects duplicates, non-text values, and prototype keys', () => {
  const dup = g.toManifest(ALL, META);
  dup.items.push({ id: 'ctl-synthetic-data', answer: 'TODO' });
  const dupResult = g.checkManifest(dup);
  assert.equal(dupResult.ok, false);
  assert.ok(dupResult.problems.some((p) => /\(a\)\(12\) is duplicated/.test(p)));
  assert.ok(dupResult.problems.some((p) => /\(a\)\(12\) contains placeholder/.test(p)));

  const fake = g.toManifest(ALL, META);
  fake.developer = {};
  fake.system = [];
  fake.items[0].answer = { not: 'text' };
  const fakeResult = g.checkManifest(fake);
  assert.equal(fakeResult.ok, false);
  assert.ok(fakeResult.problems.some((p) => /developer name is empty/.test(p)));
  assert.ok(fakeResult.problems.some((p) => /system name is empty/.test(p)));
  assert.ok(fakeResult.missing.includes('(a)(1)'));

  const proto = { schema: g.MANIFEST_SCHEMA, developer: 'A', system: 'S', items: [{ id: '__proto__', answer: 'x', polluted: true }] };
  const protoResult = g.checkManifest(proto);
  assert.equal(protoResult.ok, false);
  assert.equal(protoResult.missing.length, 12);
  assert.equal(Object.prototype.polluted, undefined);

  const kept = g.toManifest(ALL, META);
  kept.items.push({ id: '__proto__', answer: 'x' });
  assert.equal(g.checkManifest(kept).ok, true);
  assert.equal(Object.prototype.polluted, undefined);
});

test('render and validate tolerate a missing answers object', () => {
  assert.deepEqual(g.validate(null), []);
  assert.deepEqual(g.validate(undefined), []);
  const out = g.render(null, null);
  assert.equal(out.complete, false);
  assert.equal(out.present.length, 0);
  assert.match(out.fragment, /ab2013-disclosure__draft/);
});

test('cli rejects a directory and an oversized file, and accepts a JSON BOM', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ab2013-cli-'));
  const asDir = cli(dir);
  assert.equal(asDir.status, 2);
  assert.match(asDir.stderr, /not a file/);

  const huge = join(dir, 'huge.json');
  const fd = openSync(huge, 'w');
  ftruncateSync(fd, 8 * 1024 * 1024 + 1);
  closeSync(fd);
  const tooBig = cli(huge);
  assert.equal(tooBig.status, 2);
  assert.match(tooBig.stderr, /file too large/);

  const bom = join(dir, 'bom.json');
  writeFileSync(bom, '\uFEFF' + JSON.stringify(g.toManifest(ALL, META)));
  assert.equal(cli(bom).status, 0);
});

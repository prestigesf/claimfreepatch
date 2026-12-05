import test from 'node:test';
import assert from 'node:assert/strict';
import { closeSync, ftruncateSync, mkdtempSync, openSync, readFileSync, writeFileSync } from 'node:fs';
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

test('folder scan reads notebooks, keyword arguments, quoted csv rows, and skips dependency dirs', () => {
  const py = 'ds = load_dataset(path="example-org/sample-corpus")\nload_dataset(r"example-org/other")\n';
  const named = g.scanText('train.py', py);
  assert.deepEqual(named.filter((h) => h.kind === 'hf-dataset').map((h) => h.value), ['example-org/sample-corpus', 'example-org/other']);
  const model = g.scanText('m.py', 'm = AutoModel.from_pretrained(\n  pretrained_model_name_or_path="example-org/base-model"\n)\n');
  assert.equal(model[0].kind, 'base-model');
  assert.equal(model[0].value, 'example-org/base-model');
  assert.equal(model[0].line, 1);

  const nb = JSON.stringify({
    cells: [
      { cell_type: 'markdown', source: ['load_dataset("ignore-me/markdown")\n'] },
      { cell_type: 'code', source: ['ds = load_dataset("example-org/sample-corpus")\n', 'm = AutoModel.from_pretrained("example-org/base-model")\n'] }
    ]
  });
  const cells = g.scanText('train.ipynb', nb);
  assert.deepEqual(cells.map((h) => h.kind).sort(), ['base-model', 'hf-dataset']);
  assert.equal(cells.find((h) => h.kind === 'hf-dataset').cell, 2);
  assert.equal(cells.find((h) => h.kind === 'hf-dataset').line, 1);
  assert.equal(cells.find((h) => h.kind === 'hf-dataset').value, 'example-org/sample-corpus');
  assert.deepEqual(g.scanText('train.ipynb', '{not json'), []);

  const csv = g.scanText('data/train.csv', 'h1,h2\n"hello\nworld",1\n2,3\n');
  assert.equal(csv[0].value, '2 records');
  assert.deepEqual(g.scanText('only-header.csv', 'h1,h2\n'), []);
  assert.equal(g.scanText('data/train.jsonl', '{"a":1}\n{"a":2}\n\n{"a":3}\n')[0].value, '3 records');

  const sample = 'ds = load_dataset("example-org/sample-corpus")\n';
  assert.deepEqual(g.scanText('pkg/site-packages/train.py', sample), []);
  assert.deepEqual(g.scanText('app/.next/train.py', sample), []);
  assert.deepEqual(g.scanText('node_modules\\pkg\\train.py', sample), []);
  assert.ok(g.scanText('src/train.py', sample).length > 0);
});

test('folder scan limits concurrency, counts unreadable files, and ignores a cancelled run', async () => {
  const files = [];
  for (let i = 0; i < 8; i++) files.push({ name: 't' + i + '.py', size: 40 });
  files.push({ name: 'bad.py', size: 10 });
  files.push({ name: 'notes.md', size: 10 });
  let active = 0;
  let max = 0;
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const donePromise = new Promise((resolve) => {
    g.scanFileList(files, (file) => {
      if (file.name === 'bad.py') return Promise.reject(new Error('unreadable'));
      active += 1;
      if (active > max) max = active;
      return gate.then(() => { active -= 1; return 'load_dataset("example-org/sample-corpus")\n'; });
    }, resolve, null, 100);
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(max, 4);
  release();
  const done = await donePromise;
  assert.equal(done.found.length, 8);
  assert.equal(done.failed, 1);
  assert.equal(done.skipped, 1);
  assert.equal(done.capped, false);

  const cappedFiles = [];
  for (let i = 0; i < 5; i++) cappedFiles.push({ name: 'c' + i + '.py', size: 10 });
  const capped = await new Promise((resolve) => {
    g.scanFileList(cappedFiles, () => Promise.resolve('x = 1\n'), resolve, null, 2);
  });
  assert.equal(capped.capped, true);
  assert.equal(capped.scanned, 2);
  assert.match(g.scanSummary(capped), /2 of 5 files · 0 signals · on this device · stopped at 2/);

  let published = 0;
  let open;
  const hold = new Promise((resolve) => { open = resolve; });
  g.scanFileList([{ name: 'a.py', size: 5 }], () => hold.then(() => 'load_dataset("example-org/sample-corpus")\n'), () => { published += 1; }, () => true);
  open();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(published, 0);
});

test('logos must match their image bytes, and contrast text does not round up to 4.5', () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  assert.equal(g.validateLogoDataUrl(png).ok, true);
  const svg = 'data:image/png;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>').toString('base64');
  assert.equal(g.validateLogoDataUrl(svg).ok, false);
  const hidden = g.render(ALL, { mode: 'standalone', developer: 'Acme', brand: { logoDataUrl: svg } });
  assert.equal(hidden.html.includes(svg), false);
  assert.equal(hidden.html.includes('<script>alert'), false);
  const jpeg = 'data:image/jpeg;base64,' + Buffer.from([0xFF, 0xD8, 0xFF, 0xD9]).toString('base64');
  const gif = 'data:image/gif;base64,' + Buffer.from('GIF89a').toString('base64');
  const webp = Buffer.alloc(12);
  webp.write('RIFF', 0);
  webp.write('WEBP', 8);
  assert.equal(g.validateLogoDataUrl(jpeg).ok, true);
  assert.equal(g.validateLogoDataUrl(gif).ok, true);
  assert.equal(g.validateLogoDataUrl('data:image/webp;base64,' + webp.toString('base64')).ok, true);
  assert.equal(g.formatRatio(4.499), '4.49');
  assert.equal(g.formatRatio(4.5), '4.50');
  assert.equal(g.formatRatio(21), '21.00');
});

test('claim page downloads local files and does not fetch the repository', () => {
  const page = readFileSync(new URL('../site/claim-3111.html', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /raw\.githubusercontent/);
  assert.doesNotMatch(page, /\bfetch\s*\(/);
  assert.match(page, /href="ab2013-disclosure.html"/);
  assert.match(page, /download="training-data-disclosure.html"/);
  assert.match(page, /download="training-data-badge.html"/);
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

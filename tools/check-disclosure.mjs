#!/usr/bin/env node
// Checks a disclosure against Cal. Civ. Code sec. 3111(a)(1)-(12).
// Usage: node tools/check-disclosure.mjs <training-data.json | training-data.html>
// Exit 0: all twelve items answered. Exit 1: gaps found. Exit 2: bad usage or unreadable file.
// It checks that the twelve items are present, not that the answers are true or adequate.
// Not legal advice.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const g = createRequire(import.meta.url)('../generator.js');

const file = process.argv[2];
if (!file) { console.error('usage: check-disclosure.mjs <training-data.json|training-data.html>'); process.exit(2); }
let text;
try { text = readFileSync(file, 'utf8'); } catch (e) { console.error('cannot read ' + file + ': ' + e.code); process.exit(2); }

let result;
if (/\.json$/i.test(file)) {
  let m;
  try { m = JSON.parse(text); } catch { console.error('not valid JSON: ' + file); process.exit(2); }
  result = g.checkManifest(m);
} else {
  result = g.checkHtml(text);
}
if (result.ok) {
  console.log('OK: sec. 3111(a)(1)-(12) all present in ' + file);
  process.exit(0);
}
console.log('GAPS in ' + file);
for (const p of result.problems) console.log(' - ' + p);
process.exit(1);

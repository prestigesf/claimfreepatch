// 2026-12-16: claimfreepatch keeps its no-network promise (CSP connect-src/form-action 'none'),
// so claims are taken on deadlinesf.net, where they are stored and the owner is notified.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('index links to the DeadlineSF claim and still makes no network requests', () => {
  const h = readFileSync('index.html', 'utf8');
  assert.match(h, /<a class="cta" id="claim-cta" href="https:\/\/deadlinesf\.net\/patch-builder#claim">Claim your free patch<\/a>/);
  assert.equal(/<form[^>]*data-netlify/.test(h), false);
  assert.match(readFileSync('netlify.toml', 'utf8'), /connect-src 'none'; form-action 'none'/);
});

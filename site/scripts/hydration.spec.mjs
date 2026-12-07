import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { hydrationFailures, isLocalizeWarning } from './hydration.mjs';
import { serveStatic } from './static-server.mjs';

const french = { title: 'Pourquoi', h1: ['Pourquoi ?'] };

test('an unchanged page passes', () => {
  assert.deepEqual(hydrationFailures({ prerendered: french, hydrated: french, errors: [] }), []);
});

test('a heading that reverts to English fails even when the title holds', () => {
  const failures = hydrationFailures({
    prerendered: french,
    hydrated: { title: 'Pourquoi', h1: ['Why?'] },
    errors: [],
  });

  assert.equal(failures.length, 1);
  assert.match(failures[0], /^h1 changed/);
});

test('page errors fail an otherwise unchanged page', () => {
  assert.deepEqual(
    hydrationFailures({ prerendered: french, hydrated: french, errors: ['page error: boom'] }),
    ['page error: boom'],
  );
});

test('the localize warning of the router is recognised', () => {
  assert.ok(isLocalizeWarning('[@analogjs/router] Unable to import @angular/localize.'));
  assert.ok(!isLocalizeWarning('Failed to load resource: net::ERR_FAILED'));
});

const root = mkdtempSync(join(tmpdir(), 'static-server-'));
mkdirSync(join(root, 'why'));
mkdirSync(join(root, '404'));
writeFileSync(join(root, 'why/index.html'), 'why');
writeFileSync(join(root, '404/index.html'), 'missing');
after(() => rmSync(root, { recursive: true, force: true }));

test('the static server resolves directory pages and answers 404 for the rest', async () => {
  const server = await serveStatic(root);
  try {
    const found = await fetch(`${server.origin}/why/`);
    const missing = await fetch(`${server.origin}/nope/`);

    assert.deepEqual([found.status, await found.text()], [200, 'why']);
    assert.deepEqual([missing.status, await missing.text()], [404, 'missing']);
  } finally {
    await server.close();
  }
});

test('the static server survives a malformed path and a missing 404 page', async () => {
  const bare = mkdtempSync(join(tmpdir(), 'static-server-bare-'));
  const server = await serveStatic(bare);
  try {
    const malformed = await fetch(`${server.origin}/%E0%A4%A`);
    const missing = await fetch(`${server.origin}/nope/`);

    assert.deepEqual([malformed.status, missing.status], [400, 500]);
  } finally {
    await server.close();
    rmSync(bare, { recursive: true, force: true });
  }
});

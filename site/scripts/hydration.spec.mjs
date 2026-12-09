import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hydrationFailures, isLocalizeWarning, watchHeading } from './hydration.mjs';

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

test('a heading removed during hydration fails even when the final page matches', () => {
  assert.deepEqual(
    hydrationFailures({ prerendered: french, hydrated: french, errors: [], headingRemoved: true }),
    ['h1 was removed from the page during hydration'],
  );
});

function headingRemovedAfter(t, presences) {
  let notify;
  let present;
  globalThis.window = {};
  globalThis.document = { querySelector: () => (present ? {} : null) };
  globalThis.MutationObserver = class {
    constructor(callback) {
      notify = callback;
    }
    observe() {}
  };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.MutationObserver;
  });
  watchHeading();
  for (present of presences) notify();
  return globalThis.window.headingRemoved === true;
}

test('a heading that leaves the page and comes back is flagged', (t) => {
  assert.equal(headingRemovedAfter(t, [true, false, true]), true);
});

test('a heading that only shows up late is not flagged', (t) => {
  assert.equal(headingRemovedAfter(t, [false, true, true]), false);
});

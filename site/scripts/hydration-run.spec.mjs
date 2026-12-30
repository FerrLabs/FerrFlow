import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  KNOWN_DOCS_PAGE,
  NOT_FOUND_PAGE,
  UNKNOWN_DOCS,
  runHydrationChecks,
} from './hydration-run.mjs';

const ORIGIN = 'http://127.0.0.1:4000';
const NOT_FOUND = { title: 'Introuvable', h1: ['Introuvable'] };

const content = (path) =>
  path === NOT_FOUND_PAGE || UNKNOWN_DOCS.has(path)
    ? NOT_FOUND
    : { title: `Titre ${path}`, h1: [`Page ${path}`] };

function inBrowser(globals, fn, arg) {
  const previous = Object.fromEntries(
    Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  try {
    return fn(arg);
  } finally {
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}

function fakeBrowser(behaviour = {}) {
  const contexts = [];
  const pages = [];

  function newPage(javaScriptEnabled) {
    const handlers = {};
    const page = {
      javaScriptEnabled,
      path: undefined,
      closed: false,
      on: (event, handler) => (handlers[event] = handler),
      emit: (event, payload) => handlers[event](payload),
      addInitScript: async () => {},
      goto: async (url) => {
        page.path = url.slice(ORIGIN.length);
        if (javaScriptEnabled) await behaviour.onLive?.(page);
      },
      current: () => {
        const rendered = content(page.path);
        return javaScriptEnabled
          ? (behaviour.hydrate?.(page.path, rendered) ?? rendered)
          : rendered;
      },
      title: async () => page.current().title,
      evaluate: async (fn, arg) => {
        const { title, h1 } = page.current();
        return inBrowser(
          {
            document: {
              title,
              querySelectorAll: () =>
                h1.map((textContent) => ({ textContent: ` ${textContent} ` })),
            },
            window: { headingRemoved: behaviour.headingRemoved?.(page.path) },
            history: { pushState: (state, unused, target) => (page.path = target) },
            dispatchEvent: () => true,
            PopStateEvent: class {},
          },
          fn,
          arg,
        );
      },
      waitForFunction: async () => {},
      waitForLoadState: async () => {},
      close: async () => (page.closed = true),
    };
    pages.push(page);
    return page;
  }

  return {
    contexts,
    pages,
    newContext: async ({ javaScriptEnabled = true } = {}) => {
      const routes = [];
      contexts.push({ javaScriptEnabled, routes });
      return {
        route: async (matches, handle) => routes.push({ matches, handle }),
        newPage: async () => newPage(javaScriptEnabled),
      };
    },
  };
}

const run = (browser, routes = ['/fr/', KNOWN_DOCS_PAGE], workers = 2) =>
  runHydrationChecks({ browser, origin: ORIGIN, routes, notFoundBody: '<h1>404</h1>', workers });

test('a site that hydrates unchanged passes every check and closes its pages', async () => {
  const browser = fakeBrowser();

  assert.deepEqual(await run(browser), { checks: 6, failures: [] });
  assert.ok(browser.pages.every((page) => page.closed));
});

test('each route is visited once however many workers drain the queue', async () => {
  const browser = fakeBrowser();
  const routes = ['/fr/a/', '/fr/b/', '/fr/c/'];

  await run(browser, routes, 6);

  const visited = browser.pages
    .filter((page) => page.javaScriptEnabled && routes.includes(page.path))
    .map((page) => page.path);
  assert.deepEqual(visited.sort(), routes);
});

test('changed headings are reported per route, sorted by path', async () => {
  const browser = fakeBrowser({
    hydrate: (path, rendered) =>
      path.startsWith('/fr/z') || path.startsWith('/fr/a') ? { ...rendered, h1: ['Why?'] } : null,
  });

  const { failures } = await run(browser, ['/fr/z/', '/fr/a/']);

  assert.deepEqual(
    failures.map((failure) => failure.path),
    ['/fr/a/', '/fr/z/'],
  );
  assert.match(failures[0].found[0], /^h1 changed/);
});

test('a heading removed during hydration fails the route', async () => {
  const browser = fakeBrowser({ headingRemoved: (path) => path === '/fr/' });

  const { failures } = await run(browser);

  assert.deepEqual(failures, [
    { path: '/fr/', found: ['h1 was removed from the page during hydration'] },
  ]);
});

test('page errors and localize warnings are collected, other console output is ignored', async () => {
  const browser = fakeBrowser({
    onLive: (page) => {
      if (page.path !== '/fr/') return;
      page.emit('pageerror', new Error('boom'));
      page.emit('console', { text: () => 'No translation found for "a"' });
      page.emit('console', { text: () => 'just a log' });
    },
  });

  const { failures } = await run(browser);

  assert.deepEqual(failures, [
    { path: '/fr/', found: ['page error: boom', 'console: No translation found for "a"'] },
  ]);
});

test('a navigation that throws is reported with the errors seen before it', async () => {
  const browser = fakeBrowser({
    onLive: (page) => {
      if (page.path !== '/fr/') return;
      page.emit('pageerror', new Error('boom'));
      throw new Error('timeout');
    },
  });

  const { failures } = await run(browser);

  assert.deepEqual(failures, [{ path: '/fr/', found: ['page error: boom', 'timeout'] }]);
  assert.ok(browser.pages.every((page) => page.closed));
});

test('client navigation to unknown docs must end on the not found page', async () => {
  const browser = fakeBrowser({
    hydrate: (path, rendered) =>
      UNKNOWN_DOCS.has(path) ? { title: 'Introduction', h1: rendered.h1 } : null,
  });

  const { failures } = await run(browser, []);

  const navigations = failures.filter((failure) => failure.path.startsWith(KNOWN_DOCS_PAGE));
  assert.equal(navigations.length, UNKNOWN_DOCS.size);
  assert.match(navigations[0].found[0], /^title changed/);
});

test('contexts block other origins and serve a 404 for unknown docs', async () => {
  const browser = fakeBrowser();
  await run(browser, [], 1);

  assert.deepEqual(
    browser.contexts.map((context) => context.javaScriptEnabled),
    [false, true, false, true],
  );
  const [external, unknown] = browser.contexts[0].routes;
  const [unknownDocs] = UNKNOWN_DOCS;
  assert.ok(external.matches(new URL('https://fonts.example/a.woff2')));
  assert.ok(!external.matches(new URL(`${ORIGIN}/fr/`)));
  assert.ok(unknown.matches(new URL(ORIGIN + unknownDocs)));
  assert.ok(!unknown.matches(new URL(`${ORIGIN}/fr/`)));

  let aborted = false;
  external.handle({ abort: () => (aborted = true) });
  let response;
  unknown.handle({ fulfill: (options) => (response = options) });
  assert.ok(aborted);
  assert.deepEqual(response, { status: 404, contentType: 'text/html', body: '<h1>404</h1>' });
});

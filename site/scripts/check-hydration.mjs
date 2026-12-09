#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { hydrationFailures, isLocalizedRoute, isLocalizeWarning } from './hydration.mjs';
import { prerenderedPaths } from './sitemap.mjs';

const WORKERS = 6;
const NOT_FOUND_PAGE = '/fr/404/';
const UNKNOWN_DOCS = new Set(['/fr/docs/nope-xyz/', '/fr/v4/docs/nope-xyz/']);
const KNOWN_DOCS_PAGE = '/fr/docs/introduction/';
const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const outDir = join(siteRoot, 'dist/analog/public');

const routes = prerenderedPaths(outDir).filter(isLocalizedRoute).sort();
if (routes.length === 0) {
  throw new Error(`[hydration] no localized page under ${outDir}`);
}

const snapshot = () => ({
  title: document.title,
  h1: [...document.querySelectorAll('h1')].map((heading) => heading.textContent.trim()),
});

const notFoundBody = readFileSync(join(outDir, NOT_FOUND_PAGE, 'index.html'), 'utf8');

const server = await preview({
  configFile: false,
  root: siteRoot,
  appType: 'mpa',
  logLevel: 'error',
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0 },
});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch();

async function newContext(options) {
  const context = await browser.newContext(options);
  await context.route(
    (url) => url.origin !== origin,
    (route) => route.abort(),
  );
  await context.route(
    (url) => url.origin === origin && UNKNOWN_DOCS.has(url.pathname),
    (route) => route.fulfill({ status: 404, contentType: 'text/html', body: notFoundBody }),
  );
  return context;
}

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
  page.on('console', (message) => {
    if (isLocalizeWarning(message.text())) errors.push(`console: ${message.text()}`);
  });
  return errors;
}

const watchHeading = () => {
  let seen = false;
  new MutationObserver(() => {
    const present = document.querySelector('h1') !== null;
    if (seen && !present) window.headingRemoved = true;
    seen ||= present;
  }).observe(document, { subtree: true, childList: true });
};

async function openHydrated(page, path) {
  await page.addInitScript(watchHeading);
  await page.goto(origin + path, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('[ngh]'));
}

async function checkRoute(path, staticContext, liveContext) {
  const staticPage = await staticContext.newPage();
  const livePage = await liveContext.newPage();
  const errors = collectErrors(livePage);
  try {
    await staticPage.goto(origin + path);
    const prerendered = await staticPage.evaluate(snapshot);
    await openHydrated(livePage, path);
    const hydrated = await livePage.evaluate(snapshot);
    const headingRemoved = await livePage.evaluate(() => window.headingRemoved === true);
    return hydrationFailures({ prerendered, hydrated, errors, headingRemoved });
  } catch (error) {
    return [...errors, error.message];
  } finally {
    await Promise.all([staticPage.close(), livePage.close()]);
  }
}

async function checkClientNavigation(path, staticContext, liveContext) {
  const staticPage = await staticContext.newPage();
  const livePage = await liveContext.newPage();
  const errors = collectErrors(livePage);
  try {
    await staticPage.goto(origin + NOT_FOUND_PAGE);
    const prerendered = await staticPage.evaluate(snapshot);
    await openHydrated(livePage, KNOWN_DOCS_PAGE);
    const knownTitle = await livePage.title();
    await livePage.evaluate((target) => {
      history.pushState(null, '', target);
      dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await livePage.waitForFunction((title) => document.title !== title, knownTitle);
    await livePage.waitForLoadState('networkidle');
    const hydrated = await livePage.evaluate(snapshot);
    return hydrationFailures({ prerendered, hydrated, errors });
  } catch (error) {
    return [...errors, error.message];
  } finally {
    await Promise.all([staticPage.close(), livePage.close()]);
  }
}

const queue = [...routes, ...UNKNOWN_DOCS];
const failures = [];
const checks = routes.length + UNKNOWN_DOCS.size * 2;

async function worker() {
  const staticContext = await newContext({ javaScriptEnabled: false });
  const liveContext = await newContext();
  for (let path = queue.shift(); path; path = queue.shift()) {
    const found = await checkRoute(path, staticContext, liveContext);
    if (found.length) failures.push({ path, found });
  }
}

async function checkClientNavigations() {
  const staticContext = await newContext({ javaScriptEnabled: false });
  const liveContext = await newContext();
  for (const path of UNKNOWN_DOCS) {
    const found = await checkClientNavigation(path, staticContext, liveContext);
    if (found.length) failures.push({ path: `${KNOWN_DOCS_PAGE} -> ${path}`, found });
  }
}

try {
  await Promise.all(Array.from({ length: WORKERS }, worker));
  await checkClientNavigations();
} finally {
  await browser.close();
  await server.close();
}

if (failures.length) {
  for (const { path, found } of failures.toSorted((a, b) => a.path.localeCompare(b.path))) {
    console.error(`  x ${path}`);
    for (const failure of found) console.error(`      ${failure}`);
  }
  console.error(`[hydration] FAIL: ${failures.length} of ${checks} localized check(s)`);
  process.exit(1);
}
console.log(`[hydration] OK: ${checks} localized check(s)`);

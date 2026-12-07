#!/usr/bin/env node
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { hydrationFailures, isLocalizedRoute, isLocalizeWarning } from './hydration.mjs';
import { prerenderedPaths } from './sitemap.mjs';
import { serveStatic } from './static-server.mjs';

const WORKERS = 6;
const outDir = join(fileURLToPath(new URL('..', import.meta.url)), 'dist/analog/public');

const routes = prerenderedPaths(outDir).filter(isLocalizedRoute).sort();
if (routes.length === 0) {
  throw new Error(`[hydration] no localized page under ${outDir}`);
}

const snapshot = () => ({
  title: document.title,
  h1: [...document.querySelectorAll('h1')].map((heading) => heading.textContent.trim()),
});

const server = await serveStatic(outDir);
const browser = await chromium.launch();

async function newContext(options) {
  const context = await browser.newContext(options);
  await context.route(
    (url) => url.origin !== server.origin,
    (route) => route.abort(),
  );
  return context;
}

async function checkRoute(path, staticContext, liveContext) {
  const staticPage = await staticContext.newPage();
  const livePage = await liveContext.newPage();
  const errors = [];
  livePage.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
  livePage.on('console', (message) => {
    if (isLocalizeWarning(message.text())) errors.push(`console: ${message.text()}`);
  });
  try {
    await staticPage.goto(server.origin + path);
    const prerendered = await staticPage.evaluate(snapshot);
    await livePage.goto(server.origin + path, { waitUntil: 'networkidle' });
    await livePage.waitForFunction(() => !document.querySelector('[ngh]'));
    const hydrated = await livePage.evaluate(snapshot);
    return hydrationFailures({ prerendered, hydrated, errors });
  } catch (error) {
    return [...errors, error.message];
  } finally {
    await Promise.all([staticPage.close(), livePage.close()]);
  }
}

const queue = [...routes];
const failures = [];

async function worker() {
  const staticContext = await newContext({ javaScriptEnabled: false });
  const liveContext = await newContext();
  for (let path = queue.shift(); path; path = queue.shift()) {
    const found = await checkRoute(path, staticContext, liveContext);
    if (found.length) failures.push({ path, found });
  }
}

try {
  await Promise.all(Array.from({ length: WORKERS }, worker));
} finally {
  await browser.close();
  await server.close();
}

if (failures.length) {
  for (const { path, found } of failures.sort((a, b) => a.path.localeCompare(b.path))) {
    console.error(`  x ${path}`);
    for (const failure of found) console.error(`      ${failure}`);
  }
  console.error(`[hydration] FAIL: ${failures.length} of ${routes.length} localized page(s)`);
  process.exit(1);
}
console.log(`[hydration] OK: ${routes.length} localized page(s)`);

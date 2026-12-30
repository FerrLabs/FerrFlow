#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { isLocalizedRoute } from './hydration.mjs';
import { NOT_FOUND_PAGE, runHydrationChecks } from './hydration-run.mjs';
import { prerenderedPaths } from './sitemap.mjs';

const WORKERS = 6;
const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const outDir = join(siteRoot, 'dist/analog/public');

const routes = prerenderedPaths(outDir).filter(isLocalizedRoute).sort();
if (routes.length === 0) {
  throw new Error(`[hydration] no localized page under ${outDir}`);
}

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

let result;
try {
  result = await runHydrationChecks({ browser, origin, routes, notFoundBody, workers: WORKERS });
} finally {
  await browser.close();
  await server.close();
}

const { checks, failures } = result;
if (failures.length) {
  for (const { path, found } of failures) {
    console.error(`  x ${path}`);
    for (const failure of found) console.error(`      ${failure}`);
  }
  console.error(`[hydration] FAIL: ${failures.length} of ${checks} localized check(s)`);
  process.exit(1);
}
console.log(`[hydration] OK: ${checks} localized check(s)`);

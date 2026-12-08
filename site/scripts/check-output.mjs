#!/usr/bin/env node
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkOutput } from './output-check.mjs';

const outDir = join(fileURLToPath(new URL('..', import.meta.url)), 'dist/analog/public');

const problems = checkOutput(outDir);

if (problems.length) {
  for (const { path, problem } of problems) console.error(`  x ${path}: ${problem}`);
  console.error(`[output] FAIL: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log('[output] OK');

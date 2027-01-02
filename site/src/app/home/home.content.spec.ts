import '@angular/compiler';
import '@angular/localize/init';
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ACTION_MAJOR } from './action-version.ts';
import { homeContent } from './home.content.ts';
import { speedBenchmark } from './speed-benchmark.ts';

const hrefs = (node: unknown): string[] => {
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    key === 'href' ? [String(value)] : hrefs(value),
  );
};

describe('speedBenchmark', () => {
  it('finds both timed cells in the published benchmarks', () => {
    const speed = speedBenchmark();
    assert.ok(speed, 'benchmarks.json no longer holds the cells the home page reads');
    assert.ok(speed.ferrflowMs > 0 && speed.ferrflowMs < speed.competitorMs);
  });
});

describe('homeContent', () => {
  it('pins the workflow sample to the released action major', () => {
    assert.match(ACTION_MAJOR, /^v\d+$/);
    assert.ok(JSON.stringify(homeContent('en')).includes(`FerrFlow@${ACTION_MAJOR}"`));
  });

  it('keeps every link inside the current locale', () => {
    const links = hrefs(homeContent('fr'));
    assert.ok(links.length > 0);
    assert.deepEqual(
      links.filter((href) => !href.startsWith('/fr/')),
      [],
    );
  });

  it('links only to documentation pages that exist', () => {
    const missing = hrefs(homeContent('en'))
      .filter((href) => href.startsWith('/docs/'))
      .map((href) => href.slice('/docs/'.length).replace(/\/$/, ''))
      .filter(
        (slug) => !existsSync(new URL(`../../../../docs/site/docs-en/${slug}.md`, import.meta.url)),
      );
    assert.deepEqual(missing, []);
  });

  it('points the install button at the anchor the page renders', () => {
    const page = readFileSync(new URL('../pages/index.page.html', import.meta.url), 'utf8');
    const anchor = homeContent('en').hero.primary?.href.split('#')[1];
    assert.ok(anchor);
    assert.match(page, new RegExp(`id="${anchor}"`));
  });
});

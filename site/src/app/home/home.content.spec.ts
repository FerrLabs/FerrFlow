import '@angular/compiler';
import '@angular/localize/init';
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { benchmarks } from '../data/benchmarks.ts';
import { VERSION_FORMAT_COUNT } from '../data/version-formats.ts';
import { ACTION_MAJOR } from './action-version.ts';
import { homeContent } from './home.content.ts';
import { speedBenchmark } from './speed-benchmark.ts';

const SPEED = { packages: 12, commits: 340, competitor: 'x', ferrflowMs: 1234, competitorMs: 9999 };

const factValues = (content: ReturnType<typeof homeContent>): string[] =>
  content.proof?.facts.map((fact) => fact.value) ?? [];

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
  it('formats the speed fact for the locale', () => {
    assert.equal(factValues(homeContent('en', SPEED))[0], '1,234 ms');
    assert.equal(factValues(homeContent('de', SPEED))[0], '1.234 ms');
  });

  it('drops only the speed fact when there is no benchmark', () => {
    const withSpeed = factValues(homeContent('en', SPEED));
    assert.deepEqual(factValues(homeContent('en', undefined)), withSpeed.slice(1));
  });

  it('states the binary footprint and the supported format count', () => {
    const [footprint, formats] = factValues(homeContent('en', undefined));
    assert.match(footprint ?? '', /^[1-9]\d* MB$/);
    assert.equal(formats, `${VERSION_FORMAT_COUNT}`);
  });

  it('drops the footprint fact when an install size is missing', () => {
    const sizes = benchmarks.install_sizes as Record<string, unknown>;
    const published = sizes['release-please'];
    delete sizes['release-please'];
    try {
      assert.equal(factValues(homeContent('en', undefined))[0], `${VERSION_FORMAT_COUNT}`);
    } finally {
      sizes['release-please'] = published;
    }
  });

  it('pins the workflow sample to the released action major', () => {
    assert.match(ACTION_MAJOR, /^v\d+$/);
    assert.ok(JSON.stringify(homeContent('en', SPEED)).includes(`FerrFlow@${ACTION_MAJOR}"`));
  });

  it('keeps every link inside the current locale', () => {
    const links = hrefs(homeContent('fr', SPEED));
    assert.ok(links.length > 0);
    assert.deepEqual(
      links.filter((href) => !href.startsWith('/fr/')),
      [],
    );
  });

  it('links only to documentation pages that exist', () => {
    const missing = hrefs(homeContent('en', SPEED))
      .filter((href) => href.startsWith('/docs/'))
      .map((href) => href.slice('/docs/'.length).replace(/\/$/, ''))
      .filter(
        (slug) => !existsSync(new URL(`../../../../docs/site/docs-en/${slug}.md`, import.meta.url)),
      );
    assert.deepEqual(missing, []);
  });

  it('points the install button at the anchor the page renders', () => {
    const page = readFileSync(new URL('../pages/index.page.html', import.meta.url), 'utf8');
    const anchor = homeContent('en', SPEED).hero.primary?.href.split('#')[1];
    assert.ok(anchor);
    assert.match(page, new RegExp(`id="${anchor}"`));
  });
});

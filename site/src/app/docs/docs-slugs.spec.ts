import { strict as assert } from 'node:assert';
import { globSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { availableSlugs, docsDirectory, isDocPage, navForVersion } from './docs-slugs.ts';

const SLUGS = {
  'docs-en': ['intro', 'config'],
  'docs-fr': ['intro'],
  'docs-v3': ['intro'],
  'docs-fr-v4': ['intro', 'config'],
  'docs-v4': ['intro'],
};

const NAV = [
  { label: 'Start', items: [{ label: 'Intro', slug: 'intro' }] },
  { label: 'Ref', items: [{ label: 'Config', slug: 'config' }] },
];

describe('availableSlugs', () => {
  it('uses the english directory for the current docs', () => {
    assert.deepEqual([...availableSlugs(SLUGS, 'current', 'en')], ['intro', 'config']);
  });

  it('adds the untranslated english pages to the french ones', () => {
    assert.deepEqual([...availableSlugs(SLUGS, 'current', 'fr')], ['intro', 'config']);
    assert.deepEqual([...availableSlugs({ 'docs-en': ['x'] }, 'current', 'fr')], ['x']);
  });

  it('falls back to the english snapshot when a version was never translated', () => {
    assert.deepEqual([...availableSlugs(SLUGS, 'v3', 'fr')], ['intro']);
  });

  it('uses the translated snapshot when one exists', () => {
    assert.deepEqual([...availableSlugs(SLUGS, 'v4', 'fr')], ['intro', 'config']);
  });

  it('skips an empty directory and reports nothing for an unknown version', () => {
    assert.deepEqual(
      [...availableSlugs({ 'docs-fr': [], 'docs-en': ['a'] }, 'current', 'fr')],
      ['a'],
    );
    assert.equal(availableSlugs(SLUGS, 'v9', 'en').size, 0);
  });
});

describe('docsDirectory', () => {
  const slugs = { 'docs-fr-v4': ['intro'], 'docs-v4': ['intro', 'hosting'] };

  it('serves the translation when it has the page', () => {
    assert.equal(docsDirectory(slugs, 'v4', 'fr', 'intro'), 'docs-fr-v4');
  });

  it('falls back to english for a page the translation lacks', () => {
    assert.equal(docsDirectory(slugs, 'v4', 'fr', 'hosting'), 'docs-v4');
  });

  it('never serves a translation to english readers', () => {
    assert.equal(docsDirectory(slugs, 'v4', 'en', 'intro'), 'docs-v4');
  });

  it('uses the current directories for the current version', () => {
    assert.equal(docsDirectory(SLUGS, 'current', 'fr', 'config'), 'docs-en');
    assert.equal(docsDirectory(SLUGS, 'current', 'fr', 'intro'), 'docs-fr');
  });
});

describe('isDocPage', () => {
  const slugs = { 'docs-en': ['intro', 'ci/runner'], 'docs-fr': ['intro'], 'docs-v3': ['intro'] };
  const segments = (url: string) =>
    url
      .split('/')
      .filter(Boolean)
      .map((path) => ({ path }));

  it('accepts a page, nested or not', () => {
    assert.ok(isDocPage(slugs, 'current', 'en', segments('intro')));
    assert.ok(isDocPage(slugs, 'current', 'en', segments('ci/runner')));
  });

  it('rejects unknown slugs, section directories and the docs root', () => {
    for (const url of ['nope', 'ci', 'intro/nope', '']) {
      assert.ok(!isDocPage(slugs, 'current', 'fr', segments(url)), url);
    }
  });

  it('accepts an english-only page for french readers', () => {
    assert.ok(isDocPage(slugs, 'current', 'fr', segments('ci/runner')));
  });

  it('rejects a page the requested version never shipped', () => {
    assert.ok(!isDocPage(slugs, 'v3', 'fr', segments('ci/runner')));
  });
});

describe('docs routes', () => {
  const pages = new URL('../pages/', import.meta.url);
  const routeFiles = globSync('**/docs/*.page.ts', { cwd: pages });

  it('guard each version against the slugs of that same version', () => {
    assert.ok(routeFiles.length > 1);
    for (const file of routeFiles) {
      const version = /^(v\d+)\//.exec(file)?.[1] ?? 'current';
      const source = readFileSync(new URL(encodeURI(file), pages), 'utf8');
      assert.ok(source.includes(`canMatch: [docPageExists('${version}')]`), file);
    }
  });
});

describe('navForVersion', () => {
  it('drops entries without a page and sections left empty', () => {
    const nav = navForVersion(SLUGS, NAV, 'v3', 'en');
    assert.deepEqual(nav, [{ label: 'Start', items: [{ label: 'Intro', slug: 'intro' }] }]);
  });

  it('returns the nav untouched when no slugs are available', () => {
    assert.equal(navForVersion({}, NAV, 'current', 'en'), NAV);
  });
});

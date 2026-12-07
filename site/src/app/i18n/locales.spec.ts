import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { localizeHref, localizeLinks } from './locales.ts';

describe('localizeHref', () => {
  it('prefixes internal pages, relative or absolute, and keeps the anchor', () => {
    assert.equal(localizeHref('/docs/intro/#setup', 'fr'), '/fr/docs/intro/#setup');
    assert.equal(localizeHref('https://ferrflow.com/docs/intro', 'fr'), '/fr/docs/intro');
    assert.equal(localizeHref('/', 'fr'), '/fr/');
  });

  it('leaves other locales alone', () => {
    assert.equal(localizeHref('/docs/intro/', 'en'), '/docs/intro/');
  });

  it('leaves links that are already french, external, relative or files', () => {
    for (const href of [
      '/fr/docs/intro/',
      '/fr',
      'https://example.com/docs/',
      'https://ferrflow.com.example.com/docs/',
      '//example.com/docs/',
      '#setup',
      '/schema/ferrflow.json',
    ]) {
      assert.equal(localizeHref(href, 'fr'), href);
    }
  });
});

describe('localizeLinks', () => {
  it('rewrites markdown and raw html links, not bare urls', () => {
    assert.equal(
      localizeLinks('[a](/docs/a/) <a href="/docs/b/">b</a> https://ferrflow.com/docs/c', 'fr'),
      '[a](/fr/docs/a/) <a href="/fr/docs/b/">b</a> https://ferrflow.com/docs/c',
    );
  });

  it('keeps code samples as written and still rewrites a link labelled with code', () => {
    const sample = ['```md', '[a](/docs/a/)', '```', '`href="/docs/b/"`'].join('\n');
    assert.equal(
      localizeLinks(`${sample}\n[\`tool\`](/docs/c/)`, 'fr'),
      `${sample}\n[\`tool\`](/fr/docs/c/)`,
    );
  });
});

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { checkOutput } from './output-check.mjs';

const roots = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function site(files) {
  const root = mkdtempSync(join(tmpdir(), 'output-check-'));
  roots.push(root);
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), content);
  }
  return root;
}

const page = (body = '') =>
  `<html><head><meta property="og:title" content="T"></head><body><main><h1>T</h1>${body}</main></body></html>`;

const problems = (files) => checkOutput(site(files)).map(({ problem }) => problem);

describe('checkOutput', () => {
  it('rejects a page without exactly one h1 and one main', () => {
    assert.deepEqual(problems({ 'index.html': page('<main></main>') }), [
      '2 <main> elements instead of 1',
    ]);
    assert.deepEqual(
      problems({ 'index.html': '<meta property="og:title" content="T"><main></main>' }),
      ['0 <h1> elements instead of 1'],
    );
  });

  it('accepts links to pages, anchors, files and other origins', () => {
    assert.deepEqual(
      problems({
        'index.html': page(
          '<a href="/guide">a</a><a href="guide/#r%C3%A9glages">b</a>' +
            '<a href="https://ferrflow.com/feed.xml">c</a><a href="https://example.com/x">d</a>',
        ),
        'guide/index.html': page('<h2 id="réglages">R</h2><a href="#réglages">e</a>'),
        'feed.xml': '<rss/>',
      }),
      [],
    );
  });

  it('reads attributes whatever their quoting', () => {
    assert.deepEqual(
      problems({
        'index.html': page(
          '<a href=\'/single/\'>a</a><a href=/bare/>b</a><a data-x href = "/spaced/">c</a>' +
            '<a href="/it\'s/">d</a>',
        ),
      }),
      ['broken link /single/', 'broken link /bare/', 'broken link /spaced/', "broken link /it's/"],
    );
  });

  it('reports missing pages, relative or on the production origin', () => {
    assert.deepEqual(
      problems({
        'index.html': page('<a href="/gone/">a</a><a href="https://ferrflow.com/lost">b</a>'),
      }),
      ['broken link /gone/', 'broken link https://ferrflow.com/lost'],
    );
  });

  it('reports an anchor that the target page does not define', () => {
    assert.deepEqual(
      problems({
        'index.html': page('<a href="/guide/#setup">a</a><a href="#top">b</a>'),
        'guide/index.html': page('<h2 id="installation">I</h2>'),
      }),
      ['broken anchor /guide/#setup', 'broken anchor #top'],
    );
  });

  it('reports a malformed escape instead of crashing', () => {
    assert.deepEqual(
      problems({ 'index.html': page('<a href="/a%E0%A4%A">a</a><a href="#100%">b</a>') }),
      ['malformed link /a%E0%A4%A', 'malformed link #100%'],
    );
  });

  it('ignores links that only appear inside scripts or comments', () => {
    assert.deepEqual(
      problems({
        'index.html': page('<script>"<a href=\'/gone/\'>"</script><!-- <a href="/gone/"> -->'),
      }),
      [],
    );
  });

  it('requires og:title everywhere but on the 404 pages', () => {
    const bare = '<html><body><main><h1>T</h1></main></body></html>';
    assert.deepEqual(
      checkOutput(
        site({ 'empty/index.html': bare, '404/index.html': bare, 'fr/404/index.html': bare }),
      ),
      [{ path: '/empty/', problem: 'missing og:title' }],
    );
  });

  it('rejects a prerendered default locale tree', () => {
    assert.deepEqual(problems({ 'en/index.html': page() }), [
      'the default locale must not be prerendered under /en/',
    ]);
  });

  it('reports a french page linking to an english page that has a translation', () => {
    assert.deepEqual(
      problems({
        'guide/index.html': page(),
        'fr/guide/index.html': page('<a href="/guide/">a</a><a href="/guide/" hreflang="en">b</a>'),
      }),
      ['link /guide/ ignores the French page /fr/guide/'],
    );
  });
});

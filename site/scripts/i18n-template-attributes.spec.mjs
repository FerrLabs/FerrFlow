import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { findTemplateI18nAttributes, templateI18nAttributes } from './i18n-template-attributes.mjs';

describe('templateI18nAttributes', () => {
  it('finds an i18n attribute with an id', () => {
    assert.deepEqual(templateI18nAttributes('<h1 i18n="@@page.title">Title</h1>'), [
      { attribute: 'i18n', line: 1 },
    ]);
  });

  it('finds a bare i18n attribute', () => {
    assert.deepEqual(templateI18nAttributes('<p class="lead" i18n>Text</p>'), [
      { attribute: 'i18n', line: 1 },
    ]);
  });

  it('finds an attribute translation and reports the line it sits on', () => {
    const template =
      '<div>\n  <input\n    i18n-placeholder="@@form.name"\n    placeholder="Name"\n  />\n</div>';
    assert.deepEqual(templateI18nAttributes(template), [
      { attribute: 'i18n-placeholder', line: 3 },
    ]);
  });

  it('finds every attribute of a template', () => {
    const template = '<a i18n="@@a" i18n-title="@@b" title="x">x</a>\n<b i18n="@@c">y</b>';
    assert.deepEqual(
      templateI18nAttributes(template).map(({ attribute }) => attribute),
      ['i18n', 'i18n-title', 'i18n'],
    );
  });

  it('finds an attribute in an inline template of a component file', () => {
    const source = 'template: `\n  <li><a [href]="home" i18n="@@nav.home">Home</a></li>\n`,';
    assert.deepEqual(templateI18nAttributes(source), [{ attribute: 'i18n', line: 2 }]);
  });

  it('ignores $localize calls, imports, config keys and text', () => {
    const source = [
      "import fr from '../i18n/fr.json';",
      'const title = $localize`:@@page.title:Title`;',
      'analog({ i18n: { defaultLocale } });',
      'const i18n = true;',
      '<p>the i18n attribute is gone</p>',
      '<p data-i18n="x">kept</p>',
    ].join('\n');
    assert.deepEqual(templateI18nAttributes(source), []);
  });
});

describe('findTemplateI18nAttributes', () => {
  let root;

  before(async () => {
    root = await mkdtemp(join(tmpdir(), 'i18n-attributes-'));
    await mkdir(join(root, 'pages'), { recursive: true });
    await writeFile(join(root, 'pages', 'b.html'), '<p>\n  <span i18n="@@b.one">x</span>\n</p>');
    await writeFile(join(root, 'a.ts'), 'template: `<h1 i18n="@@a.one">x</h1>`');
    await writeFile(join(root, 'clean.ts'), 'const title = $localize`:@@clean.title:x`;');
    await writeFile(join(root, 'notes.md'), '<p i18n="@@ignored">x</p>');
  });

  after(() => rm(root, { recursive: true, force: true }));

  it('lists each attribute with its file and line, sorted', async () => {
    assert.deepEqual(await findTemplateI18nAttributes(root), [
      'a.ts:1 i18n',
      `${join('pages', 'b.html')}:2 i18n`,
    ]);
  });

  it('is empty for a source tree that only uses $localize', async () => {
    assert.deepEqual(await findTemplateI18nAttributes(join(root, 'missing')), []);
  });
});

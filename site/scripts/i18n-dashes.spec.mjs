import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { keysWithDashes } from './i18n-dashes.mjs';

const EM_DASH = '—';
const EN_DASH = '–';

describe('keysWithDashes', () => {
  it('reports the keys whose translation holds an em dash or an en dash, sorted', () => {
    const translations = {
      'page.title': `Tarifs ${EM_DASH} Exemple`,
      'page.lead': 'Deux phrases. Sans tiret long.',
      'page.range': `versions 2${EN_DASH}4`,
    };
    assert.deepEqual(keysWithDashes(translations), ['page.range', 'page.title']);
  });

  it('accepts hyphens, minus signs and colons', () => {
    const translations = {
      'cmd.flag': 'tool --dry-run',
      'word.compound': 'au-dessus',
      'math.minus': '5 − 3',
      'meta.title': 'Tarifs : Exemple',
    };
    assert.deepEqual(keysWithDashes(translations), []);
  });

  it('returns nothing for an empty catalogue', () => {
    assert.deepEqual(keysWithDashes({}), []);
  });
});

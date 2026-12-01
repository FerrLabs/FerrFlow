import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { splitInlineCode, stripInlineCode } from './inline-code.ts';

describe('splitInlineCode', () => {
  it('returns one text segment when there is no code span', () => {
    assert.deepEqual(splitInlineCode('Plain summary.'), [{ text: 'Plain summary.', code: false }]);
  });

  it('splits code spans out of the surrounding text, keeping the spaces', () => {
    assert.deepEqual(splitInlineCode('Run `tool check` then `tool ship`.'), [
      { text: 'Run ', code: false },
      { text: 'tool check', code: true },
      { text: ' then ', code: false },
      { text: 'tool ship', code: true },
      { text: '.', code: false },
    ]);
  });

  it('handles a code span at the very start and the very end', () => {
    assert.deepEqual(splitInlineCode('`first` and `last`'), [
      { text: 'first', code: true },
      { text: ' and ', code: false },
      { text: 'last', code: true },
    ]);
  });

  it('leaves an unmatched backtick in the text', () => {
    assert.deepEqual(splitInlineCode('a ` b'), [{ text: 'a ` b', code: false }]);
  });

  it('returns nothing for an empty string', () => {
    assert.deepEqual(splitInlineCode(''), []);
  });
});

describe('stripInlineCode', () => {
  it('drops the backticks and keeps the code text', () => {
    assert.equal(stripInlineCode('Run `tool check` on `main`.'), 'Run tool check on main.');
  });

  it('leaves an unmatched backtick alone', () => {
    assert.equal(stripInlineCode('a ` b'), 'a ` b');
  });
});

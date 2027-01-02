import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CODE,
  END_CODE,
  END_EM,
  END_LINK,
  END_STRONG,
  EM,
  LINK,
  STRONG,
  richText,
} from './rich-text.ts';

describe('richText', () => {
  it('returns one plain segment for a message without markup', () => {
    assert.deepEqual(richText('Warm cache'), [{ text: 'Warm cache' }]);
  });

  it('returns nothing for an empty message', () => {
    assert.deepEqual(richText(''), []);
  });

  it('splits the text around each tagged run and keeps the spaces', () => {
    const message = `${STRONG}Peak RSS${END_STRONG} via ${CODE}time -v${END_CODE} on one run.`;
    assert.deepEqual(richText(message), [
      { text: 'Peak RSS', tag: 'strong' },
      { text: ' via ' },
      { text: 'time -v', tag: 'code' },
      { text: ' on one run.' },
    ]);
  });

  it('follows the order of the translation, not of the source', () => {
    const message = `Les ${STRONG}fixtures${END_STRONG} viennent de ${LINK}Acme/Samples${END_LINK}`;
    assert.deepEqual(richText(message), [
      { text: 'Les ' },
      { text: 'fixtures', tag: 'strong' },
      { text: ' viennent de ' },
      { text: 'Acme/Samples', tag: 'a' },
    ]);
  });

  it('keeps two runs of the same tag apart', () => {
    const message = `${CODE}one${END_CODE}, ${CODE}two${END_CODE}`;
    assert.deepEqual(richText(message), [
      { text: 'one', tag: 'code' },
      { text: ', ' },
      { text: 'two', tag: 'code' },
    ]);
  });

  it('reads emphasis', () => {
    assert.deepEqual(richText(`${EM}since the last tag${END_EM}`), [
      { text: 'since the last tag', tag: 'em' },
    ]);
  });

  it('leaves an unclosed or unknown tag as text', () => {
    assert.deepEqual(richText(`${STRONG}open`), [{ text: '<strong>open' }]);
    assert.deepEqual(richText('a <b>bold</b> b'), [{ text: 'a <b>bold</b> b' }]);
    assert.deepEqual(richText('1 < 2 and 3 > 2'), [{ text: '1 < 2 and 3 > 2' }]);
  });
});

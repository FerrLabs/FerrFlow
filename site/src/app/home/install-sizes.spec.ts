import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { benchmarks } from '../data/benchmarks.ts';
import { formatMb, sizeComparison } from './install-sizes.ts';

const SIZES = { ferrflow: { binary: '11.6', npm: '11.0' }, 'release-please': { npm: '97.0' } };

describe('sizeComparison', () => {
  it('compares the native binary with the npm install of release-please', () => {
    assert.deepEqual(sizeComparison(SIZES), [
      { tool: 'ferrflow', source: 'binary', megabytes: 11.6 },
      { tool: 'release-please', source: 'npm', megabytes: 97 },
    ]);
  });

  it('returns nothing when either install size is missing', () => {
    assert.equal(sizeComparison({ ferrflow: SIZES.ferrflow }), undefined);
    assert.equal(sizeComparison({ ...SIZES, ferrflow: { npm: '11.0' } }), undefined);
  });

  it('returns nothing when a size is not a positive number', () => {
    assert.equal(sizeComparison({ ...SIZES, 'release-please': { npm: 'n/a' } }), undefined);
    assert.equal(sizeComparison({ ...SIZES, ferrflow: { binary: '0' } }), undefined);
  });

  it('finds both sizes in the published benchmarks', () => {
    assert.ok(
      sizeComparison(benchmarks.install_sizes),
      'benchmarks.json no longer holds the install sizes the home page reads',
    );
  });
});

describe('formatMb', () => {
  it('rounds to whole megabytes in the digits of the locale', () => {
    assert.equal(formatMb(11.6, 'en'), '12 MB');
    assert.equal(formatMb(1234.4, 'de'), '1.234 MB');
  });
});

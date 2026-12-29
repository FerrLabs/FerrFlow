import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { SPEED_FIXTURE, SPEED_FIXTURE_SHAPE, selectSpeedBenchmark } from './speed-selection.ts';

const SHAPE = { packages: 12, commits: 340 };

const cells = (ferrflow: number, competitor?: number) => ({
  'fix-ferrflow-binary-release-dry-run': { median_ms: ferrflow },
  ...(competitor === undefined
    ? {}
    : { 'fix-semantic-release-npm-release-dry-run': { median_ms: competitor } }),
});

describe('selectSpeedBenchmark', () => {
  it('reads both medians from the fixture cells, rounded', () => {
    assert.deepEqual(selectSpeedBenchmark(cells(7.4, 2099.6), 'fix', SHAPE), {
      ...SHAPE,
      competitor: 'semantic-release',
      ferrflowMs: 7,
      competitorMs: 2100,
    });
  });

  it('returns nothing when the competitor cell is missing', () => {
    assert.equal(selectSpeedBenchmark(cells(7), 'fix', SHAPE), undefined);
  });

  it('returns nothing when the competitor is not slower', () => {
    assert.equal(selectSpeedBenchmark(cells(50, 50), 'fix', SHAPE), undefined);
    assert.equal(selectSpeedBenchmark(cells(50, 20), 'fix', SHAPE), undefined);
  });

  it('returns nothing without the ferrflow cell', () => {
    assert.equal(selectSpeedBenchmark({}, 'fix', SHAPE), undefined);
  });
});

describe('SPEED_FIXTURE_SHAPE', () => {
  it('states the package and commit counts the benchmark fixture is generated with', () => {
    const definition = JSON.parse(
      readFileSync(
        new URL(
          `../../../../benchmarks/fixtures/definitions/${SPEED_FIXTURE}.json`,
          import.meta.url,
        ),
        'utf8',
      ),
    ) as { generate: { packages: number; commits: number } };
    assert.deepEqual(SPEED_FIXTURE_SHAPE, {
      packages: definition.generate.packages,
      commits: definition.generate.commits,
    });
  });
});

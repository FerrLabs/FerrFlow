import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { buildSeries, chartTopPadding, formatMs, isNarrowChart } from './perf-series.ts';

const cell = (median_ms: number, startup_ms?: number) => ({
  median_ms,
  stddev_ms: 0,
  memory_mb: 0,
  ...(startup_ms === undefined ? {} : { startup_ms }),
});

describe('formatMs', () => {
  it('renders null as an empty label', () => {
    assert.equal(formatMs(null), '');
  });

  it('rounds sub-second values to whole milliseconds', () => {
    assert.equal(formatMs(7.4), '7 ms');
    assert.equal(formatMs(999.4), '999 ms');
  });

  it('switches to seconds with two decimals from 1000 ms', () => {
    assert.equal(formatMs(1000), '1.00 s');
    assert.equal(formatMs(2099.6), '2.10 s');
  });
});

describe('buildSeries', () => {
  const cells = {
    'fix|ferrflow|check': cell(5),
    'fix|semantic-release|check': cell(2000, 1500),
    'fix|ferrflow|tag': cell(6),
    'other|ferrflow|check': cell(9),
  };

  it('groups medians by fixture, command and tool', () => {
    const { data } = buildSeries(
      cells,
      ['fix', 'other'],
      ['check', 'tag'],
      ['ferrflow', 'semantic-release'],
    );
    assert.deepEqual(data, {
      fix: {
        check: { ferrflow: 5, 'semantic-release': 2000 },
        tag: { ferrflow: 6 },
      },
      other: { check: { ferrflow: 9 } },
    });
  });

  it('only records startup for cells that report it', () => {
    const { startup } = buildSeries(
      cells,
      ['fix', 'other'],
      ['check', 'tag'],
      ['ferrflow', 'semantic-release'],
    );
    assert.deepEqual(startup, { fix: { check: { 'semantic-release': 1500 } } });
  });

  it('keeps a startup of zero', () => {
    const { startup } = buildSeries({ 'f|t|c': cell(1, 0) }, ['f'], ['c'], ['t']);
    assert.deepEqual(startup, { f: { c: { t: 0 } } });
  });

  it('omits fixtures and commands without any cell', () => {
    const { data, startup } = buildSeries(cells, ['missing'], ['check'], ['ferrflow']);
    assert.deepEqual(data, {});
    assert.deepEqual(startup, {});
  });
});

describe('chart layout', () => {
  it('treats a 375px chart with 3 fixtures as narrow', () => {
    assert.equal(isNarrowChart(375 - 48, 3), true);
  });

  it('treats a desktop chart with 3 fixtures as wide', () => {
    assert.equal(isNarrowChart(1000, 3), false);
  });

  it('flips exactly at 90px per group after the y-axis allowance', () => {
    assert.equal(isNarrowChart(72 + 270, 3), false);
    assert.equal(isNarrowChart(72 + 269, 3), true);
  });

  it('survives a zero-width canvas and an empty fixture list', () => {
    assert.equal(isNarrowChart(0, 3), true);
    assert.equal(isNarrowChart(1000, 0), false);
  });

  it('reserves room for rotated labels only when narrow', () => {
    assert.equal(chartTopPadding(300, 3), 44);
    assert.equal(chartTopPadding(1000, 3), 20);
  });

  it('follows a resize in both directions', () => {
    const widths = [1000, 327, 1000];
    assert.deepEqual(
      widths.map((w) => chartTopPadding(w, 3)),
      [20, 44, 20],
    );
  });
});

export const COMPETITOR = 'semantic-release';
export const SPEED_FIXTURE = 'mono-medium';
export const SPEED_FIXTURE_SHAPE: FixtureShape = { packages: 50, commits: 500 };

export interface TimedCell {
  readonly median_ms: number;
}

export interface FixtureShape {
  readonly packages: number;
  readonly commits: number;
}

export interface SpeedBenchmark extends FixtureShape {
  readonly competitor: string;
  readonly ferrflowMs: number;
  readonly competitorMs: number;
}

export function selectSpeedBenchmark(
  cells: Readonly<Record<string, TimedCell>>,
  fixture: string,
  shape: FixtureShape,
): SpeedBenchmark | undefined {
  const ours = cells[`${fixture}-ferrflow-binary-release-dry-run`];
  const theirs = cells[`${fixture}-${COMPETITOR}-npm-release-dry-run`];
  if (!ours || !theirs) return undefined;
  const ferrflowMs = Math.round(ours.median_ms);
  const competitorMs = Math.round(theirs.median_ms);
  if (competitorMs <= ferrflowMs) return undefined;
  return { ...shape, competitor: COMPETITOR, ferrflowMs, competitorMs };
}

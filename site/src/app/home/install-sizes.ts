import type { InstallSize } from '../data/benchmarks';

export const SIZE_COMPETITOR = 'release-please';

export type InstallSource = 'binary' | 'npm';

export interface SizeRow {
  readonly tool: string;
  readonly source: InstallSource;
  readonly megabytes: number;
}

function megabytes(size: string | undefined): number | undefined {
  const value = Number.parseFloat(size ?? '');
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function sizeComparison(
  sizes: Readonly<Record<string, InstallSize>>,
): readonly SizeRow[] | undefined {
  const ours = megabytes(sizes['ferrflow']?.binary);
  const theirs = megabytes(sizes[SIZE_COMPETITOR]?.npm);
  if (ours === undefined || theirs === undefined) return undefined;
  return [
    { tool: 'ferrflow', source: 'binary', megabytes: ours },
    { tool: SIZE_COMPETITOR, source: 'npm', megabytes: theirs },
  ];
}

export function formatMb(megabytes: number, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(megabytes)} MB`;
}

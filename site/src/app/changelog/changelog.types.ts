export type ChangelogProduct =
  'ferrflow' | 'ferrvault' | 'ferrtrack' | 'ferrgrowth' | 'ferrfleet' | 'ferrlens' | 'ferrlabs';

export type ChangelogType = 'new' | 'fix' | 'perf' | 'breaking' | 'deprecation' | 'security';

export interface ChangelogAttributes {
  title: string;
  summary: string;
  date: string;
  product: ChangelogProduct;
  type: ChangelogType;
  prLink?: string;
  docsLink?: string;
  draft?: boolean;
}

export function changelogTypeLabels(): Record<ChangelogType, string> {
  return {
    new: $localize`:@@changelog.type.new:New`,
    fix: $localize`:@@changelog.type.fix:Fix`,
    perf: $localize`:@@changelog.type.perf:Performance`,
    breaking: $localize`:@@changelog.type.breaking:Breaking change`,
    deprecation: $localize`:@@changelog.type.deprecation:Deprecation`,
    security: $localize`:@@changelog.type.security:Security`,
  };
}

export const CHANGELOG_PRODUCT: ChangelogProduct = 'ferrflow';

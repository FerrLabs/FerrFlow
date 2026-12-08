import type { DocSection } from '@ferrlabs/ui-ng/docs';

export type SlugsByDir = Readonly<Record<string, readonly string[]>>;

function contentDirs(version: string, lang: string): readonly string[] {
  if (version === 'current') {
    return lang === 'fr' ? ['docs-fr', 'docs-en'] : ['docs-en'];
  }
  return lang === 'fr' ? [`docs-fr-${version}`, `docs-${version}`] : [`docs-${version}`];
}

export function docsDirectory(
  slugsByDir: SlugsByDir,
  version: string,
  lang: string,
  slug: string,
): string {
  const dirs = contentDirs(version, lang);
  return dirs.find((dir) => slugsByDir[dir]?.includes(slug)) ?? dirs[dirs.length - 1];
}

export function availableSlugs(
  slugsByDir: SlugsByDir,
  version: string,
  lang: string,
): ReadonlySet<string> {
  return new Set(contentDirs(version, lang).flatMap((dir) => slugsByDir[dir] ?? []));
}

export function isDocPage(
  slugsByDir: SlugsByDir,
  version: string,
  lang: string,
  segments: readonly { readonly path: string }[],
): boolean {
  const slug = segments.map((segment) => segment.path).join('/');
  return availableSlugs(slugsByDir, version, lang).has(slug);
}

/**
 * Drops nav entries with no page in this version, and sections left empty by
 * that. Archived versions are frozen snapshots, so they legitimately lack
 * pages documented later: advertising those links produced 404s (three dead
 * links on v2–v4, five on v0–v1).
 *
 * An empty availability set means the constant was not injected, so the nav is
 * returned untouched rather than rendering a docs page with no navigation.
 */
export function navForVersion(
  slugsByDir: SlugsByDir,
  nav: readonly DocSection[],
  version: string,
  lang: string,
): readonly DocSection[] {
  const slugs = availableSlugs(slugsByDir, version, lang);
  if (slugs.size === 0) return nav;

  return nav
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => slugs.has(item.slug)),
    }))
    .filter((section) => section.items.length > 0);
}

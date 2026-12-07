export const LOCALES = ['en', 'fr'] as const;
export const DEFAULT_LOCALE = 'en';

export const PREFIXED_LOCALES = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

export type Locale = (typeof LOCALES)[number];

const ORIGIN = 'https://ferrflow.com';
const CODE_OR_LINK = /(^[ \t]*```[\s\S]*?^[ \t]*```|`[^`\n]*`)|(\]\(|href=")([^)"\s]+)/gm;

export function localizeHref(href: string, locale: string): string {
  if (locale === DEFAULT_LOCALE) return href;
  const local = href.startsWith(`${ORIGIN}/`) ? href.slice(ORIGIN.length) : href;
  if (!local.startsWith('/') || local.startsWith('//')) return href;
  const path = local.split(/[?#]/)[0];
  const isFile = path.slice(path.lastIndexOf('/') + 1).includes('.');
  const isPrefixed = PREFIXED_LOCALES.some(
    (prefix) => path === `/${prefix}` || path.startsWith(`/${prefix}/`),
  );
  return isFile || isPrefixed ? href : `/${locale}${local}`;
}

export function localizeLinks(markdown: string, locale: string): string {
  return markdown.replace(
    CODE_OR_LINK,
    (_, code: string | undefined, opening: string, href: string) =>
      code ?? `${opening}${localizeHref(href, locale)}`,
  );
}

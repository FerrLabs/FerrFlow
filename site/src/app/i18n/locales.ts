export const LOCALES = ['en', 'fr'] as const;
export const DEFAULT_LOCALE = 'en';

export const PREFIXED_LOCALES = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

export type Locale = (typeof LOCALES)[number];

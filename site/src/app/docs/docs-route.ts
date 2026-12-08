import type { CanMatchFn } from '@angular/router';
import { injectLocale } from '@analogjs/router/tokens';
import { DEFAULT_LOCALE } from '../i18n/locales';
import { isDocPath } from './docs-availability';

export const docPageExists =
  (version: string): CanMatchFn =>
  (_route, segments) =>
    isDocPath(version, injectLocale() ?? DEFAULT_LOCALE, segments);

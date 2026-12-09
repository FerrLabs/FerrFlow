import {
  ApplicationConfig,
  ErrorHandler,
  LOCALE_ID,
  inject,
  provideZonelessChangeDetection,
} from '@angular/core';
import { loadTranslations } from '@angular/localize';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideClientHydration, withI18nSupport } from '@angular/platform-browser';
import { ROUTES, Route } from '@angular/router';
import { provideContent, withMarkdownRenderer } from '@analogjs/content';
import { provideFileRouter, withExtraRoutes } from '@analogjs/router';
import { provideI18n } from '@analogjs/router/i18n';
import { injectLocale } from '@analogjs/router/tokens';
import { provideSiteChrome } from '@ferrlabs/ui-ng';
import { DEFAULT_LOCALE, LOCALES, PREFIXED_LOCALES } from './i18n/locales';
import { ferrflowChrome } from './site-chrome';
import { TelemetryErrorHandler } from '@ferrlabs/telemetry/angular';

const changelogPostRoute: Route = {
  path: 'changelog/:slug',
  loadComponent: () => import('./pages/changelog/[slug].page'),
};

const localePaths: ReadonlySet<string | undefined> = new Set(PREFIXED_LOCALES);

const isLocaleRoute = (route: Route): boolean => localePaths.has(route.path);

const localizedRoutes: Route[] = PREFIXED_LOCALES.map((locale) => ({
  path: locale,
  loadChildren: () => {
    const siteRoutes = inject(ROUTES)
      .flat()
      .filter((route) => !isLocaleRoute(route));
    return [changelogPostRoute, ...siteRoutes.filter((route) => route !== changelogPostRoute)];
  },
}));

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: ErrorHandler, useClass: TelemetryErrorHandler },
    provideZonelessChangeDetection(),
    provideFileRouter(withExtraRoutes([...localizedRoutes, changelogPostRoute])),
    provideClientHydration(withI18nSupport()),
    provideHttpClient(withFetch()),
    provideContent(withMarkdownRenderer()),
    provideI18n({
      defaultLocale: DEFAULT_LOCALE,
      locales: [...LOCALES],
      loader: async (locale) => {
        loadTranslations((await import(`../i18n/${locale}.json`)).default);
        return {};
      },
    }),
    { provide: LOCALE_ID, useFactory: () => injectLocale() ?? 'en' },
    provideSiteChrome(ferrflowChrome),
  ],
};

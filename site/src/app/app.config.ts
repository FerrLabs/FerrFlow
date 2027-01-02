import { ApplicationConfig, ErrorHandler, provideZonelessChangeDetection } from '@angular/core';
import { LocationStrategy, TrailingSlashPathLocationStrategy } from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideClientHydration } from '@angular/platform-browser';
import { Route } from '@angular/router';
import { provideContent, withMarkdownRenderer } from '@analogjs/content';
import { createRoutes, Files, provideFileRouter, withExtraRoutes } from '@analogjs/router';
import { siteLocaleRoutes } from '@ferrlabs/ui-ng/site-locale';
import { providePageImage } from './og/page-image';
import { ferrflowChrome } from './site-chrome';
import { TelemetryErrorHandler } from '@ferrlabs/telemetry/angular';

const changelogPostRoute: Route = {
  path: 'changelog/:slug',
  loadComponent: () => import('./pages/changelog/[slug].page'),
};

const pageRoutes = [
  changelogPostRoute,
  ...createRoutes(import.meta.glob('/src/app/pages/**/*.page.ts') as Files),
];

const localeTrees = siteLocaleRoutes({
  chrome: ferrflowChrome,
  translations: { fr: () => import('../i18n/fr.json').then((file) => file.default) },
  children: pageRoutes,
});

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: ErrorHandler, useClass: TelemetryErrorHandler },
    provideZonelessChangeDetection(),
    { provide: LocationStrategy, useClass: TrailingSlashPathLocationStrategy },
    provideFileRouter(withExtraRoutes(localeTrees)),
    provideClientHydration(),
    providePageImage(),
    provideHttpClient(withFetch()),
    provideContent(withMarkdownRenderer()),
  ],
};

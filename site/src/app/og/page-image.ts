import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  EnvironmentProviders,
  inject,
  PLATFORM_ID,
  provideEnvironmentInitializer,
} from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { pageImageUrl } from '../../og/og-pages';

function isNotFound(route: ActivatedRouteSnapshot): boolean {
  return (
    route.routeConfig?.path === '**' || (route.firstChild !== null && isNotFound(route.firstChild))
  );
}

function followCanonical(): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  const router = inject(Router);
  const document = inject(DOCUMENT);
  const meta = inject(Meta);

  const observer = new MutationObserver(() => {
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const content = pageImageUrl(canonical?.href, isNotFound(router.routerState.snapshot.root));
    meta.updateTag({ property: 'og:image', content });
    meta.updateTag({ name: 'twitter:image', content });
  });
  observer.observe(document.head, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['href'],
  });
  inject(DestroyRef).onDestroy(() => observer.disconnect());
}

export function providePageImage(): EnvironmentProviders {
  return provideEnvironmentInitializer(followCanonical);
}

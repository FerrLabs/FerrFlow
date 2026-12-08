import { inject, Injector, runInInjectionContext, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ContentFile, injectContent } from '@analogjs/content';
import { injectLocale } from '@analogjs/router/tokens';
import { map, switchMap } from 'rxjs';
import { DEFAULT_LOCALE, localizeLinks } from '../i18n/locales';
import { docsDirectory } from './docs-availability';

export interface DocAttributes {
  readonly title: string;
  readonly description: string;
}

export function injectDocContent(
  version: string,
): Signal<ContentFile<DocAttributes | Record<string, never>> | undefined> {
  const injector = inject(Injector);
  const locale = injectLocale() ?? DEFAULT_LOCALE;

  return toSignal(
    inject(ActivatedRoute).paramMap.pipe(
      switchMap((params) =>
        runInInjectionContext(injector, () =>
          injectContent<DocAttributes>({
            param: 'slug',
            subdirectory: docsDirectory(version, locale, params.get('slug') ?? ''),
          }),
        ),
      ),
      map((file) =>
        typeof file.content === 'string'
          ? { ...file, content: localizeLinks(file.content, locale) }
          : file,
      ),
    ),
  );
}

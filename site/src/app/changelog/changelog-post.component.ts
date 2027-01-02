import { ChangeDetectionStrategy, Component, computed, inject, LOCALE_ID } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { injectContent, MarkdownComponent } from '@analogjs/content';
import { SiteShellComponent, resolveLocale, withLocaleBase } from '@ferrlabs/ui-ng';
import { localizeHref, localizeLinks } from '../i18n/locales';
import { ChangelogAttributes, changelogTypeLabels } from './changelog.types';
import { stripInlineCode } from './inline-code';
import { InlineCodeComponent } from './inline-code.component';

@Component({
  selector: 'flr-changelog-post',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteShellComponent, MarkdownComponent, InlineCodeComponent],
  templateUrl: './changelog-post.component.html',
  styleUrl: './changelog-post.component.css',
})
export class ChangelogPostComponent {
  private readonly locale = resolveLocale(inject(LOCALE_ID));
  private readonly dateLocale = this.locale === 'fr' ? 'fr-FR' : 'en-US';
  private readonly typeLabels = changelogTypeLabels();
  private readonly titleSuffix = $localize`:@@changelog.titleSuffix:| FerrFlow Changelog`;

  protected readonly post = toSignal(
    injectContent<ChangelogAttributes>({ param: 'slug', subdirectory: 'changelog' }),
  );

  protected readonly content = computed(() => {
    const content = this.post()?.content ?? '';
    return typeof content === 'string' ? localizeLinks(content, this.locale) : content;
  });

  protected readonly docsHref = computed(() => {
    const docsLink = this.post()?.attributes.docsLink;
    return docsLink ? localizeHref(docsLink, this.locale) : undefined;
  });

  protected readonly readDocsLabel = $localize`:@@changelog.readDocs:Read the docs`;
  protected readonly pullRequestLabel = $localize`:@@changelog.seePR:See the pull request`;
  protected readonly backLabel = $localize`:@@changelog.back:Back to changelog`;
  protected readonly backHref = withLocaleBase(this.locale, '/changelog/');

  protected metaTitle(title: string): string {
    return `${stripInlineCode(title)} ${this.titleSuffix}`;
  }
  protected plain(text: string): string {
    return stripInlineCode(text);
  }
  protected typeLabel(type: ChangelogAttributes['type']): string {
    return this.typeLabels[type];
  }
  protected iso(date: string): string {
    return new Date(date).toISOString();
  }
  protected dateFmt(date: string): string {
    return new Date(date).toLocaleDateString(this.dateLocale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
}

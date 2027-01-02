import { ChangeDetectionStrategy, Component, computed, inject, LOCALE_ID } from '@angular/core';
import { injectContentFiles } from '@analogjs/content';
import { SiteShellComponent, resolveLocale, withLocaleBase } from '@ferrlabs/ui-ng';
import { ChangelogAttributes, CHANGELOG_PRODUCT, changelogTypeLabels } from './changelog.types';
import { InlineCodeComponent } from './inline-code.component';

interface Entry {
  readonly slug: string;
  readonly href: string;
  readonly date: Date;
  readonly attributes: ChangelogAttributes;
}
interface MonthGroup {
  readonly key: string;
  readonly label: string;
  readonly entries: readonly Entry[];
}

function capitalize(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

@Component({
  selector: 'flr-changelog-index',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteShellComponent, InlineCodeComponent],
  templateUrl: './changelog-index.component.html',
  styleUrl: './changelog-index.component.css',
})
export class ChangelogIndexComponent {
  private readonly locale = resolveLocale(inject(LOCALE_ID));
  private readonly dateLocale = this.locale === 'fr' ? 'fr-FR' : 'en-US';
  private readonly typeLabels = changelogTypeLabels();

  protected readonly metaTitle = $localize`:@@changelog.metaTitle:Changelog, FerrFlow`;
  protected readonly metaDesc = $localize`:@@changelog.metaDesc:Every feature, fix and improvement to FerrFlow, the versioning CLI and the site around it.`;
  protected readonly heading = $localize`:@@changelog.title:Changelog`;
  protected readonly intro = $localize`:@@changelog.intro:Every feature, fix and improvement to FerrFlow, the versioning CLI and the site around it.`;
  protected readonly rssLabel = $localize`:@@changelog.rss:RSS feed`;
  protected readonly rssHref = withLocaleBase(this.locale, '/changelog/rss.xml');

  private readonly files = injectContentFiles<ChangelogAttributes>(
    (file) => !file.attributes.draft && file.attributes.product === CHANGELOG_PRODUCT,
  );

  private readonly base = withLocaleBase(this.locale, '/changelog');

  private readonly entries = computed<Entry[]>(() => {
    const base = this.base;
    return this.files
      .map((file) => ({
        slug: file.slug,
        href: `${base}/${file.slug}/`,
        date: new Date(file.attributes.date),
        attributes: file.attributes,
      }))
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  });

  protected readonly groups = computed<MonthGroup[]>(() => {
    const locale = this.dateLocale;
    const groups: MonthGroup[] = [];
    for (const entry of this.entries()) {
      const key = `${entry.date.getFullYear()}-${String(entry.date.getMonth() + 1).padStart(2, '0')}`;
      let group = groups.find((g) => g.key === key) as
        { key: string; label: string; entries: Entry[] } | undefined;
      if (!group) {
        group = {
          key,
          label: capitalize(
            entry.date.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
            locale,
          ),
          entries: [],
        };
        groups.push(group);
      }
      group.entries.push(entry);
    }
    return groups;
  });

  protected typeLabel(type: ChangelogAttributes['type']): string {
    return this.typeLabels[type];
  }
  protected dateShort(date: Date): string {
    return date.toLocaleDateString(this.dateLocale, { month: 'short', day: 'numeric' });
  }
}

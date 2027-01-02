import { ChangeDetectionStrategy, Component, inject, LOCALE_ID } from '@angular/core';
import { resolveLocale, SiteShellComponent, withLocaleBase } from '@ferrlabs/ui-ng';

@Component({
  selector: 'flr-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteShellComponent],
  template: `
    <flr-site-shell [title]="title" [description]="description">
      <section class="error-page">
        <h1>{{ heading }}</h1>
        <p class="lede">{{ lede }}</p>
        <ul class="links">
          <li>
            <a [href]="homeHref">{{ backLabel }}</a>
          </li>
          <li>
            <a [href]="docsHref">{{ docsLabel }}</a>
          </li>
          <li>
            <a href="https://github.com/FerrLabs/FerrFlow/releases">{{ releasesLabel }}</a>
          </li>
        </ul>
      </section>
    </flr-site-shell>
  `,
  styles: `
    .error-page {
      max-width: 560px;
      margin: 0 auto;
      padding: 96px 24px;
      text-align: center;
      color: var(--paper-ink-2);
    }
    h1 {
      font-size: clamp(32px, 5vw, 48px);
      font-weight: 600;
      letter-spacing: -0.025em;
      color: var(--paper-ink);
      margin: 0 0 16px;
      line-height: 1.05;
    }
    .lede {
      font-size: 16px;
      margin: 0 0 32px;
    }
    .links {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .links a {
      color: var(--paper-ink);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  `,
})
export default class NotFoundPage {
  private readonly locale = resolveLocale(inject(LOCALE_ID));

  protected readonly homeHref = withLocaleBase(this.locale, '/');
  protected readonly docsHref = withLocaleBase(this.locale, '/docs/introduction/');
  protected readonly heading = $localize`:@@notfound.heading:Page not found`;
  protected readonly lede = $localize`:@@notfound.lede:The route you tried doesn't exist on ferrflow.com.`;
  protected readonly backLabel = $localize`:@@notfound.back:Back to ferrflow.com`;
  protected readonly docsLabel = $localize`:@@notfound.docs:Read the docs`;
  protected readonly releasesLabel = $localize`:@@notfound.releases:Latest releases`;
  protected readonly title = $localize`:@@notfound.metaTitle:404: FerrFlow`;
  protected readonly description = $localize`:@@notfound.metaDescription:This page doesn't exist.`;
}

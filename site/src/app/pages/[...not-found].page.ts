import { ChangeDetectionStrategy, Component, inject, LOCALE_ID } from '@angular/core';
import { resolveLocale, SiteShellComponent, withLocaleBase } from '@ferrlabs/ui-ng';

@Component({
  selector: 'flr-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteShellComponent],
  template: `
    <flr-site-shell [title]="title" [description]="description">
      <section class="error-page">
        <h1 i18n="@@notfound.heading">Page not found</h1>
        <p class="lede" i18n="@@notfound.lede">
          The route you tried doesn't exist on ferrflow.com.
        </p>
        <ul class="links">
          <li><a [href]="homeHref" i18n="@@notfound.back">Back to ferrflow.com</a></li>
          <li><a [href]="docsHref" i18n="@@notfound.docs">Read the docs</a></li>
          <li>
            <a href="https://github.com/FerrLabs/FerrFlow/releases" i18n="@@notfound.releases"
              >Latest releases</a
            >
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
  protected readonly title = $localize`:@@notfound.metaTitle:404: FerrFlow`;
  protected readonly description = $localize`:@@notfound.metaDescription:This page doesn't exist.`;
}

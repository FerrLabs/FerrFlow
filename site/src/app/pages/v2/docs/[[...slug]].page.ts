import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MarkdownComponent } from '@analogjs/content';
import type { RouteMeta } from '@analogjs/router';
import { injectDocContent } from '../../../docs/doc-content';
import { DocsPageComponent } from '../../../docs/docs-page.component';
import { docPageExists } from '../../../docs/docs-route';

export const routeMeta: RouteMeta = { canMatch: [docPageExists('v2')] };

@Component({
  selector: 'flr-docs-page-en-v2',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DocsPageComponent, MarkdownComponent],
  template: `
    @if (post(); as post) {
      <flr-docs-page
        version="v2"
        [slug]="post.slug"
        [title]="post.attributes.title"
        [description]="post.attributes.description"
      >
        <analog-markdown [content]="post.content ?? ''" />
      </flr-docs-page>
    }
  `,
})
export default class DocsPageEnV2 {
  protected readonly post = injectDocContent('v2');
}

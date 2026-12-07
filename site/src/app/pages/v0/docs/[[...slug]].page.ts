import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MarkdownComponent } from '@analogjs/content';
import { injectDocContent } from '../../../docs/doc-content';
import { DocsPageComponent } from '../../../docs/docs-page.component';

@Component({
  selector: 'flr-docs-page-en-v0',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DocsPageComponent, MarkdownComponent],
  template: `
    @if (post(); as post) {
      <flr-docs-page
        version="v0"
        [slug]="post.slug"
        [title]="post.attributes.title"
        [description]="post.attributes.description"
      >
        <analog-markdown [content]="post.content ?? ''" />
      </flr-docs-page>
    }
  `,
})
export default class DocsPageEnV0 {
  protected readonly post = injectDocContent('v0');
}

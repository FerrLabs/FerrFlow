import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { splitInlineCode } from './inline-code';

@Component({
  selector: 'flr-inline-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inline-code.component.html',
  styleUrl: './inline-code.component.css',
})
export class InlineCodeComponent {
  readonly text = input.required<string>();

  protected readonly segments = computed(() => splitInlineCode(this.text()));
}

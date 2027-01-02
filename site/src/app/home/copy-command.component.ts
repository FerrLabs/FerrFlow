import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { CopyIconComponent } from '@ferrlabs/ui-ng';

const RESET_MS = 2000;

type CopyStatus = 'idle' | 'copied' | 'failed';

@Component({
  selector: 'flr-copy-command',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopyIconComponent],
  templateUrl: './copy-command.component.html',
  styleUrl: './copy-command.component.css',
})
export class CopyCommandComponent {
  readonly command = input.required<string>();
  readonly prompt = input(true);

  protected readonly status = signal<CopyStatus>('idle');
  protected readonly labels: Record<CopyStatus, string> = {
    idle: $localize`:@@copy.action:Copy command`,
    copied: $localize`:@@copy.done:Copied`,
    failed: $localize`:@@copy.failed:Copy failed`,
  };
  protected readonly announcements = {
    copied: $localize`:@@copy.announce:Command copied to the clipboard`,
    failed: $localize`:@@copy.failedAnnounce:Could not copy the command, select it instead`,
  };
  private readonly document = inject(DOCUMENT);
  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
  }

  protected async copy(): Promise<void> {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    if (!clipboard) {
      this.show('failed');
      return;
    }
    try {
      await clipboard.writeText(this.command());
      this.show('copied');
    } catch {
      this.show('failed');
    }
  }

  private show(status: CopyStatus): void {
    this.status.set(status);
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.status.set('idle'), RESET_MS);
  }
}

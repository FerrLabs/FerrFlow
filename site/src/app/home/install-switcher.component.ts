import { ChangeDetectionStrategy, Component, inject, LOCALE_ID, signal } from '@angular/core';
import { resolveLocale, TabComponent, TabsComponent, withLocaleBase } from '@ferrlabs/ui-ng';
import { ACTION_MAJOR } from './action-version';
import { CopyCommandComponent } from './copy-command.component';

interface InstallMethod {
  readonly id: string;
  readonly label: string;
  readonly command: string;
  readonly prompt: boolean;
}

@Component({
  selector: 'flr-install-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopyCommandComponent, TabsComponent, TabComponent],
  templateUrl: './install-switcher.component.html',
  styleUrls: ['./home-link.css', './install-switcher.component.css'],
})
export class InstallSwitcherComponent {
  protected readonly tabsLabel = $localize`:@@install.tabsLabel:Install method`;
  protected readonly allMethodsLabel = $localize`:@@home.install.all:See all install methods`;
  protected readonly installDocsHref = withLocaleBase(
    resolveLocale(inject(LOCALE_ID)),
    '/docs/installation/',
  );

  protected readonly methods: readonly InstallMethod[] = [
    { id: 'cargo', label: 'Cargo', command: 'cargo install ferrflow', prompt: true },
    { id: 'npm', label: 'npm', command: 'npm install -D ferrflow', prompt: true },
    {
      id: 'docker',
      label: 'Docker',
      command: 'docker run --rm -v $(pwd):/repo ghcr.io/ferrlabs/ferrflow:latest check',
      prompt: true,
    },
    {
      id: 'action',
      label: 'GitHub Actions',
      command: `- uses: FerrLabs/FerrFlow@${ACTION_MAJOR}\n  env:\n    GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}`,
      prompt: false,
    },
  ];

  protected readonly selected = signal('cargo');

  protected select(id: string): void {
    this.selected.set(id);
  }
}

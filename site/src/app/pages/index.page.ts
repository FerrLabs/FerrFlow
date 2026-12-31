import { ChangeDetectionStrategy, Component, inject, LOCALE_ID } from '@angular/core';
import { LandingComponent, resolveLocale, SiteShellComponent } from '@ferrlabs/ui-ng';
import { benchmarks } from '../data/benchmarks';
import { VERSION_FORMAT_COUNT } from '../data/version-formats';
import { homeContent } from '../home/home.content';
import { InstallSwitcherComponent } from '../home/install-switcher.component';
import { speedBenchmark } from '../home/speed-benchmark';
import { SpeedRaceComponent } from '../home/speed-race.component';

const DEFAULT_RUNS = 30;

@Component({
  selector: 'flr-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteShellComponent, LandingComponent, SpeedRaceComponent, InstallSwitcherComponent],
  templateUrl: './index.page.html',
})
export default class HomePage {
  protected readonly speed = speedBenchmark();
  protected readonly runs = benchmarks.runs ?? DEFAULT_RUNS;
  protected readonly content = homeContent(resolveLocale(inject(LOCALE_ID)), this.speed);
  protected readonly title = $localize`:@@meta.title:FerrFlow: Universal semantic versioning CLI`;
  protected readonly description = $localize`:@@meta.description:FerrFlow is an open-source CLI that bumps versions, generates changelogs, and ships releases, across ${VERSION_FORMAT_COUNT}:COUNT: version file formats, monorepos, and CI. One Rust binary, driven by your commit history.`;
}

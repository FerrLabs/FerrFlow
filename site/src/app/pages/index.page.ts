import { ChangeDetectionStrategy, Component, inject, LOCALE_ID } from '@angular/core';
import { LandingComponent, resolveLocale, SiteShellComponent } from '@ferrlabs/ui-ng';
import { benchmarks } from '../data/benchmarks';
import { VERSION_FORMAT_COUNT } from '../data/version-formats';
import { homeContent } from '../home/home.content';
import { sizeComparison } from '../home/install-sizes';
import { InstallSwitcherComponent } from '../home/install-switcher.component';
import { MeasurementsComponent } from '../home/measurements.component';
import { speedBenchmark } from '../home/speed-benchmark';

const DEFAULT_RUNS = 30;

@Component({
  selector: 'flr-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteShellComponent, LandingComponent, MeasurementsComponent, InstallSwitcherComponent],
  templateUrl: './index.page.html',
})
export default class HomePage {
  protected readonly speed = speedBenchmark();
  protected readonly sizes = sizeComparison(benchmarks.install_sizes);
  protected readonly runs = benchmarks.runs ?? DEFAULT_RUNS;
  protected readonly content = homeContent(resolveLocale(inject(LOCALE_ID)));
  protected readonly title = $localize`:@@meta.title:FerrFlow: Universal semantic versioning CLI`;
  protected readonly description = $localize`:@@meta.description:FerrFlow is an open-source CLI that bumps versions, generates changelogs, and ships releases, across ${VERSION_FORMAT_COUNT}:COUNT: version file formats, monorepos, and CI. One Rust binary, driven by your commit history.`;
}

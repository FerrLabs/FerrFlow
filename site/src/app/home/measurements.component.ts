import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';
import { resolveLocale } from '@ferrlabs/ui-ng';
import { formatMb, type InstallSource, type SizeRow } from './install-sizes';
import { SpeedRaceComponent } from './speed-race.component';
import type { SpeedBenchmark } from './speed-selection';

@Component({
  selector: 'flr-measurements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SpeedRaceComponent],
  templateUrl: './measurements.component.html',
  styleUrl: './measurements.component.css',
})
export class MeasurementsComponent {
  readonly speed = input<SpeedBenchmark>();
  readonly runs = input.required<number>();
  readonly sizes = input<readonly SizeRow[]>();

  private readonly locale = resolveLocale(inject(LOCALE_ID));
  private readonly sources: Readonly<Record<InstallSource, string>> = {
    binary: $localize`:@@home.measures.size.binary:native binary`,
    npm: $localize`:@@home.measures.size.npm:npm package`,
  };

  protected readonly sizeRows = computed(() =>
    this.sizes()?.map((row) => ({
      tool: row.tool,
      source: this.sources[row.source],
      size: formatMb(row.megabytes, this.locale),
    })),
  );
}

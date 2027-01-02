import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SegmentedComponent } from '@ferrlabs/ui-ng';
import { Chart, registerables, type ChartDataset, type Plugin } from 'chart.js';
import { CODE, END_CODE, richText } from '../i18n/rich-text';
import { chartTopPadding, formatMs, isNarrowChart } from './perf-series';

export interface PerfChartConfig {
  readonly data: Record<string, Record<string, Record<string, number>>>;
  readonly startup: Record<string, Record<string, Record<string, number>>>;
  readonly fixtures: readonly string[];
  readonly commands: readonly string[];
  readonly tools: readonly string[];
  readonly fixtureShort: Record<string, string>;
  readonly commandLabels: Record<string, string>;
  readonly defaultCmd: string;
  readonly runs: number;
}

const OURS = 'ferrflow';

@Component({
  selector: 'flr-perf-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SegmentedComponent],
  templateUrl: './perf-chart.component.html',
  styleUrl: './perf-chart.component.css',
})
export class PerfChartComponent {
  readonly config = input.required<PerfChartConfig>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly platformId = inject(PLATFORM_ID);
  private chart: Chart | null = null;

  protected readonly commandLabel = $localize`:@@perf.chart.commandLabel:Command`;
  protected readonly caption = $localize`:@@perf.chart.ariaLabel:Grouped bar chart of median latency per fixture per tool, linear scale`;
  protected readonly note = computed(() => {
    const runs = this.config().runs;
    return richText(
      this.isSplit()
        ? $localize`:@@perf.chart.noteSplit:Median of ${runs}:INTERPOLATION: hyperfine runs, linear scale, cold cache, FerrFlow pinned to ${CODE}:START_TAG_CODE:--jobs 1${END_CODE}:CLOSE_TAG_CODE:, lower is better. The pale segment at the foot of each bar is that tool's startup (process spawn, runtime boot, module loading) measured against a one-package one-commit floor fixture; the coloured segment above it is the work. The total is what you wait for; the split is where it goes.`
        : $localize`:@@perf.chart.note:Median of ${runs}:INTERPOLATION: hyperfine runs, linear scale, cold cache, FerrFlow pinned to ${CODE}:START_TAG_CODE:--jobs 1${END_CODE}:CLOSE_TAG_CODE:, lower is better`,
    );
  });

  protected readonly activeCmd = signal('');
  protected readonly commandOptions = computed(() =>
    this.config().commands.map((value) => ({
      value,
      label: this.config().commandLabels[value] ?? value,
    })),
  );

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      Chart.register(...registerables);
      this.activeCmd.set(this.config().defaultCmd);
      this.build();
    });
  }

  protected colorVar(tool: string): string {
    return `var(--perf-tool-${tool}, var(--perf-tool-other))`;
  }

  private token(name: string): string {
    return getComputedStyle(this.canvas().nativeElement).getPropertyValue(name).trim();
  }

  private colorFor(tool: string): string {
    return this.token(`--perf-tool-${tool}`) || this.token('--perf-tool-other');
  }

  protected selectCmd(cmd: string): void {
    this.activeCmd.set(cmd);
    if (this.chart) {
      this.chart.data.datasets = this.datasets();
      this.chart.update();
    }
  }

  private isSplit(): boolean {
    return Object.values(this.config().startup).some((byCmd) =>
      Object.values(byCmd).some((byTool) => Object.keys(byTool).length > 0),
    );
  }

  private total(fixture: string, tool: string): number | null {
    return this.config().data[fixture]?.[this.activeCmd()]?.[tool] ?? null;
  }

  private startupOf(fixture: string, tool: string): number | null {
    return this.config().startup[fixture]?.[this.activeCmd()]?.[tool] ?? null;
  }

  private datasets(): ChartDataset<'bar', (number | null)[]>[] {
    const cfg = this.config();
    if (!this.isSplit()) {
      return cfg.tools.map((tool) => ({
        label: tool,
        data: cfg.fixtures.map((f) => this.total(f, tool)),
        backgroundColor: this.colorFor(tool),
        borderRadius: 3,
      }));
    }
    // Two datasets per tool sharing one stack id: Chart.js then draws one bar
    // per tool split in two, rather than stacking every tool into one column.
    return cfg.tools.flatMap((tool) => [
      {
        label: `${tool}, startup`,
        data: cfg.fixtures.map((f) => this.startupOf(f, tool)),
        backgroundColor: this.token('--perf-startup'),
        stack: tool,
      },
      {
        label: tool,
        data: cfg.fixtures.map((f) => {
          const total = this.total(f, tool);
          if (total == null) return null;
          const startup = this.startupOf(f, tool);
          return startup == null ? total : Math.max(total - startup, 0);
        }),
        backgroundColor: this.colorFor(tool),
        stack: tool,
        borderRadius: 3,
      },
    ]);
  }

  private build(): void {
    const cfg = this.config();
    const labelColor = this.token('--perf-label');
    const axisColor = this.token('--perf-axis');
    const gridColor = this.token('--perf-grid');

    // The label above ferrflow's bar reads the total, not the top segment: once
    // the bar is split, dataset 'ferrflow' carries work only.
    const totals = () => cfg.fixtures.map((f) => this.total(f, OURS));
    const ffLabels: Plugin<'bar'> = {
      id: 'ffLabels',
      afterDatasetsDraw(chart) {
        const di = chart.data.datasets.findIndex((d) => d.label === OURS);
        if (di < 0) return;
        const meta = chart.getDatasetMeta(di);
        const values = totals();
        const c = chart.ctx;
        c.save();
        c.fillStyle = labelColor;
        c.font = `500 11px ${getComputedStyle(document.body).fontFamily}`;
        const narrow = isNarrowChart(chart.width, values.length);
        c.textAlign = narrow ? 'left' : 'center';
        meta.data.forEach((bar, i) => {
          const v = values[i];
          if (v == null) return;
          if (!narrow) {
            c.fillText(formatMs(v), bar.x, bar.y - 6);
            return;
          }
          let top = bar.y;
          chart.data.datasets.forEach((_, d) => {
            const el = chart.getDatasetMeta(d).data[i];
            if (el && el.y < top) top = el.y;
          });
          c.save();
          c.translate(bar.x + 4, top - 6);
          c.rotate(-Math.PI / 2);
          c.fillText(formatMs(v), 0, 0);
          c.restore();
        });
        c.restore();
      },
    };

    this.chart = new Chart(this.canvas().nativeElement, {
      type: 'bar',
      data: {
        labels: cfg.fixtures.map((f) => cfg.fixtureShort[f] || f),
        datasets: this.datasets(),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: ({ chart }) => ({ top: chartTopPadding(chart.width, cfg.fixtures.length) }),
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: (i) => `${i.dataset.label}: ${formatMs(i.parsed.y)}` },
          },
        },
        scales: {
          y: {
            type: 'linear',
            beginAtZero: true,
            stacked: this.isSplit(),
            ticks: { color: axisColor, callback: (v) => formatMs(Number(v)) },
            grid: { color: gridColor },
            border: { color: gridColor },
          },
          x: {
            ticks: { color: axisColor },
            grid: { display: false },
            border: { color: gridColor },
            stacked: this.isSplit(),
          },
        },
      },
      plugins: [ffLabels],
    });
  }
}

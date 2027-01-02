import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  benchmarks,
  type BenchmarkCell,
  type InstallSize,
  type ParallelCell,
} from '../data/benchmarks';
import { BannerComponent } from '@ferrlabs/ui-ng';
import { PerfChartComponent, type PerfChartConfig } from './perf-chart.component';
import { buildSeries } from './perf-series';
import { performanceContent } from './performance.content';

const KNOWN_TOOLS = [
  'commit-and-tag-version',
  'standard-version',
  'semantic-release',
  'release-please',
  'changesets',
  'ferrflow',
] as const;

const FIXTURE_LABELS: Record<string, string> = {
  single: 'Single package, 100 commits',
  'mono-small': 'Monorepo, 10 packages × 100 commits',
  'mono-medium': 'Monorepo, 50 packages × 500 commits',
  'mono-100-1k': 'Monorepo, 100 packages × 1k commits',
  'mono-50-5k': 'Monorepo, 50 packages × 5k commits',
  'mono-large': 'Monorepo, 200 packages × 10k commits',
  complex: 'Monorepo, dependency graph, 50 packages × 300 commits',
};

const FIXTURE_SHORT: Record<string, string> = {
  single: '1 × 100',
  'mono-small': '10 × 100',
  'mono-medium': '50 × 500',
  'mono-100-1k': '100 × 1k',
  'mono-50-5k': '50 × 5k',
  'mono-large': '200 × 10k',
  complex: '50 × 300, graph',
};

const COMMAND_LABELS: Record<string, string> = {
  check: 'check',
  'release-dry-run': 'release --dry-run',
  tag: 'tag',
  validate: 'validate',
  version: 'version',
};

const PREFERRED_METHOD: Record<string, string> = { ferrflow: 'binary' };
const PARALLEL_CMD = 'release-dry-run';
const CACHED_CMD = 'check';
const DEFAULT_WARMUP = 3;
const DEFAULT_RUNS = 30;

interface ParsedKey {
  readonly fixture: string;
  readonly tool: string;
  readonly method: string;
  readonly cmd: string;
}

function parseKey(key: string): ParsedKey | null {
  for (const tool of KNOWN_TOOLS) {
    const marker = `-${tool}-`;
    const idx = key.indexOf(marker);
    if (idx < 0) continue;
    const fixture = key.slice(0, idx);
    const rest = key.slice(idx + marker.length);
    const [method, ...cmdParts] = rest.split('-');
    return { fixture, tool, method, cmd: cmdParts.join('-') };
  }
  return null;
}

const preferredMethod = (tool: string) => PREFERRED_METHOD[tool] ?? 'npm';

interface Grid {
  readonly cells: Record<string, BenchmarkCell>;
  readonly fixtures: readonly string[];
  readonly tools: readonly string[];
  readonly commands: readonly string[];
}

function buildGrid(): Grid {
  const data = benchmarks.benchmarks;
  const fixtures = new Set<string>();
  const tools = new Set<string>();
  const commands = new Set<string>();
  const comparableCommands = new Set<string>();
  const cells: Record<string, BenchmarkCell> = {};

  for (const [key, cell] of Object.entries(data)) {
    const p = parseKey(key);
    if (!p) continue;
    if (p.method !== preferredMethod(p.tool)) continue;
    fixtures.add(p.fixture);
    tools.add(p.tool);
    if (p.cmd) {
      commands.add(p.cmd);
      if (p.tool !== 'ferrflow') comparableCommands.add(p.cmd);
    }
    cells[`${p.fixture}|${p.tool}|${p.cmd}`] = cell;
  }

  const fixtureOrder = Object.keys(FIXTURE_LABELS);
  const orderedFixtures = Array.from(fixtures).sort(
    (a, b) => fixtureOrder.indexOf(a) - fixtureOrder.indexOf(b),
  );
  const orderedTools = Array.from(tools).sort((a, b) => {
    if (a === 'ferrflow') return -1;
    if (b === 'ferrflow') return 1;
    return a.localeCompare(b);
  });
  const orderedCommands = Array.from(commands)
    .filter((c) => comparableCommands.has(c))
    .sort((a, b) => a.localeCompare(b));

  return { cells, fixtures: orderedFixtures, tools: orderedTools, commands: orderedCommands };
}

interface ParallelRow {
  readonly fixture: string;
  readonly single: BenchmarkCell;
  readonly parallel: ParallelCell;
}

interface CachedRow {
  readonly fixture: string;
  readonly cold: BenchmarkCell;
  readonly warm: ParallelCell;
}

interface InstallRow {
  readonly tool: string;
  readonly npm: string;
  readonly binary: string;
  readonly isOurs: boolean;
}

interface SrTableRow {
  readonly tool: string;
  readonly cells: readonly string[];
}

@Component({
  selector: 'flr-performance',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BannerComponent, NgTemplateOutlet, PerfChartComponent],
  templateUrl: './performance.component.html',
  styleUrl: './performance.component.css',
})
export class PerformanceComponent {
  private readonly notAvailable = $localize`:@@perf.notAvailable:n/a`;

  protected readonly versionLabel = benchmarks.ferrflow_version.replace('ferrflow ', 'v');
  protected readonly binarySize = benchmarks.ferrflow_binary_size_mb;
  protected readonly updated = new Date(benchmarks.timestamp).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  protected readonly grid = computed(buildGrid);

  protected readonly hasCompetitors = computed(() => this.grid().tools.length > 1);

  protected readonly defaultCmd = computed(() => {
    const cmds = this.grid().commands;
    return cmds.includes('check') ? 'check' : (cmds[0] ?? 'check');
  });

  protected readonly defaultCmdLabel = computed(() => {
    const c = this.defaultCmd();
    return COMMAND_LABELS[c] ?? c;
  });

  protected readonly chartConfig = computed<PerfChartConfig>(() => {
    const { cells, fixtures, tools, commands } = this.grid();
    const { data, startup } = buildSeries(cells, fixtures, commands, tools);
    return {
      data,
      startup,
      fixtures,
      commands,
      tools,
      fixtureShort: FIXTURE_SHORT,
      commandLabels: COMMAND_LABELS,
      defaultCmd: this.defaultCmd(),
      runs: this.runs(),
    };
  });

  protected readonly hasChart = computed(() => Object.keys(this.chartConfig().data).length > 0);

  protected readonly srTableRows = computed<readonly SrTableRow[]>(() => {
    const { cells, fixtures, tools } = this.grid();
    const cmd = this.defaultCmd();
    return tools.map((tool) => ({
      tool,
      cells: fixtures.map((f) => this.fmt(cells[`${f}|${tool}|${cmd}`])),
    }));
  });

  protected readonly runnerCores = computed(() => benchmarks.runner_cores ?? null);

  protected readonly warmup = computed(() => benchmarks.warmup ?? DEFAULT_WARMUP);
  protected readonly runs = computed(() => benchmarks.runs ?? DEFAULT_RUNS);

  protected readonly parallelRows = computed<readonly ParallelRow[]>(() => {
    const parallelData = benchmarks.ferrflow_parallel ?? {};
    const { cells, fixtures } = this.grid();
    const parseParallelKey = (key: string): { fixture: string; cmd: string } | null => {
      for (const fixture of fixtures) {
        if (key.startsWith(`${fixture}-`)) {
          return { fixture, cmd: key.slice(fixture.length + 1) };
        }
      }
      return null;
    };
    return Object.entries(parallelData)
      .map(([key, cell]): ParallelRow | null => {
        const p = parseParallelKey(key);
        if (p?.cmd !== PARALLEL_CMD) return null;
        const single = cells[`${p.fixture}|ferrflow|${p.cmd}`];
        if (!single) return null;
        return { fixture: p.fixture, single, parallel: cell };
      })
      .filter((r): r is ParallelRow => r !== null)
      .sort((a, b) => fixtures.indexOf(a.fixture) - fixtures.indexOf(b.fixture));
  });

  protected readonly hasParallel = computed(() => {
    const cores = this.runnerCores();
    return this.parallelRows().length > 0 && cores !== null && cores > 1;
  });

  protected readonly cachedRows = computed<readonly CachedRow[]>(() => {
    const cachedData = benchmarks.ferrflow_cached ?? {};
    const { cells, fixtures } = this.grid();
    return fixtures
      .map((fixture): CachedRow | null => {
        const warm = cachedData[`${fixture}-${CACHED_CMD}`];
        const cold = cells[`${fixture}|ferrflow|${CACHED_CMD}`];
        return warm && cold ? { fixture, cold, warm } : null;
      })
      .filter((r): r is CachedRow => r !== null);
  });

  protected readonly hasCached = computed(() => this.cachedRows().length > 0);

  protected readonly installRows = computed<readonly InstallRow[]>(() => {
    const installSizes: Record<string, InstallSize> = benchmarks.install_sizes ?? {};
    return Object.keys(installSizes)
      .sort((a, b) => {
        if (a === 'ferrflow') return -1;
        if (b === 'ferrflow') return 1;
        return a.localeCompare(b);
      })
      .map((tool) => ({
        tool,
        npm: this.fmtSize(installSizes[tool].npm),
        binary: this.fmtSize(installSizes[tool].binary),
        isOurs: tool === 'ferrflow',
      }));
  });

  protected readonly hasInstallSizes = computed(() => this.installRows().length > 0);

  protected readonly text = performanceContent({
    updated: this.updated,
    version: this.versionLabel,
    binarySize: this.binarySize,
    command: this.defaultCmdLabel(),
    warmup: this.warmup(),
    runs: this.runs(),
    cores: this.runnerCores(),
  });

  protected fixtureShort(fixture: string): string {
    return FIXTURE_SHORT[fixture] ?? fixture;
  }

  protected fixtureLabel(fixture: string): string {
    return FIXTURE_LABELS[fixture] ?? fixture;
  }

  protected fmt(cell: { median_ms: number } | undefined): string {
    if (!cell) return this.notAvailable;
    if (cell.median_ms < 1) return `${(cell.median_ms * 1000).toFixed(0)} µs`;
    if (cell.median_ms < 1000) return `${cell.median_ms.toFixed(0)} ms`;
    return `${(cell.median_ms / 1000).toFixed(2)} s`;
  }

  protected fmtSize(v: string | undefined): string {
    if (!v || v === 'N/A') return this.notAvailable;
    return `${v} MB`;
  }

  protected speedup(single: BenchmarkCell, parallel: ParallelCell): string {
    if (parallel.median_ms <= 0) return this.notAvailable;
    return `${(single.median_ms / parallel.median_ms).toFixed(1)}×`;
  }
}

import {
  CODE,
  EM,
  END_CODE,
  END_EM,
  END_LINK,
  END_STRONG,
  LINK,
  richText,
  STRONG,
} from '../i18n/rich-text';

export interface PerformanceFigures {
  readonly updated: string;
  readonly version: string;
  readonly binarySize: string | number;
  readonly command: string;
  readonly warmup: number;
  readonly runs: number;
  readonly cores: number | null;
}

export function performanceContent(figures: PerformanceFigures) {
  const { updated, version, binarySize, command, warmup, runs } = figures;
  const cores = figures.cores ?? '';

  return {
    heading: $localize`:@@perf.h1:How fast is FerrFlow?`,
    lead: richText(
      $localize`:@@perf.lead:Side-by-side comparison against the JavaScript ecosystem release tools, measured with ${LINK}:START_LINK:hyperfine${END_LINK}:CLOSE_LINK: on the same hardware, the same commits, and the same fixtures. Numbers refresh on every FerrFlow release.`,
    ),
    updated: richText(
      $localize`:@@perf.updated:Last update: ${STRONG}:START_TAG_STRONG:${updated}:INTERPOLATION:${END_STRONG}:CLOSE_TAG_STRONG:, ferrflow ${CODE}:START_TAG_CODE:${version}:INTERPOLATION_1:${END_CODE}:CLOSE_TAG_CODE:, binary size ${CODE}:START_TAG_CODE:${binarySize}:INTERPOLATION_2: MB${END_CODE}:CLOSE_TAG_CODE:`,
    ),
    note: richText(
      $localize`:@@perf.note:${STRONG}:START_TAG_STRONG:Heads up.${END_STRONG}:CLOSE_TAG_STRONG: The snapshot below was captured before competitor benchmarks landed in CI. Only FerrFlow rows are shown for now. The next release after ${LINK}:START_LINK:FerrFlow#451${END_LINK}:CLOSE_LINK: will populate the comparison rows automatically.`,
    ),
    srCaption: $localize`:@@perf.srCaption:Median latency, ${command}:INTERPOLATION:`,
    method: {
      title: $localize`:@@perf.method.title:How we measure`,
      hyperfine: richText(
        $localize`:@@perf.method.hyperfine:${STRONG}:START_TAG_STRONG:Hyperfine${END_STRONG}:CLOSE_TAG_STRONG: with ${warmup}:INTERPOLATION: warmup runs and ${runs}:INTERPOLATION_1: timed runs per (fixture × tool × command) cell. Median latency reported.`,
      ),
      coldCache: richText(
        $localize`:@@perf.method.coldCache:${STRONG}:START_TAG_STRONG:Cold cache.${END_STRONG}:CLOSE_TAG_STRONG: FerrFlow memoises its analysis under ${CODE}:START_TAG_CODE:.git/ferrflow-cache${END_CODE}:CLOSE_TAG_CODE:. That cache is dropped before every timed run, so the comparison measures the work itself. None of the other tools has an equivalent to hide behind. The warm numbers are reported separately below.`,
      ),
      rss: richText(
        $localize`:@@perf.method.rss:${STRONG}:START_TAG_STRONG:Peak RSS${END_STRONG}:CLOSE_TAG_STRONG: via ${CODE}:START_TAG_CODE:/usr/bin/time -v${END_CODE}:CLOSE_TAG_CODE: on a single subsequent run.`,
      ),
      fixtures: richText(
        $localize`:@@perf.method.fixtures:${STRONG}:START_TAG_STRONG:Fixtures${END_STRONG}:CLOSE_TAG_STRONG: are generated from ${LINK}:START_LINK:FerrLabs/Fixtures${END_LINK}:CLOSE_LINK: with deterministic conventional-commit history (no flaky inputs). The commit count in each fixture label is the number of commits ${EM}:START_EMPHASISED_TEXT:since the last release tag${END_EM}:CLOSE_EMPHASISED_TEXT:: the exact window FerrFlow walks to compute a bump, not the repository's total history.`,
      ),
      commands: richText(
        $localize`:@@perf.method.commands:${STRONG}:START_TAG_STRONG:All commands${END_STRONG}:CLOSE_TAG_STRONG: are dry-run release planning. Every tool computes the next version and release notes without writing anything: ${CODE}:START_TAG_CODE:ferrflow release --dry-run${END_CODE}:CLOSE_TAG_CODE:, ${CODE}:START_TAG_CODE:semantic-release --dry-run --no-ci${END_CODE}:CLOSE_TAG_CODE:, ${CODE}:START_TAG_CODE:standard-version --dry-run${END_CODE}:CLOSE_TAG_CODE:, ${CODE}:START_TAG_CODE:commit-and-tag-version --dry-run${END_CODE}:CLOSE_TAG_CODE:, etc. The same operation for every tool, so we're comparing the planning cost, not the IO cost of actually mutating files.`,
      ),
      singleThread: richText(
        $localize`:@@perf.method.singleThread:${STRONG}:START_TAG_STRONG:Single-threaded comparison.${END_STRONG}:CLOSE_TAG_STRONG: FerrFlow runs with ${CODE}:START_TAG_CODE:--jobs 1${END_CODE}:CLOSE_TAG_CODE: in the chart above, so it's measured like the single-threaded JS tools. Its real-world parallel numbers are reported separately.`,
      ),
      notLikeForLike: richText(
        $localize`:@@perf.method.notLikeForLike:${STRONG}:START_TAG_STRONG:One row isn't like-for-like, and we'd rather say so than quietly win.${END_STRONG}:CLOSE_TAG_STRONG: changesets plans releases from ${CODE}:START_TAG_CODE:.changeset/*.md${END_CODE}:CLOSE_TAG_CODE: files you write by hand, and never from commits. Six of our seven fixtures give it none, so it reports ${EM}:START_EMPHASISED_TEXT:no packages to be bumped${END_EM}:CLOSE_EMPHASISED_TEXT: and stops. Its time tracks package count, not history: it barely moves across a 100× range of commits, because it isn't reading them. So where we come out ahead, most of the gap is ${CODE}:START_TAG_CODE:npx${END_CODE}:CLOSE_TAG_CODE: and Node startup rather than release planning. Strip the startup out, as the split in the chart above does, and on the largest fixture changesets spends less time working than we do, because it is doing less. Read that row as a difference in job, not a verdict. The ${CODE}:START_TAG_CODE:50 × 300, graph${END_CODE}:CLOSE_TAG_CODE: fixture is the opposite case: there we resolve a 50-package dependency cascade and recover missed releases across the history, while the others emit one bump and have no notion of a dependency graph.`,
      ),
      reproducible: richText(
        $localize`:@@perf.method.reproducible:${STRONG}:START_TAG_STRONG:Reproducible${END_STRONG}:CLOSE_TAG_STRONG:: the full pipeline is in ${LINK}:START_LINK:FerrLabs/Benchmarks${END_LINK}:CLOSE_LINK:; results land as artifacts on every ${CODE}:START_TAG_CODE:main${END_CODE}:CLOSE_TAG_CODE: push and in each release notes.`,
      ),
    },
    parallel: {
      title: $localize`:@@perf.parallel.title:Parallel mode`,
      lead: richText(
        $localize`:@@perf.parallel.lead:The comparison pins FerrFlow to a single thread (${CODE}:START_TAG_CODE:--jobs 1${END_CODE}:CLOSE_TAG_CODE:) so it's apples-to-apples with the single-threaded JS tools. In real CI it is free to use every core, so this table reports what that actually buys. Here's the same ${CODE}:START_TAG_CODE:release --dry-run${END_CODE}:CLOSE_TAG_CODE: on all ${cores}:INTERPOLATION: cores of the benchmark runner.`,
      ),
      fixture: $localize`:@@perf.parallel.thFixture:Fixture`,
      single: $localize`:@@perf.parallel.thSingle:1 thread`,
      cores: $localize`:@@perf.parallel.thCores:${cores}:INTERPOLATION: cores`,
      speedup: $localize`:@@perf.parallel.thSpeedup:Speedup`,
    },
    cache: {
      title: $localize`:@@perf.cache.title:Warm cache`,
      lead: richText(
        $localize`:@@perf.cache.lead:Every number above is measured cold. In practice a repository rarely moves between two ${CODE}:START_TAG_CODE:ferrflow check${END_CODE}:CLOSE_TAG_CODE: calls, so FerrFlow keeps the result of its last analysis in ${CODE}:START_TAG_CODE:.git/ferrflow-cache${END_CODE}:CLOSE_TAG_CODE: and reuses it while ${CODE}:START_TAG_CODE:HEAD${END_CODE}:CLOSE_TAG_CODE:, the tags and the config are unchanged. This is what a second call costs on an unchanged repo. It's a real property of the tool, but it isn't a like-for-like comparison, so it stays out of the chart.`,
      ),
      fixture: $localize`:@@perf.cache.thFixture:Fixture`,
      cold: $localize`:@@perf.cache.thCold:Cold`,
      warm: $localize`:@@perf.cache.thWarm:Cached`,
      speedup: $localize`:@@perf.cache.thSpeedup:Speedup`,
    },
    install: {
      title: $localize`:@@perf.install.title:Install footprint`,
      lead: richText(
        $localize`:@@perf.install.lead:Disk size after install. ${CODE}:START_TAG_CODE:release-please${END_CODE}:CLOSE_TAG_CODE: appears here only: its runtime can't be benched offline (it needs the GitHub API to resolve the latest release), so footprint is the fair comparison we can publish.`,
      ),
      tool: $localize`:@@perf.install.thTool:Tool`,
      npm: $localize`:@@perf.install.thNpm:npm install`,
      binary: $localize`:@@perf.install.thBinary:Native binary`,
    },
    footnote: {
      title: $localize`:@@perf.footnote.title:Why FerrFlow ships smaller numbers`,
      nativeBinary: richText(
        $localize`:@@perf.footnote.nativeBinary:${STRONG}:START_TAG_STRONG:Native binary.${END_STRONG}:CLOSE_TAG_STRONG: No Node.js boot, no npm install, no plugin discovery. A ${CODE}:START_TAG_CODE:ferrflow check${END_CODE}:CLOSE_TAG_CODE: on a 50-package monorepo finishes before ${CODE}:START_TAG_CODE:node --version${END_CODE}:CLOSE_TAG_CODE: would have warmed up.`,
      ),
      gitoxide: richText(
        $localize`:@@perf.footnote.gitoxide:${STRONG}:START_TAG_STRONG:gitoxide in-process.${END_STRONG}:CLOSE_TAG_STRONG: Tag enumeration and commit walking happen via gitoxide in the same process. Competitors shell out to ${CODE}:START_TAG_CODE:git${END_CODE}:CLOSE_TAG_CODE: per call; process-spawn overhead dominates on dense histories.`,
      ),
      singleTool: richText(
        $localize`:@@perf.footnote.singleTool:${STRONG}:START_TAG_STRONG:Single tool, not a plugin tree.${END_STRONG}:CLOSE_TAG_STRONG: semantic-release pulls a chain of analyzers, notes generators, npm publishers and changelog writers, each with its own require() cost. FerrFlow's pipeline is one Rust crate.`,
      ),
    },
    cta: richText(
      $localize`:@@perf.cta:Numbers updating every release. See the ${LINK}:START_LINK:latest release notes${END_LINK}:CLOSE_LINK: for the full table including baseline delta.`,
    ),
  };
}

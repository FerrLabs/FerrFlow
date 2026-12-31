import {
  withLocaleBase,
  type LandingContent,
  type LandingFact,
  type SiteLocale,
} from '@ferrlabs/ui-ng';
import { benchmarks } from '../data/benchmarks';
import { VERSION_FORMAT_COUNT } from '../data/version-formats';
import {
  RELEASE_SAMPLE,
  WHY_SAMPLE,
  GRAPH_SAMPLE,
  COMMIT_SAMPLE,
  WORKFLOW_SAMPLE,
} from './home.samples';
import type { SpeedBenchmark } from './speed-selection';

function speedFact(speed: SpeedBenchmark | undefined, number: Intl.NumberFormat): LandingFact[] {
  if (!speed) return [];
  const { packages, commits } = speed;
  return [
    {
      value: `${number.format(speed.ferrflowMs)} ms`,
      label: $localize`:@@home.proof.speed:for a release dry run on ${packages}:PACKAGES: packages and ${commits}:COMMITS: commits, with the native binary`,
    },
  ];
}

function footprintFact(number: Intl.NumberFormat): LandingFact[] {
  const ours = benchmarks.install_sizes['ferrflow']?.binary;
  const theirs = benchmarks.install_sizes['release-please']?.npm;
  if (!ours || !theirs) return [];
  const theirsMb = number.format(Number.parseFloat(theirs));
  return [
    {
      value: `${number.format(Number.parseFloat(ours))} MB`,
      label: $localize`:@@home.proof.footprint:on disk for the native binary. release-please takes ${theirsMb}:SIZE: MB through npm`,
    },
  ];
}

export function homeContent(locale: SiteLocale, speed: SpeedBenchmark | undefined): LandingContent {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });

  return {
    hero: {
      title: $localize`:@@home.hero.title:Version and release a monorepo from its commit history`,
      lead: $localize`:@@home.hero.lead:Conventional commits in, semantic versions out. FerrFlow reads your git history, bumps versions across your monorepo, writes changelogs, tags, and ships GitHub releases, straight from CI.`,
      primary: {
        label: $localize`:@@home.hero.primary:Install FerrFlow`,
        href: withLocaleBase(locale, '/#install'),
      },
      secondary: {
        label: $localize`:@@home.hero.secondary:Read the docs`,
        href: withLocaleBase(locale, '/docs/introduction/'),
      },
      visual: {
        kind: 'code',
        label: 'ferrflow release',
        lines: RELEASE_SAMPLE,
      },
    },
    proof: {
      label: $localize`:@@home.proof.label:FerrFlow in numbers`,
      facts: [
        ...speedFact(speed, number),
        ...footprintFact(number),
        {
          value: `${VERSION_FORMAT_COUNT}`,
          label: $localize`:@@home.proof.formats:version file formats, from Cargo.toml and package.json to pom.xml and Chart.yaml`,
        },
        {
          value: '0',
          label: $localize`:@@home.proof.plugins:plugins to install. Changelog, tags and releases are built into a single binary`,
        },
      ],
    },
    features: {
      title: $localize`:@@home.features.title:What FerrFlow does`,
      items: [
        {
          title: $localize`:@@home.features.commits.title:Each commit says how far to bump`,
          body: $localize`:@@home.features.commits.body:A fix is a patch and a feat is a minor. A ! after the type or a BREAKING CHANGE footer is a major. Commits such as docs or chore release nothing. Run ferrflow why on a package to see the commits it counted and the version they add up to.`,
          visual: {
            kind: 'code',
            label: 'ferrflow why engine',
            lines: WHY_SAMPLE,
          },
        },
        {
          title: $localize`:@@home.features.monorepo.title:One repository, one version per package`,
          body: $localize`:@@home.features.monorepo.body:In a monorepo each package has its own version, changelog and tag, such as engine@v2.5.0. Only the packages whose files changed are released. Declare that gateway depends on engine, and a release of engine takes gateway with it, in the right order.`,
          visual: {
            kind: 'code',
            label: 'ferrflow graph',
            lines: GRAPH_SAMPLE,
          },
        },
        {
          title: $localize`:@@home.features.formats.title:The version file of every language`,
          body: $localize`:@@home.features.formats.body:FerrFlow writes the new version where each ecosystem keeps it: Cargo.toml, package.json, pyproject.toml, pom.xml, build.gradle, Chart.yaml, a .csproj file and more. A Rust service, a Python API and a web app can live in one repository and ship in one release commit.`,
          visual: {
            kind: 'code',
            label: 'git show --stat --format=%s HEAD',
            lines: COMMIT_SAMPLE,
          },
          link: {
            label: $localize`:@@home.features.formats.link:See the ${VERSION_FORMAT_COUNT}:COUNT: formats`,
            href: withLocaleBase(locale, '/docs/configuration/formats/'),
          },
        },
        {
          title: $localize`:@@home.features.ci.title:Runs in the CI you already have`,
          body: $localize`:@@home.features.ci.body:Add one step to a GitHub Actions workflow, or run the Docker image in GitLab CI or any other runner. FerrFlow pushes the release commit and the tags, then publishes the release on GitHub, GitLab, Gitea or Forgejo. On GitHub and GitLab it can open a release pull request instead, and tag only once you merge it.`,
          visual: {
            kind: 'code',
            label: '.github/workflows/release.yml',
            lines: WORKFLOW_SAMPLE,
          },
          link: {
            label: $localize`:@@home.features.ci.link:Release on every push with GitHub Actions`,
            href: withLocaleBase(locale, '/docs/ci/github-actions/'),
          },
        },
      ],
    },
    steps: {
      title: $localize`:@@home.steps.title:Install FerrFlow and cut a first release`,
      items: [
        {
          title: $localize`:@@home.steps.install.title:Install the CLI`,
          body: $localize`:@@home.steps.install.body:Pick Cargo, npm, Docker or the GitHub Action. Prebuilt binaries for Linux, macOS and Windows ship with every release.`,
        },
        {
          title: $localize`:@@home.steps.describe.title:Describe your packages`,
          body: $localize`:@@home.steps.describe.body:Run ferrflow init. It finds the packages of a Node, Cargo, Go or Gradle workspace, or asks you for them, then writes ferrflow.json. A single package at the root of the repository needs no config file.`,
        },
        {
          title: $localize`:@@home.steps.preview.title:Preview the release`,
          body: $localize`:@@home.steps.preview.body:Run ferrflow check. It prints the next version of every package and changes nothing.`,
        },
        {
          title: $localize`:@@home.steps.release.title:Run the release`,
          body: $localize`:@@home.steps.release.body:Run ferrflow release on your main branch. It updates the version files, writes the changelogs, commits, tags and pushes.`,
        },
      ],
      visual: null,
    },
    plans: null,
    faq: {
      title: $localize`:@@home.faq.title:Common questions`,
      items: [
        {
          question: $localize`:@@home.faq.commits.q:Do my commits have to follow Conventional Commits to the letter?`,
          answer: $localize`:@@home.faq.commits.a:No. FerrFlow also accepts common variants such as Feat:, feature: or fix/ without any setup. If your history uses other prefixes, map each one to a bump with commitFormats in the config file.`,
        },
        {
          question: $localize`:@@home.faq.preview.q:Can I see what a release would do before it runs?`,
          answer: $localize`:@@home.faq.preview.a:Yes. ferrflow check prints the plan, and ferrflow release --dry-run goes through the release without writing anything. ferrflow shadow-release runs the whole release in a throwaway clone, commit and tags included, and pushes nothing.`,
        },
        {
          question: $localize`:@@home.faq.rollback.q:What happens when a release fails halfway?`,
          answer: $localize`:@@home.faq.rollback.a:ferrflow rollback reads what the failed run did and prints a plan to undo it. Nothing changes until you add --yes. It refuses to touch a package already published to a registry that cannot unpublish, such as crates.io, and tells you to release a patch version instead.`,
        },
        {
          question: $localize`:@@home.faq.prerelease.q:Can I publish pre-releases?`,
          answer: $localize`:@@home.faq.prerelease.a:Yes. Pass --channel beta to get a version such as 2.5.0-beta.1, or map branches to channels in the config file. A pre-release never moves a floating tag such as v2.`,
        },
        {
          question: $localize`:@@home.faq.migrate.q:I already use another release tool. Can I switch?`,
          answer: $localize`:@@home.faq.migrate.a:Yes. ferrflow migrate reads the config of semantic-release, release-please, Changesets or standard-version and writes the matching ferrflow.json. It lists what it mapped and what you need to review by hand.`,
        },
        {
          question: $localize`:@@home.faq.hosts.q:Which Git hosts does FerrFlow work with?`,
          answer: $localize`:@@home.faq.hosts.a:GitHub, GitLab, Gitea and Forgejo get a release with the changelog as its notes. On Bitbucket FerrFlow pushes the tags and stops there. It detects the host from the remote URL.`,
        },
      ],
    },
    closing: {
      title: $localize`:@@home.closing.title:Let your next merge cut the release`,
      lead: $localize`:@@home.closing.lead:FerrFlow is open source under the MIT license. Install it, run ferrflow check in your repository, and read the plan before anything changes.`,
      action: {
        label: $localize`:@@home.closing.action:Follow the quick start`,
        href: withLocaleBase(locale, '/docs/quickstart/'),
      },
    },
  };
}

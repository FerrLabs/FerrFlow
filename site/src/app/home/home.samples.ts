import { ACTION_MAJOR } from './action-version';

const lines = (sample: string): string[] => sample.split('\n');

export const RELEASE_SAMPLE = lines(`FerrFlow — Release

  ✓ Updated /repo/services/engine/CHANGELOG.md
  ✓ Updated /repo/apps/console/CHANGELOG.md
  ✓ Updated /repo/services/gateway/CHANGELOG.md
● engine  2.4.1 → 2.5.0  (minor, from tag engine@v2.4.1, over services/engine/Cargo.toml)
  ✓ Updated services/engine/Cargo.toml
  ✓ Created tag engine@v2.5.0

● console  0.9.3 → 0.9.4  (patch, from tag console@v0.9.3, over apps/console/package.json)
  ✓ Updated apps/console/package.json
  ✓ Created tag console@v0.9.4

● gateway  1.8.0 → 1.9.0  (minor, dependency: engine)
  ✓ Updated services/gateway/pyproject.toml
  ✓ Created tag gateway@v1.9.0

✓ Committed release changes
✓ Pushed and verified on origin/main
✓ Pushed tags`);

export const WHY_SAMPLE = lines(`Package: engine
  Path:          services/engine
  Strategy:      semver
  Version:       2.4.1 (from tag engine@v2.4.1, over services/engine/Cargo.toml)

Last tag: engine@v2.4.1 (280d0e1, just now, reachable from HEAD)

Touch check (changed files since the last tag):
  ✗ README.md                                      no match
  ✗ apps/console/src/main.js                       no match
  ✓ services/engine/src/lib.rs                     matches services/engine/
→ touched (recovered by recoverMissedReleases)

Commits considered (2):
  1c541cc6  fix(engine): drain the queue before shutdown         patch
  0fdc430e  feat(engine): retry failed jobs with backoff         minor

Decision: minor bump from its own commits — 2.4.1 → 2.5.0, tag engine@v2.5.0`);

export const GRAPH_SAMPLE = lines(`FerrFlow — Dependency graph

  engine
    depends on  —
    required by gateway
  gateway
    depends on  engine
    required by —
  console
    depends on  —
    required by —

  release order engine → gateway → console`);

export const COMMIT_SAMPLE =
  lines(`chore(release): engine v2.5.0, console v0.9.4, gateway v1.9.0 [skip ci]

 apps/console/CHANGELOG.md       | 11 +++++++++++
 apps/console/package.json       |  2 +-
 services/engine/CHANGELOG.md    | 15 +++++++++++++++
 services/engine/Cargo.toml      |  2 +-
 services/gateway/CHANGELOG.md   |  7 +++++++
 services/gateway/pyproject.toml |  2 +-
 6 files changed, 36 insertions(+), 3 deletions(-)`);

export const WORKFLOW_SAMPLE = lines(`name: Release

on:
  push:
    branches: [main]

jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 0
      - uses: FerrLabs/FerrFlow@${ACTION_MAJOR}
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}`);

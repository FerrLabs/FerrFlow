#!/bin/sh
set -eu

repo=${1:?usage: release-sample.sh <empty repository directory> <empty remote directory>}
remote=${2:?usage: release-sample.sh <empty repository directory> <empty remote directory>}

show() {
  printf '\n$ %s\n' "$*"
  "$@"
}

git init -q --bare "$remote"
cd "$repo"
git init -q -b main
git config user.name 'Dana Whitlow'
git config user.email 'dana@lanternworks.example'

mkdir -p services/engine/src services/gateway apps/console/src

cat > services/engine/Cargo.toml <<'TOML'
[package]
name = "engine"
version = "2.4.1"
edition = "2021"
TOML
echo 'pub fn run() {}' > services/engine/src/lib.rs

cat > services/gateway/pyproject.toml <<'TOML'
[project]
name = "gateway"
version = "1.8.0"
TOML
echo 'def serve(): pass' > services/gateway/app.py

cat > apps/console/package.json <<'JSON'
{
  "name": "console",
  "version": "0.9.3",
  "private": true
}
JSON
echo 'export const start = () => {};' > apps/console/src/main.js

cat > ferrflow.json <<'JSON'
{
  "$schema": "https://ferrflow.com/schema/ferrflow.json",
  "workspace": { "recoverMissedReleases": true },
  "package": [
    {
      "name": "engine",
      "path": "services/engine",
      "changelog": "services/engine/CHANGELOG.md",
      "versionedFiles": [{ "path": "services/engine/Cargo.toml", "format": "toml" }]
    },
    {
      "name": "gateway",
      "path": "services/gateway",
      "changelog": "services/gateway/CHANGELOG.md",
      "dependsOn": ["engine"],
      "versionedFiles": [{ "path": "services/gateway/pyproject.toml", "format": "toml" }]
    },
    {
      "name": "console",
      "path": "apps/console",
      "changelog": "apps/console/CHANGELOG.md",
      "versionedFiles": [{ "path": "apps/console/package.json", "format": "json" }]
    }
  ]
}
JSON

git add -A
git commit -qm 'chore: start the workspace'
git tag engine@v2.4.1
git tag gateway@v1.8.0
git tag console@v0.9.3

echo 'pub fn retry() {}' >> services/engine/src/lib.rs
git commit -qam 'feat(engine): retry failed jobs with backoff'
echo 'pub fn drain() {}' >> services/engine/src/lib.rs
git commit -qam 'fix(engine): drain the queue before shutdown'
echo 'export const theme = "dark";' >> apps/console/src/main.js
git commit -qam 'fix(console): keep the selected theme after reload'
echo '# Local setup' > README.md
git add -A
git commit -qm 'docs: describe the local setup'

git remote add origin "$remote"
git push -q -u origin main --tags

show ferrflow --version
show ferrflow why engine
show ferrflow graph
show ferrflow release
show git show --stat --format=%s HEAD

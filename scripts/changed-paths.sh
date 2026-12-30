#!/usr/bin/env bash
set -euo pipefail

cli=false
api=false
site=false

while IFS= read -r file; do
  [ -n "$file" ] || continue
  case "$file" in
    .github/workflows/ci.yml | .github/workflows/changes.yml | .github/workflows/sonarqube.yml | .github/workflows/fuzz.yml | .github/workflows/docker.yml | scripts/changed-paths.sh)
      cli=true
      api=true
      site=true
      ;;
    .dockerignore)
      cli=true
      api=true
      site=true
      ;;
    site/* | docs/site/*)
      site=true
      ;;
    api/*)
      api=true
      ;;
    core/schema/*)
      cli=true
      api=true
      site=true
      ;;
    core/* | cli/Cargo.toml | ferrflow-wasm/* | Cargo.toml | Cargo.lock | rust-toolchain.toml | .cargo/*)
      cli=true
      api=true
      ;;
    *)
      cli=true
      ;;
  esac
done

printf 'cli=%s\napi=%s\nsite=%s\n' "$cli" "$api" "$site"

#!/usr/bin/env bash
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
failures=0

expect() {
  local expected=$1 tag=$2
  shift 2
  local actual
  actual=$(printf '%s\n' "$@" | "$here/release-channel.sh" "$tag" 2>/dev/null) || actual=error
  if [ "$actual" != "$expected" ]; then
    echo "FAIL: $tag in [$*] expected '$expected' got '$actual'" >&2
    failures=$((failures + 1))
  fi
}

expect latest v7.37.7 v7.37.6 v7.37.7
expect previous v7.37.6 v7.37.6 v7.37.7
expect latest v7.10.0 v7.9.9 v7.10.0
expect previous v7.9.9 v7.9.9 v7.10.0
expect previous v6.9.0 v6.9.0 v7.0.0
expect latest v7.0.0 v7.0.0 v8.0.0-rc.1 site@v2026.12.20 api@v2026.12.1 v7 latest
expect next v8.0.0-rc.1 v7.0.0 v8.0.0-rc.1
expect next v7.0.0+build.1 v7.0.0+build.1
expect error v7.0.1 v7.0.0
expect error v7.0.0

[ "$failures" -eq 0 ]

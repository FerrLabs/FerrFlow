#!/usr/bin/env bash
set -euo pipefail

tag=${1:?Usage: release-channel.sh <tag> < tags}
tags=$(cat)
stable='^v[0-9]+\.[0-9]+\.[0-9]+$'

if ! grep -Fxq -- "$tag" <<< "$tags"; then
  echo "tag '$tag' is not in the tag list" >&2
  exit 1
fi

if ! [[ $tag =~ $stable ]]; then
  echo next
elif [ "$tag" = "$(grep -E "$stable" <<< "$tags" | sort -V | tail -n1)" ]; then
  echo latest
else
  echo previous
fi

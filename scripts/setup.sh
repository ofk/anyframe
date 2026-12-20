#!/bin/sh
set -eu
case "${DEV_SLOT-}" in [0-9]) ;; *) echo "Invalid DEV_SLOT" >&2; exit 1;; esac
common=$(git rev-parse --git-common-dir)
dir="$common/anyframe-slots/$DEV_SLOT"
mkdir -p "$common/anyframe-slots"
if mkdir "$dir" 2>/dev/null; then
  pwd -P > "$dir/owner"
elif [ "$(cat "$dir/owner")" != "$(pwd -P)" ]; then
  echo "Slot $DEV_SLOT unavailable" >&2
  exit 1
fi
case "$(git config --get core.hooksPath || true)" in ""|.githooks) ;; *) echo "Existing hooksPath" >&2; exit 1;; esac
for file in "$common"/hooks/*; do
  case "$file" in *.sample) continue;; esac
  if [ -x "$file" ]; then echo "Existing hook: $file" >&2; exit 1; fi
done
npm ci
git config --local core.hooksPath .githooks

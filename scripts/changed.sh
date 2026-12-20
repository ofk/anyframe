#!/bin/sh
set -eu
if ! git diff --quiet || [ -n "$(git ls-files --others --exclude-standard)" ]; then
  echo "Unstaged changes present" >&2
  exit 1
fi
git diff --cached --check
if git diff --cached --name-only --no-renames | grep -qv '\.md$' || ! git diff --cached --diff-filter=DR --quiet; then
  mise run check
else
  dprint check && node_modules/.bin/vitest run tests/docs.test.ts
fi

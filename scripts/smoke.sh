#!/bin/sh
set -eu
for path in index.html v1/index.html resize/index.html services/index.html .nojekyll; do test -f "dist/$path"; done
if grep -E '(href|src)="/' dist/*.html dist/*/*.html; then exit 1; fi
test -s dist/v1/resize.js && test -s dist/v1/types.d.ts
for file in llms.txt v1/providers.json v1/schema.json; do test -s "dist/$file"; done
cmp LICENSE dist/LICENSE.txt

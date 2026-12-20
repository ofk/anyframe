#!/bin/sh
set -eu
for path in index.html v1/index.html demo/index.html .nojekyll; do test -f "dist/$path"; done
if grep -E '(href|src)="/' dist/*.html dist/*/*.html; then exit 1; fi

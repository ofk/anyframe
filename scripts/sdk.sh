#!/bin/sh
set -eu
tsc --ignoreConfig --target es2023 --module esnext --strict --declaration --outDir dist/v1 src/v1/resize.ts
mv dist/v1/resize.d.ts dist/v1/types.d.ts

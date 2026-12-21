#!/bin/sh
set -eu
for path in index.html v1/index.html resize/index.html services/index.html .nojekyll; do test -f "dist/$path"; done
if grep -E '(href|src)="/' dist/*.html dist/*/*.html; then exit 1; fi
test -s dist/v1/resize.js && test -s dist/v1/types.d.ts
for file in llms.txt v1/providers.json v1/schema.json; do test -s "dist/$file"; done
cmp LICENSE dist/LICENSE.txt
# 子ページはスタイル適用後に初回の高さを測る。
node --input-type=module -e '
import { readFileSync } from "node:fs";
const html = readFileSync("dist/v1/index.html", "utf8");
const css = html.indexOf(`<link rel="stylesheet"`);
if (css < 0 || css > html.indexOf(`<script type="module"`)) throw Error("v1 の CSS をモジュールより先に配置してください");
'

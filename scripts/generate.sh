#!/bin/sh
set -eu
node --input-type=module <<'JS'
import { listing } from "./scripts/metadata.ts"
import { readFileSync, writeFileSync } from "node:fs"

const section = /<!-- providers -->[\s\S]*?<!-- \/providers -->/g
const block = "<!-- providers -->\n\n" + listing + "\n\n<!-- /providers -->"
const pages = ["README.md", "README.ja.md"].map((file) => {
  const page = readFileSync(file, "utf8")
  if (page.match(section)?.length !== 1) throw Error(file + " の対応サービス一覧を確認してください")
  return [file, page.replace(section, () => block)]
})
for (const [file, page] of pages) writeFileSync(file, page)
JS

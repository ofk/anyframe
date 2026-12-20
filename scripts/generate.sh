#!/bin/sh
set -eu
node --input-type=module <<'JS'
import {listing} from "./scripts/metadata.ts"
import {readFileSync,writeFileSync} from "node:fs"
const page=readFileSync("README.md","utf8")
const block="<!-- providers -->\n\n"+listing+"\n\n<!-- /providers -->"
if(!page.includes("<!-- providers -->"))throw Error("Missing provider section")
writeFileSync("README.md",page.replace(/<!-- providers -->[\s\S]*?<!-- \/providers -->/,block))
JS

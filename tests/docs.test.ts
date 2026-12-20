import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { listing } from "../scripts/metadata";
function links(file: string) {
  const text = readFileSync(file, "utf8");
  return Array.from(text.matchAll(/\]\(([^)]+)\)/g), (m) => m[1] ?? "")
    .filter((url) => !url.startsWith("https://"))
    .map((url) => resolve(dirname(file), url.split("#")[0] || file));
}
it("ローカルの参照先と対応表が現行版に一致する", () => {
  const docs = execFileSync("git", ["ls-files", "*.md"], { encoding: "utf8" }).trim().split("\n");
  const files = docs.map((file) => resolve(file));
  for (const file of files) expect(files).toEqual(expect.arrayContaining(links(file)));
  const readme = readFileSync("README.md", "utf8");
  expect(readme).not.toContain("Design stage");
  expect(readme).toContain(listing);
});

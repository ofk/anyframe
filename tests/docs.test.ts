import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { listing, providers } from "../scripts/metadata";
function links(file: string) {
  const text = readFileSync(file, "utf8");
  return Array.from(text.matchAll(/\]\(([^)]+)\)/g), (m) => m[1] ?? "")
    .filter((url) => !url.startsWith("https://"))
    .map((url) => resolve(dirname(file), url.split("#")[0] || file));
}
it("ローカルの参照先と対応表が現行版に一致する", () => {
  const tracked = execFileSync("git", ["ls-files", "*.md", "LICENSE"], { encoding: "utf8" })
    .trim()
    .split("\n");
  const files = tracked.map((file) => resolve(file));
  const docs = files.filter((file) => file.endsWith(".md"));
  for (const file of docs) expect(files).toEqual(expect.arrayContaining(links(file)));
  const readme = readFileSync("README.md", "utf8");
  expect(readme).not.toContain("Design stage");
  expect(readme).toContain(listing);
});

it("README はサービス名から実例へリンクし、URL 形式はインラインコードで示す", () => {
  const rows = listing.split(/\n(?=- )/);
  expect(rows).toHaveLength(providers.length);
  for (const [index, provider] of providers.entries()) {
    const row = rows[index];
    expect(row).toContain(`[${provider.name}](${provider.examples[0]})`);
    expect(row?.split("\n").slice(1)).toEqual(
      provider.urlPatterns.map((pattern) => "  - `" + pattern + "`"),
    );
  }
});

it("日英の README は相互にリンクし、作業用文書に依存せず同じ例を掲載する", () => {
  const en = readFileSync("README.md", "utf8");
  const ja = readFileSync("README.ja.md", "utf8");
  expect(en).toContain("](README.ja.md)");
  expect(ja).toContain("](README.md)");
  for (const page of [en, ja]) {
    expect(page).not.toMatch(/\]\((?:\.\/)?(?:dev|docs)\//);
    expect(page).toContain(listing);
    expect(page).toContain("](LICENSE)");
  }
  const snippets = (page: string) => page.match(/```(?:html|js)[\s\S]*?```/g);
  expect(snippets(ja)).toEqual(snippets(en));
});

const serviceId = (row: RegExpMatchArray) => row[1] ?? "";
it("全サービスのプライバシー調査記録と公開パラメータが一致する", () => {
  const rows = Array.from(
    readFileSync("dev/provider-privacy.md", "utf8").matchAll(
      /^\|\s*([a-z][a-z0-9_-]*)\s*\|\s*([^|]+)\|/gm,
    ),
  );
  expect(rows.map(serviceId).sort()).toEqual(providers.map((p) => p.id).sort());
  expect(
    rows
      .filter((row) => row[2]?.trim() !== "保留")
      .map(serviceId)
      .sort(),
  ).toEqual(
    providers
      .filter((p) => p.parameters.includes("privacy"))
      .map((p) => p.id)
      .sort(),
  );
});
it("全サービスの元 URL の調査記録と公開設定を照合する", () => {
  const rows = Array.from(
    readFileSync("dev/provider-parameters.md", "utf8").matchAll(
      /^\|\s*([a-z][a-z0-9_-]*)\s*\|\s*([^|]+)\|/gm,
    ),
  );
  expect(rows.map(serviceId).sort()).toEqual(providers.map((p) => p.id).sort());
  for (const provider of providers) {
    const names = provider.parameters.filter(
      (name) =>
        !["lang", "theme", "privacy", "height", "ratio", "maxWidth", "align"].includes(name),
    );
    const row = rows.find((r) => serviceId(r) === provider.id);
    expect([provider.id, row?.[2]?.trim().replace(/^—$/, "")]).toEqual([
      provider.id,
      names.join(", "),
    ]);
  }
});
it("全サービスで幅と配置を公開し、既定の上限と最小幅を識別できる", () => {
  for (const item of providers)
    expect(item.parameters).toEqual(expect.arrayContaining(["maxWidth", "align"]));
  expect(providers.find((p) => p.id === "x")).toMatchObject({ maxWidth: 550, minWidth: 300 });
  expect(providers.find((p) => p.id === "youtube")?.maxWidth).toBeUndefined();
});

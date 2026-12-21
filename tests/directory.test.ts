// @vitest-environment jsdom
import { cases } from "./provider-cases";
import { readFileSync } from "node:fs";
import { it, expect, vi } from "vitest";
import { select } from "../src/v1/providers";
import { parse } from "../src/v1/params";
import { providers } from "../scripts/metadata";
it("対応サービスと URL 形式を公開一覧と同期し、サービス名・ホスト・形式で絞り込める", async () => {
  document.documentElement.innerHTML = readFileSync("services/index.html", "utf8");
  await import("../src/directory");
  expect(document.querySelectorAll("article")).toHaveLength(providers.length);
  for (const item of providers) {
    const row = document.getElementById(item.id);
    expect.assert(row);
    expect(row.textContent).toContain(item.name);
    expect(row.querySelector<HTMLAnchorElement>(".original")?.href).toBe(item.originalUrl);
    for (const pattern of item.urlPatterns) expect(row.textContent).toContain(pattern);
    expect(row.closest("section")?.id === "embed").toBe(item.embedOnly);
    expect(
      Array.from(row.querySelectorAll<HTMLAnchorElement>(".examples a"), (a) => a.title),
    ).toEqual(item.examples);
  }
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".examples a"));
  expect(links.every((link) => link.getAttribute("href")?.startsWith("../?sample="))).toBe(true);
  expect(links.every((link) => !link.target)).toBe(true);
  expect(new Set(links.map((link) => link.href)).size).toBe(links.length);
  expect(document.querySelector("article details")).toBeNull();
  expect(document.querySelector("#spotify .examples")?.textContent).toContain("Try a track");
  expect(document.querySelector("#spotify .examples")?.textContent).toContain("Try a playlist");
  expect(document.querySelector("#slides .examples a")?.getAttribute("title")).toMatch(/\/pub$/);
  expect(document.querySelector("#slideshare .examples a")?.getAttribute("title")).toContain(
    "/business-quotes-for-2011/6435157",
  );
  expect(document.querySelector("#osm .examples a")?.getAttribute("title")).toContain("/#map=");
  const originals = document.querySelectorAll<HTMLAnchorElement>("article .original");
  expect(originals).toHaveLength(4);
  expect(Array.from(originals, (link) => link.href)).toEqual(
    expect.arrayContaining([
      "https://speakerdeck.com/jnunemaker/atom",
      "https://toroymoi.bandcamp.com/album/outer-peace",
    ]),
  );
  for (const original of originals) {
    const row = original.closest("article");
    expect.assert(row);
    expect(row.closest("section")?.id).toBe("embed");
    expect(original.textContent).toContain(original.href);
    expect(original.textContent).toContain("for reference only");
    expect(original.rel).toContain("noopener");
    expect(
      select(parse(new URLSearchParams({ url: original.href }).toString(), false)),
    ).toBeUndefined();
  }
  const search = document.querySelector("input");
  expect.assert(search);
  const filter = (text: string) => {
    search.value = text;
    search.dispatchEvent(new Event("input"));
    return Array.from(document.querySelectorAll("article:not([hidden])"), (el) => el.id);
  };
  expect(filter("  YoUTube ")).toEqual(["youtube"]);
  expect(filter("ニコニコ動画")).toEqual(["nicovideo"]);
  expect(filter("少年ジャンプ＋")).toEqual(["jump"]);
  expect(filter("intl-")).toEqual(["spotify"]);
  expect(filter("www.youtube-nocookie.com")).toEqual(["youtube"]);
  expect(filter("player.vimeo.com")).toEqual(["vimeo"]);
  expect(filter("live-embed")).toEqual(["miro"]);
  expect(filter("loom.com/embed")).toEqual(["loom"]);
  expect(filter("youtu.be")).toEqual(["youtube"]);
  expect(filter("youtu.be/")).toEqual(["youtube"]);
  expect(filter("twitter.com/")).toEqual(["x"]);
  expect(filter("embed_code")).toEqual(["slideshare"]);
  expect(document.querySelector("section#embed")?.hasAttribute("hidden")).toBe(true);
  expect(filter("no-such-provider")).toEqual([]);
  expect(document.querySelector("output")?.textContent).toContain("No results");
  expect(filter("")).toHaveLength(providers.length);
});

it("テンプレートがなければ停止する", async () => {
  vi.resetModules();
  document.body.replaceChildren();
  await expect(import("../src/directory")).rejects.toThrow("Missing directory element");
});
it("公開例と検証専用例の URL は重複しない", () => {
  const urls = cases.flatMap((item) => item.urls);
  expect(new Set(urls).size).toBe(urls.length);
});
it.each(cases)(
  "$id の複数例が正しいサービスとサイズ方式に解決される",
  ({ id, sizing, minimum, urls }) => {
    expect(urls.length).toBeGreaterThanOrEqual(minimum);
    for (const url of urls) {
      expect(select(parse(new URLSearchParams({ url }).toString(), false))).toMatchObject({
        provider: id,
        sizing,
      });
    }
  },
);

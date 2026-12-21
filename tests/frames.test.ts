// @vitest-environment jsdom
import { it, expect } from "vitest";
import { frames } from "../src/v1/providers/frames";
import { select } from "../src/v1/providers";
import { parse } from "../src/v1/params";
import { unsupportedHint } from "../src/v1/hint";
const plan = (url: string) => select(parse(new URLSearchParams({ url }).toString(), false));
it.each([
  ["https://voicy.jp/channel/12/345?tracking=1", "https://voicy.jp/embed/channel/12/345"],
  ["https://listen.style/p/demo/12345678", "https://listen.style/p/demo/12345678/player"],
  [
    "https://music.apple.com/jp/album/test/123?i=42&at=123",
    "https://embed.music.apple.com/jp/album/test/123?i=42",
  ],
  [
    "https://www.mixcloud.com/example/test/",
    "https://www.mixcloud.com/widget/iframe/?feed=%2Fexample%2Ftest%2F",
  ],
  [
    "https://shonenjumpplus.com/episode/123456789012345678",
    "https://shonenjumpplus.com/episode/123456789012345678/embed",
  ],
])("公開 URL から公式 URL を組み立てる %s", async (input, src) => {
  const item = plan(input);
  expect.assert(item);
  const root = document.createElement("div");
  await item.render(root, new AbortController().signal);
  expect(root.querySelector("iframe")?.src).toBe(src);
});
it.each([
  "https://music.apple.com/jp/album/a/123?i=x",
  "https://a.b.notion.site/ebd/0123456789abcdef0123456789abcdef",
  "https://example.notion.site.evil/ebd/0123456789abcdef0123456789abcdef",
  "https://example.notion.site/ebd/not-an-id",
  "https://bandcamp.com/EmbeddedPlayer/album=1/url=https://example.org",
  "https://shonenjumpplus.com/episode/abc",
  "https://docs.google.com/spreadsheets/d/123/edit",
])("許可していない URL を拒否する %s", (url) => expect(plan(url)).toBeUndefined());
it.each(["https://docs.google.com/document/d/123/edit", "https://example.bandcamp.com/album/test"])(
  "必要な URL を案内する %s",
  (url) => expect(unsupportedHint(new URL(url))).toContain("embed"),
);
it.each(frames)(
  "$name の公開例と表示サイズ、別ホストと異なるパスの拒否を確認する",
  async (item) => {
    const options = parse("height=333&ratio=2", false);
    const url = new URL(item.example);
    const sample = item.match(url, options);
    expect.assert(sample);
    expect(item.match(new URL("/invalid", url), options)).toBeUndefined();
    expect(item.match(new URL("https://example.org" + url.pathname), options)).toBeUndefined();
    const root = document.createElement("div");
    await sample.render(root, new AbortController().signal);
    const inner = root.querySelector("iframe");
    expect.assert(inner);
    expect(inner.title).toBe(item.name);
    expect({ height: inner.height, ratio: inner.style.aspectRatio }).toEqual(
      { fixed: { height: "333", ratio: "" }, ratio: { height: "", ratio: "2 / 1" }, content: null }[
        item.sizing
      ],
    );
    expect(inner.src).toMatch(/^https:\/\//);
  },
);

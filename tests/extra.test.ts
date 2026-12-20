// @vitest-environment jsdom
import { select } from "../src/v1/providers";
import { it, expect, vi } from "vitest";
import { extras } from "../src/v1/providers/extra";
import { parse } from "../src/v1/params";
it.each(extras)("$name の公式埋め込み形式を限定する", async (item) => {
  const url = new URL(item.example);
  const opts = parse("", false);
  const plan = item.match(url, opts);
  expect.assert(plan);
  const host = document.createElement("div");
  await plan.render(host, new AbortController().signal);
  expect(host.querySelector("iframe")?.src).toMatch(/^https:\/\//);
  expect(item.match(new URL("/invalid", url), opts)).toBeUndefined();
  expect(item.match(url, parse("height=233&ratio=1", false))).toBeDefined();
});
it("地図の必須値と CodePen の許可項目を確認する", () => {
  for (const item of extras) {
    const url = new URL(item.example);
    url.search = "?default-tab=js";
    const opts = parse("", false);
    expect(Boolean(item.match(url, opts))).toBe(!["osm", "maps"].includes(item.id));
    expect(item.match(new URL("https://example.org"), opts)).toBeUndefined();
  }
});
function render(url: string) {
  const plan = select(parse(new URLSearchParams({ url }).toString(), false));
  expect.assert(plan);
  const host = document.createElement("div");
  const done = plan.render(host, new AbortController().signal);
  host.querySelector("video")?.dispatchEvent(new Event("loadedmetadata"));
  host.querySelector("img")?.dispatchEvent(new Event("load"));
  return done.then(() => host);
}
it.each([
  ["flower.mp4", "videos"],
  ["painted-hand.jpg", "images"],
])("直接メディア %s の HTML 解釈を避ける", async (name, folder) => {
  const host = await render(
    "https://interactive-examples.mdn.mozilla.net/media/cc0-" + folder + "/" + name,
  );
  expect(host.childElementCount).toBe(1);
});
it("GitHub の表示行を限定する", async () => {
  vi.stubGlobal("fetch", async () => new Response("a\nb\nc"));
  const host = await render("https://github.com/github/gitignore/blob/main/Node.gitignore#L2-L3");
  expect(host.querySelector("pre")?.textContent).toBe("b\nc");
  vi.stubGlobal("fetch", async () => new Response("a\n".repeat(202)));
  expect(
    (await render("https://github.com/github/gitignore/blob/main/Node.gitignore")).querySelector(
      "a",
    ),
  ).toBeTruthy();
  expect(
    (await render("https://github.com/github/gitignore/blob/main/Node.gitignore#L2")).querySelector(
      "pre",
    )?.textContent,
  ).toBe("a");
});
it("無効な行範囲と未対応のメディアを拒否する", async () => {
  const blob = "https://github.com/a/b/blob/main/file";
  for (const url of [
    blob + "#L2-L1",
    blob + "#bad",
    "https://github.com/a",
    "https://interactive-examples.mdn.mozilla.net/media/cc0-images/test.html",
  ])
    expect(select(parse(new URLSearchParams({ url }).toString(), false))).toBeUndefined();
  vi.stubGlobal("fetch", async () => new Response("a"));
  await expect(render(blob + "#L10")).rejects.toThrow("load_failed");
  const plan = select(
    parse("url=https://interactive-examples.mdn.mozilla.net/media/cc0-images/test.jpg", false),
  );
  const host = document.createElement("div");
  const done = plan?.render(host, new AbortController().signal);
  host.querySelector("img")?.dispatchEvent(new Event("error"));
  await expect(done).rejects.toThrow("load_failed");
});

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

it.each([
  [
    "https://codepen.io/chriscoyier/pen/gfdDu?default-tab=js,result&ignored=1",
    "https://codepen.io/chriscoyier/embed/gfdDu?default-tab=js%2Cresult",
  ],
  [
    "https://codepen.io/user/pen/Abc123/?default-tab=html,js",
    "https://codepen.io/user/embed/Abc123",
  ],
  [
    "https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4",
    "https://embed.figma.com/design/nrPSsILSYjesyc5UHjYYa4?embed-host=anyframe",
  ],
  [
    "https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4/Test%20File?node-id=123-45&t=abc&embed-host=test",
    "https://embed.figma.com/design/nrPSsILSYjesyc5UHjYYa4?embed-host=anyframe&node-id=123-45",
  ],
  [
    "https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4/Test?node-id=abc",
    "https://embed.figma.com/design/nrPSsILSYjesyc5UHjYYa4?embed-host=anyframe",
  ],
])("公式 URL と許可パラメータだけを使用する %s", async (url, expected) => {
  const host = await render(url);
  expect(host.querySelector("iframe")?.src).toBe(expected);
});
it.each([
  "https://codepen.io.fake/user/pen/Abc",
  "https://codepen.io/user/pen/Abc/extra",
  "https://codepen.io/user/pen/a%2Fb",
  "https://www.figma.com/design/a%2Fb/test",
  "https://www.figma.com/design/key/file/extra",
  "https://www.figma.com.evil/design/key/name",
])("偽装や不正なパスを拒否する %s", (url) => {
  expect(select(parse(new URLSearchParams({ url }).toString(), false))).toBeUndefined();
});

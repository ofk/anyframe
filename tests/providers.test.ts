// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { select, catalog } from "../src/v1/providers";
import { parse } from "../src/v1/params";
function plan(url: string, params = "") {
  return select(parse(new URLSearchParams({ url }).toString() + params, false));
}
const root = document.createElement("div");
const signal = new AbortController().signal;
const video = "jNQXAC9IVRw";
const gist = "https://gist.github.com/user/0123456789abcdef0123";
it("不正なホスト・パス・ID は拒否する", () => {
  for (const url of [
    "",
    "https://youtube.com.evil/watch?v=" + video,
    "https://youtube.com/watch",
    "https://youtube.com/bad",
    "https://youtu.be/bad",
    "https://x.com/name/status/a",
    "https://gist.github.com/user/xyz",
  ])
    expect(plan(url)).toBeUndefined();
});
it("登録した形式だけを認識する", () => {
  for (const item of catalog) {
    expect(plan(item.example)?.provider).toBe(item.id);
    expect(plan(item.example.replace("https://", "https://example.org/"))).toBeUndefined();
  }
});
it("動画の開始秒と縦横比を正規化する", async () => {
  const clip = plan("https://youtu.be/" + video + "?t=30", "&ratio=2");
  await clip?.render(root, signal);
  expect(root.querySelector("iframe")?.src).toBe(
    "https://www.youtube-nocookie.com/embed/" + video + "?start=30",
  );
  expect(clip).toMatchObject({ ratio: 2 });
  for (const path of ["watch?v=" + video, "shorts/" + video, "live/" + video, "embed/" + video])
    expect(plan("https://m.youtube.com/" + path)?.provider).toBe("youtube");
  expect(plan("https://youtube.com/watch?v=x")).toBeUndefined();
  expect(plan("https://youtu.be/" + video + "?start=x")).toBeDefined();
});
// 外部 API の失敗を決定的に再現する
it("Gist の内容を HTML として扱わず対象ファイルを絞る", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ files: { a: { content: "<b>" }, b: { content: "abc" } } }),
  );
  root.replaceChildren();
  await plan(gist + "?file=a")?.render(root, signal);
  expect(root.querySelector("pre")?.textContent).toBe("<b>");
  expect(root.querySelectorAll("pre")).toHaveLength(1);
  await expect(
    plan(gist + "?file=none")?.render(document.createElement("div"), signal),
  ).rejects.toMatchObject({ code: "not_found" });
});
it.each([
  [404, "not_found"],
  [429, "rate_limited"],
  [403, "rate_limited"],
  [500, "load_failed"],
])("API エラー %i を変換する", async (status, code) => {
  vi.stubGlobal("fetch", async () => new Response("", { status }));
  await expect(plan(gist)?.render(root, signal)).rejects.toMatchObject({ code });
});
it("X のウィジェット成功・失敗を扱う", async () => {
  const x = plan("https://twitter.com/user/status/20");
  const render = () => x?.render(root, signal);
  const script = () =>
    document.head
      .querySelectorAll("script")
      .item(document.head.querySelectorAll("script").length - 1);
  const bad = render();
  script().dispatchEvent(new Event("error"));
  await expect(bad).rejects.toThrow("load_failed");
  vi.stubGlobal("twttr", {
    widgets: {
      createTweet: vi
        .fn<() => Promise<unknown>>()
        .mockResolvedValueOnce(null)
        .mockResolvedValue(root),
    },
  });
  const missing = render();
  script().dispatchEvent(new Event("load"));
  await expect(missing).rejects.toThrow("not_found");
  const ok = render();
  script().dispatchEvent(new Event("load"));
  await expect(ok).resolves.toBeUndefined();
});
it.each([
  null,
  {},
  { files: { a: null } },
  { files: { a: { truncated: true } } },
  { files: { a: {} } },
])("不完全なデータを拒否する %j", async (data) => {
  vi.stubGlobal("fetch", async () => Response.json(data));
  await expect(plan(gist)?.render(document.createElement("div"), signal)).rejects.toThrow(
    "load_failed",
  );
});
it.each([null, "x".repeat(1048577)])("空または過大な応答は拒否する", async (body) => {
  vi.stubGlobal("fetch", async () => new Response(body));
  await expect(plan(gist)?.render(document.createElement("div"), signal)).rejects.toThrow(
    "load_failed",
  );
});

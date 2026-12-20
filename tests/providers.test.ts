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
it.each(["", "?file=a%26b"])("Gist は隔離した公式スクリプトで表示する %s", async (query) => {
  const host = document.createElement("div");
  document.body.append(host);
  const done = plan(gist + query)?.render(host, signal);
  const frame = host.querySelector("iframe");
  expect.assert(frame);
  expect(frame.srcdoc).toContain(gist + ".js" + query);
  expect(frame.getAttribute("sandbox")).not.toContain("allow-same-origin");
  window.dispatchEvent(
    new MessageEvent("message", {
      source: frame.contentWindow,
      origin: "null",
      data: { height: 123 },
    }),
  );
  await done;
  expect(frame.height).toBe("123");
  host.remove();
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

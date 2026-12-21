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

const playlistId = "PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs";
const loomId = "55d97a35530c4db5ab2b691514b4f39c";
const listSrc = "https://www.youtube-nocookie.com/embed/videoseries?list=" + playlistId;
const player = "https://player.vimeo.com/video/123456789";
const hash = "abcdef1234";
it.each([
  [
    "https://www.youtube-nocookie.com/embed/" + video + "?start=4&autoplay=1",
    "https://www.youtube-nocookie.com/embed/" + video + "?start=4",
  ],
  ...["www.youtube.com", "www.youtube-nocookie.com"].flatMap((host) => [
    ["https://" + host + "/embed?listType=playlist&list=" + playlistId, listSrc],
    ["https://" + host + "/embed/videoseries?list=" + playlistId, listSrc],
  ]),
  ["https://www.vimeo.com/123456789", player],
  ["https://vimeo.com/123456789/" + hash + "?share=copy", player + "?h=" + hash],
  ["https://www.vimeo.com/123456789/" + hash + "/", player + "?h=" + hash],
  [player + "?h=" + hash + "&autoplay=1", player + "?h=" + hash],
  [
    "https://miro.com/app/live-embed/uXjVPZH3NrA=/?moveToViewport=1",
    "https://miro.com/app/live-embed/uXjVPZH3NrA=/",
  ],
  ...["www.loom.com", "loom.com"].flatMap((host) =>
    ["share", "embed"].map((kind) => [
      "https://" + host + "/" + kind + "/" + loomId + "?sid=abc",
      "https://www.loom.com/embed/" + loomId,
    ]),
  ),
])("公式 URL に正規化し再入力しても同じ結果になる %s", async (input, expected) => {
  await Promise.all(
    [input, expected].map(async (url) => {
      const item = plan(url);
      expect.assert(item);
      const box = document.createElement("div");
      await item.render(box, signal);
      expect(box.querySelector("iframe")?.src).toBe(expected);
    }),
  );
});
it.each(
  (
    [
      ["track", 152],
      ["episode", 152],
      ["album", 352],
      ["artist", 352],
      ["playlist", 352],
      ["show", 352],
    ] as const
  ).flatMap(([kind, height]) =>
    ["", "intl-ja/", "embed/"].map((prefix) => ({
      kind,
      prefix,
      height,
    })),
  ),
)("Spotify の $prefix$kind を同じプレイヤーへ変換する", async ({ kind, prefix, height }) => {
  const path = kind + "/0123456789abcdefghijAB";
  const url = "https://open.spotify.com/" + prefix + path + "/?si=tracking";
  const item = plan(url);
  expect.assert(item);
  expect(item).toMatchObject({ provider: "spotify", recommendedHeight: height });
  expect(plan(url, "&height=277")).toMatchObject({ recommendedHeight: 277 });
  const box = document.createElement("div");
  await item.render(box, signal);
  expect(box.querySelector("iframe")?.src).toBe("https://open.spotify.com/embed/" + path);
});
it.each([
  "https://www.youtube-nocookie.com/watch?v=" + video,
  "https://www.youtube-nocookie.com/playlist?list=" + playlistId,
  "https://www.youtube-nocookie.com/embed/videoseries",
  "https://www.youtube.com/embed?listType=user_uploads&list=" + playlistId,
  "https://www.youtube.com/embed?listType=playlist&list=x",
  "https://youtu.be/embed?listType=playlist&list=" + playlistId,
  "https://player.vimeo.com/123456789",
  "https://vimeo.com/video/123456789",
  "https://vimeo.com/123456789/invalid",
  player + "?h=abc",
  player + "?h=",
  player + "?h=abcdefghij",
  player + "?h=" + hash + "&h=" + hash,
  "https://player.vimeo.com.evil/video/123456789",
  "https://loom.com.evil/share/" + loomId,
  "https://open.spotify.com/intl-ja/embed/artist/0123456789abcdefghijAB",
  "https://open.spotify.com/embed/user/0123456789abcdefghijAB",
])("ホストやパス、識別子の不正な組み合わせを拒否する %s", (url) => {
  expect(plan(url)).toBeUndefined();
});

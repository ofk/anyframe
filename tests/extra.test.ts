// @vitest-environment jsdom
import { cases } from "./provider-cases";
import { select, catalog } from "../src/v1/providers";
import { beforeEach, it, expect, vi } from "vitest";
import { extras } from "../src/v1/providers/extra";
import { parse } from "../src/v1/params";
// jsdom ではレイアウトがないため、観測する枠の寸法を与える。
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly notify: () => void) {}
      observe(frame: HTMLIFrameElement) {
        Object.defineProperty(frame, "clientWidth", { value: 640 });
        Object.defineProperty(frame, "clientHeight", { value: 380 });
        this.notify();
      }
      disconnect() {}
    },
  );
  return () => vi.unstubAllGlobals();
});
it.each(extras)("$name の公式埋め込み形式を限定する", async (item) => {
  const url = new URL(item.example);
  const opts = parse("", false);
  const plan = item.match(url, opts);
  expect.assert(plan);
  const host = document.createElement("div");
  vi.stubGlobal("fetch", async () => Response.json({ did: "did:plc:z72i7hdynmk6r22z27h6tvur" }));
  await plan.render(host, new AbortController().signal);
  vi.unstubAllGlobals();
  expect(host.querySelector("iframe")?.src).toMatch(/^https:\/\//);
  expect(item.match(new URL("/invalid", url), opts)).toBeUndefined();
  expect(item.match(url, parse("height=233&ratio=1", false))).toBeDefined();
});
it("地図の必須項目と CodePen の許可項目を確認する", () => {
  for (const item of extras) {
    const url = new URL(item.example);
    url.hash = "";
    url.search = "?default-tab=js";
    const opts = parse("", false);
    expect(Boolean(item.match(url, opts))).toBe(item.id !== "osm");
    expect(item.match(new URL("https://example.org"), opts)).toBeUndefined();
  }
});
function render(url: string) {
  const plan = select(parse(new URLSearchParams({ url }).toString(), false));
  expect.assert(plan);
  const host = document.createElement("div");
  const done = plan.render(host, new AbortController().signal);
  return done.then(() => host);
}
it("非表示の地図は読み込まず中止時に監視を解除する", async () => {
  const disconnect = vi.fn<() => void>();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly notify: () => void) {}
      observe() {
        this.notify();
      }
      disconnect = disconnect;
    },
  );
  const control = new AbortController();
  const host = document.createElement("div");
  const plan = select(
    parse("url=" + encodeURIComponent("https://www.openstreetmap.org/#map=15/0/0"), false),
  );
  await plan?.render(host, control.signal);
  expect(host.querySelector("iframe")?.hasAttribute("src")).toBe(false);
  expect(disconnect).not.toHaveBeenCalled();
  control.abort();
  expect(disconnect).toHaveBeenCalledOnce();
});
it("OpenStreetMap は中心座標を保持し、ズームが上がると表示範囲を半分にする", async () => {
  async function bounds(zoom: number) {
    const host = await render("https://www.openstreetmap.org/#map=" + zoom + "/-35.66/139.75");
    const frame = host.querySelector("iframe");
    expect.assert(frame);
    const url = new URL(frame.src);
    expect(url.pathname).toBe("/export/embed.html");
    return url.searchParams.get("bbox")?.split(",").map(Number);
  }
  const box = await bounds(15);
  expect.assert(box);
  expect(Number(box[2]) - Number(box[0])).toBeLessThanOrEqual((640 * 360) / (256 * 2 ** 15));
  expect(box[0]).toBeCloseTo(139.73627, 5);
  expect(box[1]).toBeCloseTo(-35.66663, 4);
  expect(box[2]).toBeCloseTo(139.76373, 5);
  expect(box[3]).toBeCloseTo(-35.65337, 4);
  expect((await bounds(16))?.[0]).toBeCloseTo(139.74313, 5);
});
it.each([
  [
    "https://docs.google.com/presentation/d/e/2PACX-123/pub?start=true",
    "https://docs.google.com/presentation/d/e/2PACX-123/embed?start=true",
  ],
  [
    "https://docs.google.com/presentation/d/test_ID/edit?usp=sharing#slide=id.p1",
    "https://docs.google.com/presentation/d/test_ID/embed?slide=id.p1",
  ],
  [
    "https://docs.google.com/presentation/d/test_ID/preview",
    "https://docs.google.com/presentation/d/test_ID/embed",
  ],
  [
    "https://www.slideshare.net/slideshow/abc-2011/123?foo=bar",
    "https://www.slideshare.net/slideshow/embed_code/123",
  ],
  [
    "https://www.openstreetmap.org/#map=0/0/0",
    "https://www.openstreetmap.org/export/embed.html?bbox=-180%2C-85.051128779807%2C180%2C85.051128779807",
  ],
  [
    "https://docs.google.com/presentation/d/e/2PACX-123/pubembed?start=false",
    "https://docs.google.com/presentation/d/e/2PACX-123/pubembed?start=false",
  ],
  [
    "https://www.openstreetmap.org/export/embed.html?bbox=139.7465373916626%2C35.65%2C139.76%2C35.67",
    "https://www.openstreetmap.org/export/embed.html?bbox=139.7465373916626%2C35.65%2C139.76%2C35.67",
  ],
  [
    "https://www.google.com/maps/embed?pb=!1m3!2s東京",
    "https://www.google.com/maps/embed?pb=%211m3%212s%E6%9D%B1%E4%BA%AC",
  ],
  ["https://www.nicovideo.jp/watch/sm9?ref=abc", "https://embed.nicovideo.jp/watch/sm9"],
  ["https://www.docswell.com/slide/5PR21G/embed", "https://www.docswell.com/slide/5PR21G/embed"],
  [
    "https://www.slideshare.net/slideshow/embed_code/key/6PCWPGFw9SwsAY",
    "https://www.slideshare.net/slideshow/embed_code/key/6PCWPGFw9SwsAY",
  ],
  ["https://nico.ms/so12345", "https://embed.nicovideo.jp/watch/so12345"],
  ["https://note.com/ruindig/n/n523d7ec4d403?x=y", "https://note.com/embed/notes/n523d7ec4d403"],
  [
    "https://www.docswell.com/s/keima_napo/5PR21G-2026-04-15-222046",
    "https://www.docswell.com/slide/5PR21G/embed",
  ],
  [
    "https://soundcloud.com/forss/flickermood",
    "https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fforss%2Fflickermood",
  ],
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
  "https://www.openstreetmap.org/export/embed.html",
  "https://www.openstreetmap.org/export/embed.html?bbox=bad",
  "https://www.openstreetmap.org/#map=15/91/0",
  "https://www.openstreetmap.org/#map=15/0/-181",
  "https://www.openstreetmap.org/#map=99/0/0",
  "https://www.openstreetmap.org/#map=10/bad/0",
  "https://www.openstreetmap.org/?bbox=0,0,1,1",
  "https://docs.google.com/presentation/d/e/abc/edit",
  "https://docs.google.com/presentation/d/abc/pub",
  "https://www.slideshare.net/slideshow/a/123/evil",
  "https://www.nicovideo.jp/watch/sm9/evil",
  "https://nico.ms/watch/sm9",
  "https://note.com/a/n/nxyz",
  "https://www.docswell.com/s/a/ABC",
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  "https://www.google.com/maps/embed?pb=bad",
  "https://codepen.io.fake/user/pen/Abc",
  "https://codepen.io/user/pen/Abc/extra",
  "https://codepen.io/user/pen/a%2Fb",
  "https://www.figma.com/design/a%2Fb/test",
  "https://www.figma.com/design/key/file/extra",
  "https://www.figma.com.evil/design/key/name",
])("偽装や不正なパスを拒否する %s", (url) => {
  expect(select(parse(new URLSearchParams({ url }).toString(), false))).toBeUndefined();
});
it.each([
  [
    "https://www.instagram.com/p/abc/",
    "https://www.instagram.com",
    JSON.stringify({ type: "MEASURE", details: { height: 222 } }),
  ],
  [
    "https://note.com/ruindig/n/n523d7ec4d403",
    "https://note.com",
    "height::https://note.com/embed/notes/n523d7ec4d403::232",
  ],
  [
    "https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3n4xmoj7k2c26",
    "https://embed.bsky.app",
    { height: 222 },
  ],
] as const)("%s の本人による高さ通知だけを採用する", async (url, origin, data) => {
  const host = document.createElement("div");
  document.body.append(host);
  const plan = select(parse("url=" + url, false));
  expect(plan?.sizing).toBe("content");
  await plan?.render(host, new AbortController().signal);
  const frame = host.querySelector("iframe");
  expect.assert(frame);
  const source = frame.contentWindow;
  frame.height = "200";
  const initialHeight = frame.height;
  for (const bad of [
    null,
    {},
    { height: 0 },
    { height: 99999 },
    "bad",
    "null",
    '{"type":"MEASURE"}',
    '{"type":"LOADING"}',
    "height::fake::222",
    "height::https://note.com/embed/notes/n523d7ec4d403::10",
  ]) {
    window.dispatchEvent(new MessageEvent("message", { source, origin, data: bad }));
  }
  window.dispatchEvent(new MessageEvent("message", { origin, data }));
  window.dispatchEvent(
    new MessageEvent("message", { source, origin: "https://example.org", data }),
  );
  expect(frame.height).toBe(initialHeight);
  window.dispatchEvent(new MessageEvent("message", { source, origin, data }));
  expect(frame.height).toBe("222");
  host.remove();
});
it("Bluesky のハンドルを DID に解決し、不正な結果を拒否する", async () => {
  const url = "https://bsky.app/profile/bsky.app/post/3n4xmoj7k2c26";
  const did = "did:plc:z72i7hdynmk6r22z27h6tvur";
  const request = vi
    .fn<() => Promise<Response>>()
    .mockResolvedValueOnce(Response.json({ did }))
    .mockResolvedValueOnce(Response.json({ did: "bad" }))
    .mockResolvedValueOnce(new Response(null, { status: 404 }));
  vi.stubGlobal("fetch", request);
  expect((await render(url)).querySelector("iframe")?.src).toBe(
    "https://embed.bsky.app/embed/" + did + "/app.bsky.feed.post/3n4xmoj7k2c26",
  );
  await expect(render(url)).rejects.toThrow("load_failed");
  await expect(render(url)).rejects.toThrow("not_found");
  vi.unstubAllGlobals();
});

it.each([
  [
    "tiktok",
    "https://www.tiktok.com/@scout2015/video/6718335390845095173",
    "https://www.tiktok.com/player/v1/6718335390845095173",
  ],
  [
    "standfm",
    "https://stand.fm/episodes/640802374fb050173b3c6e97",
    "https://stand.fm/embed/episodes/640802374fb050173b3c6e97",
  ],
  [
    "applepodcasts",
    "https://podcasts.apple.com/jp/podcast/id1550243290",
    "https://embed.podcasts.apple.com/jp/podcast/id1550243290",
  ],
  [
    "googleforms",
    "https://docs.google.com/forms/d/e/1FAIpQLExampleForAnyframeFormTests/viewform",
    "https://docs.google.com/forms/d/e/1FAIpQLExampleForAnyframeFormTests/viewform?embedded=true",
  ],
  [
    "youtube",
    "https://www.youtube.com/playlist?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs",
    "https://www.youtube-nocookie.com/embed/videoseries?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs",
  ],
  [
    "instagram",
    "https://www.instagram.com/reel/DeTUk4sDSp-/",
    "https://www.instagram.com/reel/DeTUk4sDSp-/embed/",
  ],
  [
    "applepodcasts",
    "https://podcasts.apple.com/jp/podcast/ゆる言語学ラジオ/id1550243290?i=1000557221961",
    "https://embed.podcasts.apple.com/jp/podcast/id1550243290?i=1000557221961",
  ],
  [
    "spotify",
    "https://open.spotify.com/episode/4SIKOVzMKAFXvvofeFlM7y",
    "https://open.spotify.com/embed/episode/4SIKOVzMKAFXvvofeFlM7y",
  ],
  [
    "spotify",
    "https://open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
    "https://open.spotify.com/embed/album/1ATL5GLyefJaxhQzSPVrLX",
  ],
  [
    "spotify",
    "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
    "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M",
  ],
  [
    "spotify",
    "https://open.spotify.com/show/1VXcH8QHkjRcTCEd88U3ti",
    "https://open.spotify.com/embed/show/1VXcH8QHkjRcTCEd88U3ti",
  ],
])("%s の共有 URL から許可された宛先だけを使う %s", async (provider, url, target) => {
  const input = new URL(url);
  input.searchParams.set("si", "ignore");
  const plan = select(parse(new URLSearchParams({ url: input.href }).toString(), false));
  expect(plan?.provider).toBe(provider);
  expect((await render(input.href)).querySelector("iframe")?.src).toBe(target);
});
it.each([
  "https://www.tiktok.com/@name/video/123abc",
  "https://www.tiktok.com.fake/@name/video/6718335390845095173",
  "https://stand.fm/episodes/640802374fb050173b3c6e97/live",
  "https://podcasts.apple.com/jp/podcast/name/id123?i=oops",
  "https://podcasts.apple.com/jp/podcast/idbogus",
  "https://docs.google.com/forms/d/abc/edit",
  "https://docs.google.com/forms/d/e/abcdef/formResponse",
  "https://open.spotify.com/user/4cOdK2wGLETKBW3PvgPWqT",
  "https://www.youtube.com/playlist?list=bad",
  "https://www.youtube.com/playlist",
  "https://youtu.be/playlist?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs",
  "https://www.instagram.com/reel/abc/other",
])("未対応の共有形式は拒否する %s", (url) => {
  expect(select(parse(new URLSearchParams({ url }).toString(), false))).toBeUndefined();
});
it("動画の開始位置と再生リストを併用できる", async () => {
  const host = await render(
    "https://youtu.be/jNQXAC9IVRw?t=15&list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs",
  );
  expect(host.querySelector("iframe")?.src).toBe(
    "https://www.youtube-nocookie.com/embed/jNQXAC9IVRw?start=15&list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs",
  );
});
it("公開フォームは共有リンクでも高さを上書きできる", () => {
  const url =
    "https://docs.google.com/forms/d/e/1FAIpQLExampleForAnyframeFormTests/viewform?usp=publish-editor";
  expect(select(parse(new URLSearchParams({ url }).toString(), false))).toMatchObject({
    provider: "googleforms",
    recommendedHeight: 1200,
  });
  expect(
    select(parse(new URLSearchParams({ url, height: "650" }).toString(), false)),
  ).toMatchObject({ recommendedHeight: 650 });
});

it("note は表示を保ち、最後の幅の有効な通知だけで高さを更新する", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const control = new AbortController();
  const plan = select(parse("url=https://note.com/a/n/n523d7ec4d403", false));
  await plan?.render(host, control.signal);
  const frame = host.querySelector("iframe");
  expect.assert(frame);
  const reload = vi.spyOn(frame, "src", "set");
  let width = 0;
  Object.defineProperty(frame, "clientWidth", { get: () => width });
  const resize = (value: number) => {
    width = value;
    window.dispatchEvent(new Event("resize"));
  };
  const measured = () => host.querySelector<HTMLIFrameElement>("iframe[aria-hidden]");
  const send = (source: MessageEventSource | null, origin = "https://note.com", total = 234) =>
    window.dispatchEvent(
      new MessageEvent("message", { source, origin, data: "height::" + frame.src + "::" + total }),
    );
  vi.useFakeTimers();
  try {
    expect(frame.height).toBe("200");
    resize(0);
    vi.advanceTimersByTime(201);
    expect(measured()).toBeNull();
    resize(320);
    resize(330);
    vi.advanceTimersByTime(199);
    expect(measured()).toBeNull();
    vi.advanceTimersByTime(1);
    const old = measured();
    expect.assert(old);
    const stale = old.contentWindow;
    resize(360);
    vi.advanceTimersByTime(200);
    expect(old.isConnected).toBe(false);
    const probe = measured();
    expect.assert(probe);
    send(stale);
    send(probe.contentWindow, "https://example.org");
    expect(frame.height).toBe("200");
    send(probe.contentWindow);
    expect(frame.height).toBe("224");
    expect(measured()).toBeNull();
    resize(0);
    vi.advanceTimersByTime(250);
    expect(measured()).toBeNull();
    resize(355);
    vi.advanceTimersByTime(200);
    const outdated = measured();
    expect.assert(outdated);
    width = 358;
    send(outdated.contentWindow, undefined, 310);
    expect(frame.height).toBe("224");
    resize(370);
    vi.advanceTimersByTime(10200);
    expect(measured()).toBeNull();
    expect(frame.height).toBe("224");
    resize(410);
    vi.advanceTimersByTime(200);
    control.abort();
    expect(measured()).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  } finally {
    control.abort();
    host.remove();
    vi.useRealTimers();
    reload.mockRestore();
  }
});
it("Bluesky では短時間の縮小をまとめ、後続の拡大を優先する", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const control = new AbortController();
  const plan = select(
    parse(
      "url=https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3n4xmoj7k2c26",
      false,
    ),
  );
  await plan?.render(host, control.signal);
  const frame = host.querySelector("iframe");
  expect.assert(frame);
  const send = (height: number) =>
    window.dispatchEvent(
      new MessageEvent("message", {
        source: frame.contentWindow,
        origin: "https://embed.bsky.app",
        data: { height },
      }),
    );
  vi.useFakeTimers();
  try {
    send(298);
    vi.advanceTimersByTime(320);
    expect(frame.height).toBe("400");
    send(810);
    expect(frame.height).toBe("810");
    vi.runAllTimers();
    expect(frame.height).toBe("810");
    send(299);
    vi.runAllTimers();
    expect(frame.height).toBe("299");
    send(200);
    control.abort();
    vi.runAllTimers();
    expect(frame.height).toBe("299");
  } finally {
    control.abort();
    host.remove();
    vi.useRealTimers();
  }
});
async function googlePb(path: string) {
  const host = await render("https://www.google.com/maps" + path);
  const frame = host.querySelector("iframe");
  expect.assert(frame);
  const url = new URL(frame.src);
  expect(url.origin + url.pathname).toBe("https://www.google.com/maps/embed");
  return url.searchParams.get("pb");
}
it("Google マップの中心だけの URL にピンは付けない", async () => {
  const value = await googlePb("/@35.65858,139.74543,15z?entry=ttu");
  expect(value).toMatch(/^!1m5!1m4!1m3!1d[\d.]+!2d139\.74543!3d35\.65858$/);
  expect(Number(value?.split("!1d")[1]?.split("!")[0])).toBeCloseTo(
    (6078.27749055323 * 380) / 360,
    8,
  );
});
it.each([
  ["/search/?api=1&query=0%2C30", "!3m2!1m1!2s0.0000000 30.0000000"],
  ["?q=-33.8688,151.2093&z=12", "!2d151.2093!3d-33.8688!3m2!1m1!2s-33.8688000 151.2093000"],
  [
    "/place/35.65858,139.74543/@35.65858,139.74043,15z",
    "!2d139.74043!3d35.65858!3m2!1m1!2s35.6585800 139.7454300",
  ],
  ["/@?api=1&map_action=map&center=60.17,24.94&zoom=17&basemap=satellite", "!2d24.94!3d60.17!5e1"],
  ["/@?api=1&map_action=map&center=0,0", "!2d0!3d0"],
  ["/@0,0,12.5z/data=!3m1!1e3", "!2d0!3d0!5e1"],
  ["?cid=5195627782660688349", "!1m3!3m2!1m1!1s0x0:0x481a93f0d2a409dd"],
  ["?ftid=0x123%3A0xabc", "!1m3!3m2!1m1!1s0x123:0xabc"],
  [
    "/place/Tower/@35,139,16z/data=!4m5!3m4!1s0x123:0xabc!8m2!3d35!4d139",
    "!2d139!3d35!3m2!1m1!1s0x123:0xabc",
  ],
  ["/place/Tower/@35,139,16z/data=!3d35.1!4d139.2", "!2s35.1000000 139.2000000"],
] as const)("Google マップの選択位置と種別を反映する %s", async (path, expected) => {
  expect(await googlePb(path)).toContain(expected);
});
it.each([
  "/@86,0,15z",
  "/@0,-181,15z",
  "/@0,0,23z",
  "/@0,0,15z/evil",
  "/place/Tokyo",
  "/place/Tower/@35,139,16z/data=!1s0xZZ:0x123",
  "/place/Tower/@95,139,16z/data=!1s0x123:0xabc",
  "/@?api=1&map_action=map",
  "/place/Tokyo/@35,139,15z",
  "/dir/A/B/@35,139,15z",
  "?cid=0",
  "?cid=18446744073709551616",
  "?cid=abc",
  "?ftid=0xabc:0x1!5e1",
  "?q=Tokyo",
  "?q=1,2&z=abc",
  "/@?map_action=pano&center=30,20",
  "/embed",
  "/search/?api=1&query=91,0",
])("変換できない Google マップを拒否する %s", (path) => {
  const url = "https://www.google.com/maps" + path;
  expect(select(parse(new URLSearchParams({ url }).toString(), false))).toBeUndefined();
});
it.each([
  ["ja-JP", "!5m2!1sja!2sjp"],
  ["en", "!5m1!1sen"],
] as const)("Google マップの生成時に言語指定 %s を反映する", async (lang, suffix) => {
  const url = "https://www.google.com/maps/@35,139,12z";
  const plan = select(parse(new URLSearchParams({ url, lang }).toString(), false));
  const host = document.createElement("div");
  await plan?.render(host, new AbortController().signal);
  const src = host.querySelector("iframe")?.src;
  expect.assert(src);
  expect(new URL(src).searchParams.get("pb")?.endsWith(suffix)).toBe(true);
});

function notifyGist(box: HTMLElement) {
  const gist = box.querySelector("iframe[srcdoc]");
  if (gist instanceof HTMLIFrameElement)
    window.dispatchEvent(
      new MessageEvent("message", {
        source: gist.contentWindow,
        origin: "null",
        data: { height: 123 },
      }),
    );
}
async function publicSample(url: string) {
  return url.startsWith("https://raw.githubusercontent.com/")
    ? new Response("a\nb\nc\nd\ne")
    : Response.json({ did: "did:plc:z72i7hdynmk6r22z27h6tvur" });
}
const unchanged = cases.filter(
  ({ id }) => !catalog.find((item) => item.id === id)?.parameters.includes("privacy"),
);
it.each(unchanged)("$id では privacy の指定で送信先や設定が変わらない", async ({ urls }) => {
  // 外部 API と Gist の読み込み通知を固定し、生成する公式フレームを比較する。
  vi.stubGlobal("fetch", publicSample);
  async function snapshot(url: string, privacy: string) {
    const opts = parse(new URLSearchParams({ url }).toString() + privacy, false);
    const item = select(opts);
    expect.assert(item);
    const box = document.createElement("div");
    document.body.append(box);
    const control = new AbortController();
    try {
      const done = item.render(box, control.signal);
      notifyGist(box);
      await done;
      return box.innerHTML;
    } finally {
      control.abort();
      box.remove();
    }
  }
  await Promise.all(
    urls.map(async (url) => {
      const [defaultFrame, enhanced, standard] = await Promise.all(
        ["", "&privacy=enhanced", "&privacy=standard"].map((param) => snapshot(url, param)),
      );
      expect(enhanced).toBe(defaultFrame);
      expect(standard).toBe(defaultFrame);
    }),
  );
});

import { carryParameters, parameterNames } from "./parameters.ts";
import { googleMap } from "./google-maps.ts";
import type { Provider } from "./index.ts";
import { listen } from "./height.ts";
import { Failure } from "../engine.ts";
const did = /^did:plc:[a-z2-7]{24}$/;
async function resolveHandle(handle: string, signal: AbortSignal) {
  const response = await fetch(
    "https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=" + handle,
    { credentials: "omit", redirect: "error", signal },
  );
  if (!response.ok) throw new Failure("not_found");
  const value: unknown = await response.json();
  if (
    !value ||
    typeof value !== "object" ||
    !("did" in value) ||
    typeof value.did !== "string" ||
    !did.test(value.did)
  )
    throw new Failure("load_failed");
  return value.did;
}
// note は読み込み時だけ高さを通知する。表示中のカードを再読み込みせず、計測用の枠だけを作り直す。
function refreshNote(frame: HTMLIFrameElement, signal: AbortSignal) {
  let width = frame.clientWidth;
  let timer: number | undefined;
  let measuring: AbortController | undefined;
  function cancel() {
    window.clearTimeout(timer);
    measuring?.abort();
  }
  function measure() {
    const probe = document.createElement("iframe");
    probe.title = frame.title;
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;top:0;left:0";
    probe.style.width = width + "px";
    probe.height = frame.height;
    probe.referrerPolicy = frame.referrerPolicy;
    probe.src = frame.src;
    const control = new AbortController();
    measuring = control;
    control.signal.addEventListener("abort", () => probe.remove());
    listen(probe, "https://note.com", control.signal, () => {
      if (frame.clientWidth === width) frame.height = probe.height;
      cancel();
    });
    timer = window.setTimeout(cancel, 10000);
    frame.after(probe);
  }
  window.addEventListener(
    "resize",
    () => {
      if (width === frame.clientWidth) return;
      cancel();
      width = frame.clientWidth;
      if (width > 0) timer = window.setTimeout(measure, 200);
    },
    { signal },
  );
  signal.addEventListener("abort", cancel);
}
// Web メルカトルで枠の実寸を公式 iframe の表示範囲に変換する。
function mapBounds(hash: string) {
  const match = /^#map=(\d{1,2})\/(-?\d{1,2}(?:\.\d+)?)\/(-?\d{1,3}(?:\.\d+)?)(?:&|$)/.exec(hash);
  if (!match) return undefined;
  const zoom = Number(match[1]);
  const lat = Number(match[2]);
  const lon = Number(match[3]);
  if (zoom > 22 || Math.abs(lat) > 85.05112878 || Math.abs(lon) > 180) return undefined;
  const radians = Math.PI / 180;
  // 座標の丸めで範囲が枠を超えると公式地図のズームが一段下がる。
  const scale = (360 / (256 * 2 ** zoom)) * (1 - 1e-7);
  const y = Math.asinh(Math.tan(lat * radians));
  const latitude = (pixels: number) =>
    Math.atan(Math.sinh(Math.max(-Math.PI, Math.min(Math.PI, y + pixels * scale * radians)))) /
    radians;
  return (width: number, height: number) =>
    [
      Math.max(-180, lon - (width / 2) * scale),
      latitude(-height / 2),
      Math.min(180, lon + (width / 2) * scale),
      latitude(height / 2),
    ]
      .map((value) => value.toFixed(12).replace(/\.?0+$/, ""))
      .join(",");
}
function contentPath(id: string, path: string) {
  if (id === "slides")
    return path
      .replace(/^\/presentation\/d\/e\/([\w-]+)\/pub\/?$/, "/presentation/d/e/$1/embed")
      .replace(
        /^\/presentation\/d\/([\w-]+)\/(?:edit|preview|view|present)\/?$/,
        "/presentation/d/$1/embed",
      );
  if (id === "slideshare")
    return path.replace(
      /^\/slideshow\/(?:[\w.-]|%[\da-fA-F]{2})+\/([1-9]\d{0,15})\/?$/,
      "/slideshow/embed_code/$1",
    );
  return path;
}
const originals = new Map([["speakerdeck", "https://speakerdeck.com/fmerian/shortcuts"]]);
function embed(
  id: string,
  name: string,
  pattern: string | string[],
  sample: string,
  path: RegExp,
  target: string,
  height: number,
  documentation: string,
  options: string[] = [],
): Provider {
  const origin = new URL(sample).origin;
  const originalUrl = originals.get(id);
  const dynamic = ["note", "instagram", "bluesky"].includes(id);
  const sizing = dynamic ? "content" : height ? "fixed" : "ratio";
  const urlPatterns = [pattern].flat().map((part) => origin + part);
  if (id === "docswell") urlPatterns.push(origin + "/slide/{id}/embed");
  if (id === "nicovideo") urlPatterns.push("https://nico.ms/{id}");
  return {
    id,
    name,
    hosts: id === "nicovideo" ? ["www.nicovideo.jp", "nico.ms"] : [new URL(sample).hostname],
    ...(originalUrl ? { embedOnly: true, originalUrl } : {}),
    example: sample,
    ...(dynamic ? { initialHeight: height } : {}),
    parameters: dynamic ? [] : [height ? "height" : "ratio", ...options, ...parameterNames(id)],
    documentation,
    sizing,
    urlPatterns,
    match(url, opts) {
      const short = id === "nicovideo" && url.origin === "https://nico.ms";
      const pathname = short ? "/watch" + url.pathname : contentPath(id, url.pathname);
      const matcher =
        id === "docswell" && pathname.startsWith("/slide/")
          ? /^\/slide\/([A-Z0-9]{6})\/embed$/
          : path;
      if ((!short && url.origin !== origin) || !matcher.test(pathname)) return undefined;
      const dest = new URL(pathname.replace(matcher, target));
      carryParameters(id, url, dest);
      let defaultHeight = height;
      if (id === "applepodcasts") {
        const episode = url.searchParams.get("i");
        if (episode !== null) {
          if (!/^[1-9]\d{0,15}$/.test(episode)) return undefined;
          dest.searchParams.set("i", episode);
          defaultHeight = 175;
        }
      }
      if (id === "spotify" && /^\/embed\/(album|artist|playlist|show)\//.test(dest.pathname))
        defaultHeight = 352;
      if (id === "codepen") {
        const tab = url.searchParams.get("default-tab");
        if (tab && /^(?:html|css|js|result)(?:,result)?$/.test(tab))
          dest.searchParams.set("default-tab", tab);
      }
      if (id === "figma") {
        const node = url.searchParams.get("node-id")?.replace(":", "-");
        if (node && /^\d+-\d+$/.test(node)) dest.searchParams.set("node-id", node);
      }
      const bounds = id === "osm" && pathname === "/" ? mapBounds(url.hash) : undefined;
      if (id === "osm" && !bounds) {
        if (pathname === "/") return undefined;
        const box = url.searchParams.get("bbox");
        if (!box || !/^(-?\d{1,3}(?:\.\d{1,17})?,){3}-?\d{1,3}(?:\.\d{1,17})?$/.test(box))
          return undefined;
        dest.searchParams.set("bbox", box);
      }
      const generatedMap =
        id === "maps" && pathname !== "/maps/embed" ? googleMap(url, opts.lang) : undefined;
      if (id === "maps" && !generatedMap) {
        if (pathname !== "/maps/embed") return undefined;
        const pb = url.searchParams.get("pb");
        if (!pb || !/^![\p{L}\p{N}!.%_:+,() -]+$/u.test(pb)) return undefined;
        dest.searchParams.set("pb", pb);
      }
      const size = dynamic
        ? { sizing: "content" as const }
        : height
          ? { sizing: "fixed" as const, recommendedHeight: opts.height ?? defaultHeight }
          : {
              sizing: "ratio" as const,
              ratio: opts.ratio ?? (id === "tiktok" ? 9 / 16 : id === "docswell" ? 4 / 3 : 16 / 9),
            };
      return {
        provider: id,
        ...size,
        async render(root, signal) {
          const frame = document.createElement("iframe");
          frame.title = name;
          if (id === "tiktok") frame.className = "portrait";
          if (id === "note" || id === "bluesky") frame.className = id;
          if (!opts.height && (id === "standfm" || id === "googleforms")) frame.className = id;
          const actor = pathname.split("/")[2];
          if (id === "bluesky" && actor && !did.test(actor)) {
            const resolved = await resolveHandle(actor, signal);
            frame.src = dest.href.replace("/embed/" + actor + "/", "/embed/" + resolved + "/");
          } else if (!bounds && !generatedMap) frame.src = dest.href;
          if (dynamic) listen(frame, dest.origin, signal);
          frame.referrerPolicy = "strict-origin-when-cross-origin";
          frame.allow = "fullscreen; encrypted-media; picture-in-picture";
          if (size.sizing !== "ratio") frame.height = String(size.recommendedHeight ?? height);
          else frame.style.aspectRatio = String(size.ratio);
          root.append(frame);
          if (bounds || generatedMap) {
            // 初回だけ実測する。以後は公式地図に任せ、移動や拡大の結果を保つ。
            const observer = new ResizeObserver(() => {
              const { clientWidth, clientHeight } = frame;
              if (!clientWidth || !clientHeight) return;
              observer.disconnect();
              if (bounds) dest.searchParams.set("bbox", bounds(clientWidth, clientHeight));
              if (generatedMap) dest.searchParams.set("pb", generatedMap(clientHeight));
              frame.src = dest.href;
            });
            observer.observe(frame);
            signal.addEventListener("abort", () => observer.disconnect());
          }
          if (id === "note") refreshNote(frame, signal);
        },
      };
    },
  };
}
export const extras = [
  embed(
    "tiktok",
    "TikTok",
    "/@{user}/video/{id}",
    "https://www.tiktok.com/@scout2015/video/6718335390845095173",
    /^\/@[a-zA-Z0-9_.]{1,24}\/video\/([1-9]\d{15,19})\/?$/,
    "https://www.tiktok.com/player/v1/$1",
    0,
    "https://developers.tiktok.com/docs/en/embed-player",
  ),
  embed(
    "standfm",
    "stand.fm",
    "/episodes/{id}",
    "https://stand.fm/episodes/640802374fb050173b3c6e97",
    /^\/episodes\/([a-f0-9]{24})\/?$/,
    "https://stand.fm/embed/episodes/$1",
    182,
    "https://help.stand.fm/03-2",
  ),
  embed(
    "applepodcasts",
    "Apple Podcasts",
    ["/{country}/podcast/id{show}", "/{country}/podcast/{slug}/id{show}?i={episode}"],
    "https://podcasts.apple.com/jp/podcast/id1550243290",
    /^\/([a-z]{2})\/podcast\/(?:[^/]+\/)?id([1-9]\d{0,15})\/?$/,
    "https://embed.podcasts.apple.com/$1/podcast/id$2",
    450,
    "https://podcasters.apple.com/support/5619-apple-podcasts-embed-player",
    ["i"],
  ),
  embed(
    "googleforms",
    "Google Forms",
    "/forms/d/e/{id}/viewform",
    "https://docs.google.com/forms/d/e/1FAIpQLSd4Kedm-AlsaNGAR6IhKentMQmRD9PZuVarzYTD8797mvgzGQ/viewform",
    /^\/forms\/d\/e\/([\w-]{20,128})\/viewform\/?$/,
    "https://docs.google.com/forms/d/e/$1/viewform?embedded=true",
    1200,
    "https://support.google.com/docs/answer/2839588",
  ),

  embed(
    "osm",
    "OpenStreetMap",
    ["/#map={zoom}/{lat}/{lon}", "/export/embed.html?bbox={west,south,east,north}"],
    "https://www.openstreetmap.org/#map=15/35.66000/139.75000",
    /^\/(?:export\/embed\.html)?$/,
    "https://www.openstreetmap.org/export/embed.html",
    380,
    "https://wiki.openstreetmap.org/wiki/Export",
  ),
  embed(
    "maps",
    "Google Maps",
    [
      "/maps/@{lat},{lng},{zoom}z",
      "/maps?q={lat},{lng}&z={zoom}",
      "/maps/search/?api=1&query={lat},{lng}",
      "/maps/@?api=1&map_action=map&center={lat},{lng}&zoom={zoom}",
      "/maps/place/{place}/@{lat},{lng},{zoom}z/data={data}",
      "/maps?cid={cid}",
      "/maps?ftid={ftid}",
      "/maps/embed?pb={pb}",
    ],
    "https://www.google.com/maps/@35.65858,139.74543,15z",
    /^\/maps(?:\/.*)?$/,
    "https://www.google.com/maps/embed",
    380,
    "https://support.google.com/maps/answer/7101463",
    [
      "lang",
      "pb",
      "cid",
      "ftid",
      "q",
      "z",
      "t",
      "query",
      "map_action",
      "center",
      "zoom",
      "basemap",
    ],
  ),
  embed(
    "speakerdeck",
    "Speaker Deck",
    "/player/{id}",
    "https://speakerdeck.com/player/923574ea8b1b487a8625ae8012497051",
    /^\/player\/([a-f0-9]{32})$/,
    "https://speakerdeck.com/player/$1",
    0,
    "https://help.speakerdeck.com/",
  ),
  embed(
    "slideshare",
    "SlideShare",
    ["/slideshow/{slug}/{id}", "/slideshow/embed_code/{id}", "/slideshow/embed_code/key/{key}"],
    "https://www.slideshare.net/slideshow/business-quotes-for-2011/6435157",
    /^\/slideshow\/embed_code\/(key\/\w+|[1-9]\d{0,15})$/,
    "https://www.slideshare.net/slideshow/embed_code/$1",
    0,
    "https://support.scribd.com/",
  ),
  embed(
    "slides",
    "Google Slides",
    [
      "/presentation/d/e/{id}/pub",
      "/presentation/d/{id}/edit",
      "/presentation/d/{id}/view",
      "/presentation/d/{id}/preview",
      "/presentation/d/{id}/present",
      "/presentation/d/{id}/embed",
      "/presentation/d/e/{id}/embed",
      "/presentation/d/e/{id}/pubembed",
    ],
    "https://docs.google.com/presentation/d/e/2PACX-1vTsSj-oftLksGEKTkzCoBSIpzooO61ZMGAUzoGBv7u20OzMQK8ctX3gCpWTMm4UowrrWumFrdQsY0Cd/pub",
    /^\/presentation\/d\/(e\/[\w-]+\/(?:pubembed|embed)|[\w-]+\/embed)$/,
    "https://docs.google.com/presentation/d/$1",
    0,
    "https://support.google.com/docs/answer/183965",
  ),

  embed(
    "spotify",
    "Spotify",
    [
      ...["track", "album", "artist", "playlist", "show", "episode"].map(
        (type) => "/" + type + "/{id}",
      ),
      "/intl-{lang}/{type}/{id}",
      "/embed/{type}/{id}",
    ],
    "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
    /^\/(?:(?:intl-[a-z]{2}|embed)\/)?(track|album|artist|playlist|show|episode)\/([a-zA-Z0-9]{22})\/?$/,
    "https://open.spotify.com/embed/$1/$2",
    152,
    "https://developer.spotify.com/documentation/embeds",
  ),
  embed(
    "soundcloud",
    "SoundCloud",
    "/{user}/{track}",
    "https://soundcloud.com/forss/flickermood",
    /^\/([\w-]+)\/([\w-]+)\/?$/,
    "https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2F$1%2F$2",
    166,
    "https://developers.soundcloud.com/docs/api/html5-widget",
  ),
  embed(
    "codepen",
    "CodePen",
    "/{user}/pen/{id}",
    "https://codepen.io/chriscoyier/pen/gfdDu",
    /^\/([\w-]+)\/pen\/([a-zA-Z0-9]+)\/?$/,
    "https://codepen.io/$1/embed/$2",
    400,
    "https://blog.codepen.io/docs/embeds/",
    ["default-tab"],
  ),
  embed(
    "jsfiddle",
    "JSFiddle",
    "/{id}/",
    "https://jsfiddle.net/hw9rcLL8/",
    /^\/([a-zA-Z0-9]{8})\/$/,
    "https://jsfiddle.net/$1/embedded/",
    400,
    "https://docs.jsfiddle.net/embedding-fiddles",
  ),
  embed(
    "codesandbox",
    "CodeSandbox",
    "/s/{id}",
    "https://codesandbox.io/s/new",
    /^\/s\/([\w-]+)$/,
    "https://codesandbox.io/embed/$1",
    500,
    "https://codesandbox.io/docs/learn/browser-sandboxes/embedding",
  ),
  embed(
    "stackblitz",
    "StackBlitz",
    "/edit/{id}",
    "https://stackblitz.com/edit/angular",
    /^\/edit\/([\w-]+)$/,
    "https://stackblitz.com/edit/$1?embed=1",
    500,
    "https://developer.stackblitz.com/guides/integration/embedding",
  ),
  embed(
    "nicovideo",
    "ニコニコ動画",
    "/watch/{id}",
    "https://www.nicovideo.jp/watch/sm9",
    /^\/watch\/((?:sm|so|nm)?[1-9]\d{0,11})\/?$/,
    "https://embed.nicovideo.jp/watch/$1",
    0,
    "https://embed.nicovideo.jp/watch/sm9",
  ),
  embed(
    "note",
    "note",
    "/{user}/n/{key}",
    "https://note.com/ruindig/n/n523d7ec4d403",
    /^\/[\w-]+\/n\/(n[a-f0-9]{12})\/?$/,
    "https://note.com/embed/notes/$1",
    200,
    "https://www.help-note.com/hc/ja/articles/4402395202841",
  ),
  embed(
    "docswell",
    "Docswell",
    "/s/{user}/{id}-{slug}",
    "https://www.docswell.com/s/keima_napo/5PR21G-2026-04-15-222046",
    /^\/s\/[\w-]+\/([A-Z0-9]{6})(?:-[^/]+)?\/?$/,
    "https://www.docswell.com/slide/$1/embed",
    0,
    "https://www.docswell.com/",
  ),
  embed(
    "figma",
    "Figma",
    "/design/{key}",
    "https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4",
    /^\/design\/([a-zA-Z0-9]{1,128})(?:\/[^/]+)?\/?$/,
    "https://embed.figma.com/design/$1?embed-host=anyframe",
    520,
    "https://developers.figma.com/docs/embeds/embed-figma-file/",
    ["node-id"],
  ),
  embed(
    "instagram",
    "Instagram",
    ["/p/{code}/", "/reel/{code}/"],
    "https://www.instagram.com/p/CUbHfhpswxt/",
    /^\/(p|reel)\/([\w-]+)\/?$/,
    "https://www.instagram.com/$1/$2/embed/",
    600,
    "https://developers.facebook.com/docs/instagram-platform/oembed",
  ),
  embed(
    "bluesky",
    "Bluesky",
    "/profile/{handle-or-did}/post/{rkey}",
    "https://bsky.app/profile/bsky.app/post/3n4xmoj7k2c26",
    /^\/profile\/(did:plc:[a-z2-7]{24}|(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63})\/post\/([a-z2-7]{13})$/,
    "https://embed.bsky.app/embed/$1/app.bsky.feed.post/$2",
    400,
    "https://docs.bsky.app/docs/advanced-guides/oembed",
  ),
];

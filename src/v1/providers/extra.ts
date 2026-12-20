import type { Provider } from "./index.ts";
function embed(
  id: string,
  name: string,
  pattern: string,
  sample: string,
  path: RegExp,
  target: string,
  height: number,
  documentation: string,
  options: string[] = [],
): Provider {
  const origin = new URL(sample).origin;
  const sizing = height ? "fixed" : "ratio";
  return {
    id,
    name,
    hosts: [new URL(sample).hostname],
    example: sample,
    parameters: [height ? "height" : "ratio", ...options],
    documentation,
    sizing,
    urlPatterns: [origin + pattern],
    match(url, opts) {
      if (url.origin !== origin || !path.test(url.pathname)) return undefined;
      const dest = new URL(url.pathname.replace(path, target));
      if (id === "codepen") {
        const tab = url.searchParams.get("default-tab");
        if (tab && /^(?:html|css|js|result)(?:,result)?$/.test(tab))
          dest.searchParams.set("default-tab", tab);
      }
      if (id === "figma") {
        const node = url.searchParams.get("node-id");
        if (node && /^\d+-\d+$/.test(node)) dest.searchParams.set("node-id", node);
      }
      if (id === "osm") {
        const box = url.searchParams.get("bbox");
        if (!box || !/^(-?\d{1,3}(?:\.\d{1,8})?,){3}-?\d{1,3}(?:\.\d{1,8})?$/.test(box))
          return undefined;
        dest.searchParams.set("bbox", box);
      }
      if (id === "maps") {
        const pb = url.searchParams.get("pb");
        if (!pb || !/^![a-zA-Z0-9!.%_:+ -]+$/.test(pb)) return undefined;
        dest.searchParams.set("pb", pb);
      }
      const size = height
        ? { sizing: "fixed" as const, recommendedHeight: opts.height ?? height }
        : { sizing: "ratio" as const, ratio: opts.ratio ?? 16 / 9 };
      return {
        provider: id,
        ...size,
        async render(root) {
          const frame = document.createElement("iframe");
          frame.title = name;
          frame.src = dest.href;
          frame.referrerPolicy = "strict-origin-when-cross-origin";
          frame.allow = "fullscreen; encrypted-media; picture-in-picture";
          if (size.sizing === "fixed") frame.height = String(size.recommendedHeight);
          else frame.style.aspectRatio = String(size.ratio);
          root.append(frame);
        },
      };
    },
  };
}
export const extras = [
  embed(
    "vimeo",
    "Vimeo",
    "/{id}",
    "https://vimeo.com/76979871",
    /^\/(\d{1,12})$/,
    "https://player.vimeo.com/video/$1",
    0,
    "https://help.vimeo.com/",
  ),
  embed(
    "spotify",
    "Spotify",
    "/track/{id}",
    "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
    /^\/track\/([a-zA-Z0-9]{22})$/,
    "https://open.spotify.com/embed/track/$1",
    152,
    "https://developer.spotify.com/documentation/embeds",
  ),
  embed(
    "soundcloud",
    "SoundCloud",
    "/tracks/{id}",
    "https://api.soundcloud.com/tracks/293",
    /^\/tracks\/(\d+)$/,
    "https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F$1",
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
    "osm",
    "OpenStreetMap",
    "/export/embed.html?bbox={west,south,east,north}",
    "https://www.openstreetmap.org/export/embed.html?bbox=139.74,35.65,139.76,35.67",
    /^\/export\/embed\.html$/,
    "https://www.openstreetmap.org/export/embed.html",
    380,
    "https://wiki.openstreetmap.org/wiki/Export",
  ),
  embed(
    "maps",
    "Google Maps",
    "/maps/embed?pb={pb}",
    "https://www.google.com/maps/embed?pb=!1m3!2m2!1d139.75!2d35.66",
    /^\/maps\/embed$/,
    "https://www.google.com/maps/embed",
    380,
    "https://support.google.com/maps/answer/7101463",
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
    "docswell",
    "Docswell",
    "/slide/{id}/embed",
    "https://www.docswell.com/slide/5PR21G/embed",
    /^\/slide\/([A-Z0-9]{6})\/embed$/,
    "https://www.docswell.com/slide/$1/embed",
    0,
    "https://www.docswell.com/",
  ),
  embed(
    "slideshare",
    "SlideShare",
    "/slideshow/embed_code/key/{key}",
    "https://www.slideshare.net/slideshow/embed_code/key/6PCWPGFw9SwsAY",
    /^\/slideshow\/embed_code\/key\/(\w+)$/,
    "https://www.slideshare.net/slideshow/embed_code/key/$1",
    0,
    "https://support.scribd.com/",
  ),
  embed(
    "slides",
    "Google Slides",
    "/presentation/d/e/{id}/embed",
    "https://docs.google.com/presentation/d/e/2PACX-1vTsSj-oftLksGEKTkzCoBSIpzooO61ZMGAUzoGBv7u20OzMQK8ctX3gCpWTMm4UowrrWumFrdQsY0Cd/embed",
    /^\/presentation\/d\/e\/([\w-]+)\/embed$/,
    "https://docs.google.com/presentation/d/e/$1/embed",
    0,
    "https://support.google.com/docs/answer/183965",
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
    "/p/{code}/",
    "https://www.instagram.com/p/CUbHfhpswxt/",
    /^\/p\/([\w-]+)\/$/,
    "https://www.instagram.com/p/$1/embed/",
    600,
    "https://developers.facebook.com/docs/instagram-platform/oembed",
  ),
  embed(
    "bluesky",
    "Bluesky",
    "/profile/{did}/post/{rkey}",
    "https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3n4xmoj7k2c26",
    /^\/profile\/(did:plc:[a-z2-7]{24})\/post\/([a-z2-7]{13})$/,
    "https://embed.bsky.app/embed/$1/app.bsky.feed.post/$2",
    400,
    "https://docs.bsky.app/docs/advanced-guides/oembed",
  ),
];

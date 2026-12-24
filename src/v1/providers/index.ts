import { github } from "./github.ts";
import { videoPosition } from "./parameters.ts";
import { listen } from "./height.ts";
import { frames } from "./frames.ts";
import { extras } from "./extra.ts";
import type { Options } from "../params.ts";
import type { Plan } from "../engine.ts";
import { Failure } from "../engine.ts";
export interface Provider {
  initialHeight?: number;
  embedOnly?: boolean;
  originalUrl?: string;
  urlPatterns: string[];
  id: string;
  name: string;
  hosts: string[];
  example: string;
  documentation: string;
  parameters: string[];
  sizing: Plan["sizing"];
  match: (url: URL, options: Options) => Plan | undefined;
}
function videoFrame(provider: string, src: string, ratio: number): Plan {
  return {
    provider,
    sizing: "ratio",
    ratio,
    async render(root) {
      const element = document.createElement("iframe");
      element.title = provider;
      element.referrerPolicy = "strict-origin-when-cross-origin";
      element.allow = "fullscreen; encrypted-media; picture-in-picture";
      element.style.aspectRatio = String(ratio);
      element.src = src;
      root.append(element);
    },
  };
}
const youtube: Provider = {
  id: "youtube",
  urlPatterns: [
    "https://www.youtube.com/watch?v={videoId}",
    "https://youtu.be/{videoId}",
    "https://www.youtube.com/shorts/{videoId}",
    "https://www.youtube.com/live/{videoId}",
    "https://www.youtube.com/embed/{videoId}",
    "https://www.youtube-nocookie.com/embed/{videoId}",
    "https://www.youtube.com/playlist?list={playlistId}",
    ...["www.youtube.com", "www.youtube-nocookie.com"].flatMap((host) => [
      "https://" + host + "/embed?listType=playlist&list={playlistId}",
      "https://" + host + "/embed/videoseries?list={playlistId}",
    ]),
  ],
  name: "YouTube",
  hosts: [
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "www.youtube-nocookie.com",
  ],
  example: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  documentation: "https://developers.google.com/youtube/player_parameters",
  parameters: ["t", "start", "end", "list", "index", "privacy"],
  sizing: "ratio",
  match(url, opts) {
    const p = url.searchParams;
    const list = p.get("list");
    const playlist = list && /^[\w-]{10,64}$/.test(list) ? list : null;
    const base =
      opts.privacy === "standard"
        ? "https://www.youtube.com/embed/"
        : "https://www.youtube-nocookie.com/embed/";
    const index = p.get("index");
    const position = playlist && index && /^[1-9]\d{0,5}$/.test(index) ? index : null;
    if (
      url.hostname === "www.youtube-nocookie.com" &&
      !url.pathname.startsWith("/embed/") &&
      url.pathname !== "/embed"
    )
      return undefined;
    if (
      url.hostname !== "youtu.be" &&
      (url.pathname === "/playlist" ||
        url.pathname === "/embed/videoseries" ||
        (url.pathname === "/embed" && p.get("listType") === "playlist"))
    ) {
      if (!playlist) return undefined;
      return videoFrame(
        "youtube",
        base + "videoseries?list=" + playlist + (position ? "&index=" + position : ""),
        opts.ratio ?? 16 / 9,
      );
    }
    const id =
      url.hostname === "youtu.be"
        ? url.pathname.slice(1)
        : url.pathname === "/watch"
          ? p.get("v")
          : /^\/(?:embed|shorts|live)\/([\w-]+)$/.exec(url.pathname)?.[1];
    if (!id || !/^[-\w]{11}$/.test(id)) return undefined;
    const dest = new URL(base + id);
    videoPosition("youtube", url, dest);
    if (playlist) dest.searchParams.set("list", playlist);
    if (position) dest.searchParams.set("index", position);
    return videoFrame("youtube", dest.href, opts.ratio ?? 16 / 9);
  },
};
const vimeo: Provider = {
  id: "vimeo",
  name: "Vimeo",
  hosts: ["vimeo.com", "www.vimeo.com", "player.vimeo.com"],
  urlPatterns: [
    "https://vimeo.com/{id}",
    "https://www.vimeo.com/{id}",
    "https://vimeo.com/{id}/{hash}",
    "https://player.vimeo.com/video/{id}",
    "https://player.vimeo.com/video/{id}?h={hash}",
  ],
  example: "https://vimeo.com/76979871",
  documentation:
    "https://help.vimeo.com/hc/en-us/articles/12426285089681-About-embedding-background-and-Chromeless-videos",
  parameters: ["ratio", "h", "t", "start", "end", "privacy"],
  sizing: "ratio",
  match(url, opts) {
    const player = url.hostname === "player.vimeo.com";
    const match = player
      ? /^\/video\/(\d{1,12})\/?$/.exec(url.pathname)
      : /^\/(\d{1,12})(?:\/([a-fA-F0-9]{10}))?\/?$/.exec(url.pathname);
    if (!match) return undefined;
    const hash = player ? url.searchParams.get("h") : match[2];
    const dest = new URL("https://player.vimeo.com/video/" + match[1]);
    if (hash != null) {
      if (!/^[a-fA-F0-9]{10}$/.test(hash) || url.searchParams.getAll("h").length > 1)
        return undefined;
      dest.searchParams.set("h", hash);
    }
    if (opts.privacy !== "standard") dest.searchParams.set("dnt", "1");
    videoPosition("vimeo", url, dest);
    return videoFrame("vimeo", dest.href, opts.ratio ?? 16 / 9);
  },
};
declare global {
  interface Window {
    twttr: {
      widgets: {
        createTweet: (id: string, root: HTMLElement, settings: object) => Promise<unknown>;
      };
    };
  }
}
const x: Provider = {
  id: "x",
  urlPatterns: [
    "https://x.com/{user}/status/{id}",
    "https://twitter.com/{user}/status/{id}",
    "https://mobile.twitter.com/{user}/status/{id}",
  ],
  name: "X",
  hosts: ["twitter.com", "mobile.twitter.com", "x.com"],
  example: "https://x.com/jack/status/20",
  documentation: "https://developer.x.com/en/docs/x-for-websites/embedded-tweets/overview",
  parameters: ["theme", "lang", "privacy"],
  sizing: "content",
  match(url, { theme, lang, privacy }) {
    const id = /^\/\w{1,15}\/status\/(\d{1,20})$/.exec(url.pathname)?.[1];
    if (!id) return undefined;
    return {
      provider: "x",
      sizing: "content",
      async render(root) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://platform.twitter.com/widgets.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Failure("load_failed"));
          document.head.append(script);
        });
        if (
          !(await window.twttr.widgets.createTweet(id, root, {
            theme,
            lang,
            dnt: privacy !== "standard",
            align: "center",
          }))
        )
          throw new Failure("not_found");
      },
    };
  },
};
const gist: Provider = {
  id: "gist",
  urlPatterns: ["https://gist.github.com/{user}/{id}"],
  name: "GitHub Gist",
  hosts: ["gist.github.com"],
  example: "https://gist.github.com/octocat/6cad326836d38bd3a7ae",
  documentation:
    "https://docs.github.com/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists",
  parameters: ["file", "#file-"],
  sizing: "content",
  match(url) {
    const id = /^\/[A-Za-z0-9-]{1,39}\/([\da-f]{20,40})$/i.exec(url.pathname)?.[1];
    if (!id) return undefined;
    const file = url.searchParams.get("file");
    return {
      provider: "gist",
      sizing: "content",
      render(root, signal) {
        const script = document.createElement("script");
        const src = new URL(url.origin + url.pathname + ".js");
        if (file) src.searchParams.set("file", file);
        script.src = src.href;
        const helper = document.createElement("script");
        helper.src = "./gist.js";
        if (!file && url.hash.startsWith("#file-")) helper.dataset["anchor"] = url.hash.slice(1);
        const frame = document.createElement("iframe");
        frame.title = "GitHub Gist";
        frame.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox");
        frame.srcdoc =
          '<!doctype html><base target="_blank"><style>.gist .gist-file:last-child{margin-bottom:0}</style><body style="margin:0;display:flow-root">' +
          script.outerHTML +
          helper.outerHTML;
        return new Promise<void>((resolve) => {
          listen(frame, "null", signal, resolve);
          root.append(frame);
        });
      },
    };
  },
};
export const catalog: Provider[] = [youtube, vimeo, github, gist, x, ...extras, ...frames].sort(
  (a, b) => Number(!!a.embedOnly) - Number(!!b.embedOnly) || a.name.localeCompare(b.name, "en"),
);
export function select(opts: Options) {
  const url = opts.url;
  if (!url) return undefined;
  return catalog
    .filter((item) => item.hosts.includes(url.hostname))
    .map((item) => item.match(url, opts))
    .find(Boolean);
}

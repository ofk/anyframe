import { extras } from "./extra.ts";
import type { Options } from "../params.ts";
import type { Plan } from "../engine.ts";
import { Failure } from "../engine.ts";
export interface Provider {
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
function frame(provider: string, src: string, ratio: number): Plan {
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
  urlPatterns: ["https://www.youtube.com/watch?v={videoId}"],
  name: "YouTube",
  hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
  example: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  documentation: "https://developers.google.com/youtube/player_parameters",
  parameters: ["t", "start"],
  sizing: "ratio",
  match(url, opts) {
    const p = url.searchParams;
    const id =
      url.hostname === "youtu.be"
        ? url.pathname.slice(1)
        : url.pathname === "/watch"
          ? p.get("v")
          : /^\/(?:embed|shorts|live)\/([\w-]+)$/.exec(url.pathname)?.[1];
    if (!id || !/^[-\w]{11}$/.test(id)) return undefined;
    const start = p.get("start") ?? p.get("t") ?? "";
    return frame(
      "youtube",
      "https://www.youtube-nocookie.com/embed/" +
        id +
        (/^\d{1,9}$/.test(start) ? "?start=" + start : ""),
      opts.ratio ?? 16 / 9,
    );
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
  urlPatterns: ["https://x.com/{user}/status/{id}"],
  name: "X",
  hosts: ["twitter.com", "mobile.twitter.com", "x.com"],
  example: "https://x.com/jack/status/20",
  documentation: "https://developer.x.com/en/docs/x-for-websites/embedded-tweets/overview",
  parameters: ["theme", "lang"],
  sizing: "content",
  match(url, { theme, lang }) {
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
            dnt: true,
            align: "center",
          }))
        )
          throw new Failure("not_found");
      },
    };
  },
};
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object";
}
export async function limited(response: Response) {
  if (!response.ok)
    throw new Failure(
      response.status === 404
        ? "not_found"
        : [403, 429].includes(response.status)
          ? "rate_limited"
          : "load_failed",
    );
  let length = 0;
  const limiter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      length += chunk.byteLength;
      if (length > 1048576) throw new Failure("load_failed");
      controller.enqueue(chunk);
    },
  });
  if (!response.body) throw new Failure("load_failed");
  return new Response(response.body.pipeThrough(limiter)).text();
}
const gist: Provider = {
  id: "gist",
  urlPatterns: ["https://gist.github.com/{user}/{id}"],
  name: "GitHub Gist",
  hosts: ["gist.github.com"],
  example: "https://gist.github.com/octocat/6cad326836d38bd3a7ae",
  documentation: "https://docs.github.com/en/rest/gists/gists",
  parameters: ["file"],
  sizing: "content",
  match(url) {
    const id = /^\/[A-Za-z0-9-]{1,39}\/([\da-f]{20,40})$/i.exec(url.pathname)?.[1];
    if (!id) return undefined;
    const file = url.searchParams.get("file");
    return {
      provider: "gist",
      sizing: "content",
      async render(root, signal) {
        const data: unknown = JSON.parse(
          await limited(
            await fetch("https://api.github.com/gists/" + id, {
              signal,
              credentials: "omit",
              redirect: "error",
            }),
          ),
        );
        if (!object(data) || !object(data["files"])) throw new Failure("load_failed");
        for (const [name, item] of Object.entries(data["files"])) {
          if (file && name !== file) continue;
          if (!object(item) || item["truncated"] || typeof item["content"] !== "string")
            throw new Failure("load_failed");
          const title = document.createElement("strong"),
            code = document.createElement("pre");
          title.textContent = name;
          code.textContent = item["content"];
          root.append(title, code);
        }
        if (!root.childElementCount) throw new Failure("not_found");
      },
    };
  },
};
const github: Provider = {
  id: "github",
  name: "GitHub",
  hosts: ["github.com"],
  sizing: "content",
  example: "https://github.com/github/gitignore/blob/main/Node.gitignore",
  urlPatterns: ["https://github.com/{owner}/{repo}/blob/{ref}/{path}"],
  parameters: ["#L10-L30"],
  documentation: "https://docs.github.com/en/rest/repos/contents",
  match(url) {
    const parts = /^\/([\w-]+\/[\w.-]+)\/blob\/([\w.-]+)\/([\w./-]+)$/.exec(url.pathname);
    const lines = /^#L([1-9]\d{0,6})(?:-L([1-9]\d{0,6}))?$/.exec(url.hash);
    if (!parts || (url.hash && !lines)) return undefined;
    const start = Number(lines?.[1] ?? 1);
    const last = Number(lines?.[2] ?? lines?.[1] ?? Infinity);
    if (last < start) return undefined;
    const endpoint =
      "https://api.github.com/repos/" + parts[1] + "/contents/" + parts[3] + "?ref=" + parts[2];
    return {
      provider: "github",
      sizing: "content",
      async render(root, signal) {
        const content = await limited(
          await fetch(endpoint, {
            headers: { Accept: "application/vnd.github.raw+json" },
            signal,
            credentials: "omit",
            redirect: "error",
          }),
        );
        const rows = content.split("\n");
        if (content.includes("\0") || start > rows.length) throw new Failure("load_failed");
        const code = document.createElement("pre");
        code.textContent = rows.slice(start - 1, Math.min(last, start + 199)).join("\n");
        root.append(code);
        if (Math.min(last, rows.length) > start + 199) {
          const link = document.createElement("a");
          link.href = url.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "続きを読む ↗";
          root.append(link);
        }
      },
    };
  },
};
function media(video: boolean): Provider {
  const id = video ? "video" : "image";
  const host = "interactive-examples.mdn.mozilla.net";
  const prefix = "https://" + host + "/media/cc0-" + id + "s/";
  return {
    id,
    name: video ? "Video" : "Image",
    hosts: [host],
    example: prefix + (video ? "flower.mp4" : "grapefruit-slice-332-332.jpg"),
    sizing: "content",
    documentation: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video",
    parameters: [],
    urlPatterns: [prefix + (video ? "{file}.mp4" : "{file}.jpg")],
    match(url) {
      if (
        !url.href.startsWith(prefix) ||
        !(video ? /^[\w-]+\.mp4$/ : /^[\w-]+\.jpg$/).test(url.href.slice(prefix.length))
      )
        return undefined;
      return {
        provider: id,
        sizing: "content",
        render(root) {
          const node = video ? document.createElement("video") : document.createElement("img");
          return new Promise<void>((resolve, reject) => {
            if (node instanceof HTMLVideoElement) {
              node.controls = true;
              node.onloadedmetadata = () => resolve();
            } else {
              node.alt = "埋め込み画像";
              node.onload = () => resolve();
            }
            node.onerror = () => reject(new Failure("load_failed"));
            node.src = url.href;
            root.append(node);
          });
        },
      };
    },
  };
}

export const catalog: Provider[] = [
  youtube,
  gist,
  x,
  github,
  media(false),
  media(true),
  ...extras.filter((item) => !["figma", "codepen"].includes(item.id)),
];
export function select(opts: Options) {
  const url = opts.url;
  if (!url) return undefined;
  return catalog
    .filter((item) => item.hosts.includes(url.hostname))
    .map((item) => item.match(url, opts))
    .find(Boolean);
}

import type { Options } from "../params.ts";
import type { Plan } from "../engine.ts";
import { Failure } from "../engine.ts";
interface Provider {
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
export const catalog: Provider[] = [youtube, gist, x];
export function select(opts: Options) {
  const url = opts.url;
  if (!url) return undefined;
  return catalog.find((item) => item.hosts.includes(url.hostname))?.match(url, opts);
}

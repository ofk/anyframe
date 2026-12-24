import type { Provider } from "./index.ts";
import { Failure } from "../engine.ts";

const limit = 1024 * 1024;
async function readText(response: Response) {
  if (!response.ok)
    throw new Failure(
      response.status === 404
        ? "not_found"
        : response.status === 429
          ? "rate_limited"
          : "load_failed",
    );
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0,
    text = "";
  async function next(): Promise<string> {
    const { value, done } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.length;
    if (size > limit || value.includes(0)) return "";
    text += decoder.decode(value, { stream: true });
    return next();
  }
  try {
    return await next();
  } catch (error) {
    if (error instanceof TypeError) return "";
    throw error;
  } finally {
    await reader.cancel();
  }
}

function label(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

export const github: Provider = {
  id: "github",
  name: "GitHub",
  hosts: ["github.com"],
  example: "https://github.com/octocat/Spoon-Knife/blob/main/README.md#L1-L3",
  documentation:
    "https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files",
  urlPatterns: [
    "https://github.com/{owner}/{repo}/blob/{ref}/{path}",
    "https://github.com/{owner}/{repo}/blob/{ref}/{path}#L{start}",
    "https://github.com/{owner}/{repo}/blob/{ref}/{path}#L{start}-L{end}",
  ],
  parameters: ["theme", "#L"],
  sizing: "content",
  initialHeight: 135,
  match(url, opts) {
    const path = /^\/([\w-]{1,39})\/([\w.-]{1,100})\/blob\/([^/]+)\/(.+)$/.exec(url.pathname);
    if (!path || /%(?:2f|5c|00)/i.test(url.pathname) || url.pathname.endsWith("/"))
      return undefined;
    const [, owner, repo, ref, file] = path;
    const name = label(String(file)),
      revision = label(String(ref));
    const range = /^#L([1-9]\d{0,6})(?:-L([1-9]\d{0,6}))?$/.exec(url.hash);
    const start = Number(range?.[1] ?? 1);
    const end = Number(range?.[2] ?? range?.[1] ?? Infinity);
    if (!name || !revision || (url.hash && !range) || end < start) return undefined;
    return {
      provider: "github",
      sizing: "content",
      async render(root, signal) {
        const header = document.createElement("header");
        const link = document.createElement("a");
        link.href = url.href;
        link.rel = "noopener noreferrer";
        link.target = "_blank";
        link.textContent = owner + "/" + repo + "/" + name;
        const info = document.createElement("p");
        header.append(link, info);
        root.className = "github " + opts.theme;
        const raw =
          "https://raw.githubusercontent.com/" + owner + "/" + repo + "/" + ref + "/" + file;
        const text = /\.(?:png|jpe?g|gif|svg|webp|avif|ico|pdf|bmp)$/i.test(name)
          ? ""
          : await readText(
              await fetch(raw, {
                signal,
                credentials: "omit",
                redirect: "error",
                referrerPolicy: "no-referrer",
              }),
            );
        const lines = text
          ? text
              .replace(/\r\n?/g, "\n")
              .replace(/\n$/, "")
              .split("\n")
              .slice(start - 1, end)
          : [];
        if (!lines.length) {
          info.textContent = "No line";
          const fallback = link.cloneNode(false);
          fallback.textContent = "View file on GitHub →";
          root.append(header, fallback);
          return;
        }
        info.textContent =
          "Lines " + start + " to " + (start + lines.length - 1) + " in " + revision;
        const pre = document.createElement("pre");
        const numbers = document.createElement("span");
        numbers.className = "numbers";
        numbers.setAttribute("aria-hidden", "true");
        numbers.textContent = lines.map((_, i) => String(start + i)).join("\n");
        const code = document.createElement("code");
        const source = lines.join("\n");
        code.textContent = source;
        const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1];
        if (extension && source.length <= 32768) {
          const { default: hljs } = await import("highlight.js/lib/common");
          if (hljs.getLanguage(extension)) {
            code.className = "language-" + extension;
            hljs.highlightElement(code);
          }
        }
        pre.append(numbers, code);
        root.append(header, pre);
      },
    };
  },
};

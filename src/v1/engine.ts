import { applyWidth } from "./width.ts";
import { unsupportedHint } from "./hint.ts";
import type { Options } from "./params";
import type { Code, EmbedMessage, Payload, Sizing } from "./resize";
export type Plan = Sizing & {
  provider: string;
  render: (root: HTMLElement, signal: AbortSignal) => Promise<void>;
};
export class Failure extends Error {
  readonly code: Code;
  constructor(code: Code) {
    super(code);
    this.code = code;
  }
}
export async function run(
  root: HTMLElement,
  options: Options,
  plan: Plan | undefined,
  post: (message: EmbedMessage) => void,
) {
  const { id, url, theme } = options;
  root.style.colorScheme = theme;
  const send = (data: Payload) => post({ source: "embed", version: 1, id, ...data });
  let previous = "";
  function measure() {
    const rect = root.getBoundingClientRect();
    const width = Math.ceil(rect.width),
      height = Math.ceil(rect.height);
    const size = width + "x" + height;
    if (width <= 0 || height <= 0 || size === previous) return;
    previous = size;
    send({ type: "resize", height, width, ...(plan ? { provider: plan.provider } : {}) });
  }
  function fallback() {
    if (url) {
      const link = document.createElement("a");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open original page ↗";
      root.replaceChildren(plan ? "" : unsupportedHint(url), " ", link);
    } else root.textContent = "Check the URL and try again.";
  }
  if (plan) {
    const { render, ...info } = plan;
    send({ type: "ready", ...info });
    const child = document.createElement("div");
    const minimum = applyWidth(root, plan.provider, options);
    if (minimum) {
      root.style.overflowX = "auto";
      child.style.minWidth = minimum + "px";
    }
    root.replaceChildren(child);
    const control = new AbortController();
    let timer: number | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Failure("timeout")), 10000);
    });
    try {
      await Promise.race([render(child, control.signal), timeout]);
      send({ type: "rendered", provider: info.provider });
    } catch (err) {
      control.abort();
      send({
        type: "error",
        provider: info.provider,
        code: err instanceof Failure ? err.code : "load_failed",
      });
      fallback();
    } finally {
      window.clearTimeout(timer);
    }
  } else {
    send({ type: "unsupported" });
    fallback();
  }
  // 初期化中の空の iframe など、暫定サイズを通知しない。
  new ResizeObserver(measure).observe(root, { box: "border-box" });
  measure();
}

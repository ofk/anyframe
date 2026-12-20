export type Code = "not_found" | "load_failed" | "timeout" | "config_required" | "rate_limited";
export type Sizing =
  | { sizing: "content" }
  | { sizing: "fixed"; recommendedHeight: number }
  | { sizing: "ratio"; ratio: number };
export type Payload =
  | ({ type: "ready"; provider: string } & Sizing)
  | { type: "rendered"; provider: string }
  | { type: "resize"; width: number; height: number; provider?: string }
  | { type: "unsupported" }
  | { type: "error"; code: Code; provider?: string };
export type EmbedMessage = { source: "embed"; version: 1; id: string | null } & Payload;
export interface AttachResizeOptions {
  src?: string;
  maxHeight?: number;
  onEvent?: (message: EmbedMessage) => void;
}
function positive(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
export function isMessage(value: unknown): value is EmbedMessage {
  if (!record(value)) return false;
  const {
    source,
    version,
    id,
    type,
    provider,
    width,
    height,
    sizing,
    recommendedHeight,
    ratio,
    code,
  } = value;
  if (
    source !== "embed" ||
    version !== 1 ||
    !(id === null || (typeof id === "string" && /^[\w-]{1,64}$/.test(id)))
  )
    return false;
  if (provider !== undefined && (typeof provider !== "string" || !provider)) return false;
  switch (type) {
    case "ready":
      return (
        !!provider &&
        (sizing === "content" ||
          (sizing === "fixed" && positive(recommendedHeight)) ||
          (sizing === "ratio" && typeof ratio === "number" && ratio >= 0.25 && ratio <= 4))
      );
    case "rendered":
      return !!provider;
    case "resize":
      return positive(width) && positive(height);
    case "unsupported":
      return true;
    case "error":
      return (
        code === "not_found" ||
        code === "load_failed" ||
        code === "timeout" ||
        code === "config_required" ||
        code === "rate_limited"
      );
    default:
      return false;
  }
}
export function attachResize(frame: HTMLIFrameElement, options: AttachResizeOptions = {}) {
  const url = new URL(options.src ?? frame.src, document.baseURI);
  const id = new URLSearchParams(url.hash.slice(1)).get("id");
  function receive(event: MessageEvent<unknown>) {
    const data = event.data;
    if (
      event.origin !== url.origin ||
      !frame.contentWindow ||
      event.source !== frame.contentWindow ||
      !isMessage(data) ||
      data.id !== id
    )
      return;
    if (data.type === "resize" && data.height <= (options.maxHeight ?? 4000))
      frame.style.height = data.height + "px";
    options.onEvent?.(data);
  }
  window.addEventListener("message", receive);
  return () => window.removeEventListener("message", receive);
}

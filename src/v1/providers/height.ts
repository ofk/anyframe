function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
function height(origin: string, src: string, data: unknown) {
  if (origin === "https://note.com") {
    const prefix = "height::" + src + "::";
    return typeof data === "string" && data.startsWith(prefix)
      ? Number(data.slice(prefix.length))
      : undefined;
  }
  if (origin === "https://www.instagram.com") {
    if (typeof data !== "string") return undefined;
    try {
      const message: unknown = JSON.parse(data);
      if (!record(message) || message["type"] !== "MEASURE") return undefined;
      data = message["details"];
    } catch {
      return undefined;
    }
  }
  return record(data) ? data["height"] : undefined;
}
export function listen(
  frame: HTMLIFrameElement,
  origin: string,
  signal: AbortSignal,
  ready?: () => void,
) {
  // note は本文の offsetHeight に 10px を足して通知する。
  const padding = origin === "https://note.com" ? 10 : 0;
  let pending: number | undefined;
  signal.addEventListener("abort", () => window.clearTimeout(pending));
  window.addEventListener(
    "message",
    (event: MessageEvent<unknown>) => {
      if (!event.source || event.source !== frame.contentWindow || event.origin !== origin) return;
      const value = height(origin, frame.src, event.data);
      if (typeof value === "number" && value > padding && value <= 4000) {
        const next = Math.ceil(value) - padding;
        window.clearTimeout(pending);
        // Bluesky が画像より先に本文だけの高さを通知する場合がある。
        if (origin === "https://embed.bsky.app" && next < Number(frame.height)) {
          pending = window.setTimeout(() => {
            frame.height = String(next);
          }, 450);
          return;
        }
        frame.height = String(next);
        ready?.();
      }
    },
    { signal },
  );
}

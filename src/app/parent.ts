import { parse } from "../v1/params";
import { catalog, select } from "../v1/providers";
import { attachResize, isMessage } from "../v1/resize";
import type { EmbedMessage } from "../v1/resize";
// 子の幅別 CSS と同じ境界を、最初の resize より前に適用する。
const narrowSizes = new Map([
  ["googleforms", { maxWidth: 480, height: 1560 }],
  ["standfm", { maxWidth: 479, height: 219 }],
]);
function create(src: string, auto = true) {
  const frame = document.createElement("iframe");
  frame.title = "Embedded content";
  frame.setAttribute(
    "sandbox",
    "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation",
  );
  const opts = parse(new URL(src).hash.slice(1), false);
  const plan = select(opts);
  if (plan?.provider === "googleforms")
    frame.setAttribute("sandbox", frame.getAttribute("sandbox") + " allow-forms");
  frame.setAttribute("allow", "fullscreen; encrypted-media; picture-in-picture");
  frame.setAttribute("referrerpolicy", "no-referrer");
  frame.setAttribute("loading", "lazy");
  frame.style.cssText = "display:block;width:100%;height:360px;border:0";
  if (auto && plan) {
    if (plan.sizing === "ratio") {
      frame.style.height = "auto";
      frame.style.aspectRatio = String(plan.ratio);
      if (plan.provider === "tiktok") {
        frame.style.maxWidth = "360px";
        frame.style.marginInline = "auto";
      }
    } else {
      const height =
        plan.sizing === "fixed"
          ? plan.recommendedHeight
          : catalog.find((item) => item.id === plan.provider)?.initialHeight;
      if (height) frame.style.height = height + "px";
    }
  }
  const narrow = auto && plan && !opts.height ? narrowSizes.get(plan.provider) : undefined;
  return { frame, narrow };
}
export function markup(src: string) {
  const { frame } = create(src, false);
  frame.src = src;
  return frame.outerHTML;
}
export function automatic(src: string) {
  const { frame: tag, narrow } = create(src);
  const url = new URL("./resize.js", src);
  return `<script>
{
  const current = document.currentScript;
  import("${url.href}").then(({ attachResize }) => {
  const src = ${JSON.stringify(src)};
  const frame = document.createElement("iframe");
  frame.title = "Embedded content";
  frame.sandbox.value = "${tag.getAttribute("sandbox")}";
  frame.allow = "${tag.getAttribute("allow")}";
  frame.referrerPolicy = "no-referrer";
  frame.loading = "lazy";
  frame.style.cssText = "${tag.style.cssText}";
  attachResize(frame, { src });
  frame.src = src;
  current.before(frame);${
    narrow
      ? `
  if (frame.clientWidth > 0 && frame.clientWidth <= ${narrow.maxWidth}) frame.style.height = "${narrow.height}px";`
      : ""
  }
  });
}
</script>`;
}
export function mount(
  host: HTMLElement,
  src: string,
  onEvent: (data: EmbedMessage) => void,
  sdk: boolean,
) {
  const { frame, narrow } = create(src);
  const url = new URL(src);
  const id = new URLSearchParams(url.hash.slice(1)).get("id");
  function manual(e: MessageEvent<unknown>) {
    if (
      e.origin !== url.origin ||
      e.source !== frame.contentWindow ||
      !isMessage(e.data) ||
      e.data.id !== id
    )
      return;
    if (e.data.type === "resize" && e.data.height <= 4000)
      frame.style.height = e.data.height + "px";
    onEvent(e.data);
  }
  if (!sdk) window.addEventListener("message", manual);
  const off = sdk
    ? attachResize(frame, { src, onEvent })
    : () => window.removeEventListener("message", manual);
  frame.src = src;
  host.replaceChildren(frame);
  if (narrow && frame.clientWidth > 0 && frame.clientWidth <= narrow.maxWidth)
    frame.style.height = narrow.height + "px";
  return off;
}

// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
it("SDK と手動の比較、無効 URL の例を表示する", async () => {
  await import("../src/demo");
  const frame = document.querySelector("iframe");
  expect.assert(frame);
  window.dispatchEvent(
    new MessageEvent("message", {
      origin: location.origin,
      source: frame.contentWindow,
      data: { type: "unsupported", source: "embed", version: 1, id: "demo-1false" },
    }),
  );
  expect(document.querySelector("pre")?.textContent).toContain("unsupported");
  expect(document.querySelectorAll("iframe")).toHaveLength(3);
});
it("指定した公開サンプルを SDK と手動受信で比較する", async () => {
  vi.resetModules();
  document.body.replaceChildren();
  history.replaceState(null, "", "/demo/?provider=figma");
  await import("../src/demo");
  const frames = document.querySelectorAll("iframe");
  expect(frames.item(0).src).toContain("www.figma.com");
  expect(frames.item(1).src).toContain("www.figma.com");
  expect(frames.item(2).src).toContain("invalid");
});

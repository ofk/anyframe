// @vitest-environment jsdom
import { it, expect } from "vitest";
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

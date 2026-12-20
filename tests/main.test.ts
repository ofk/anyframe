// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
it.each(["<main id=embed></main>", ""])("起動すると親に非対応を通知する", async (html) => {
  vi.resetModules();
  document.body.innerHTML = html;
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
    },
  );
  const spy = vi.spyOn(window, "postMessage");
  await import("../src/v1/main");
  expect(spy).toHaveBeenCalledWith(
    { source: "embed", version: 1, id: null, type: "unsupported" },
    "*",
  );
});

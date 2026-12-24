// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { run, Failure } from "../src/v1/engine";
import type { Plan } from "../src/v1/engine";
import type { EmbedMessage } from "../src/v1/resize";
import { parse } from "../src/v1/params";
function start(plan?: Plan, url = "https://example.org") {
  const events: EmbedMessage[] = [];
  const root = document.createElement("main");
  // jsdom はレイアウトを計算しないので観測値を制御する
  let update: () => void = vi.fn<() => void>();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: typeof update) {
        update = callback;
      }
      observe() {}
    },
  );
  const box = new DOMRect(0, 0, 0, 0);
  root.getBoundingClientRect = () => box;
  const done = run(root, parse("url=" + url, false), plan, (m) => events.push(m));
  return { root, events, done, box, update: () => update() };
}
const base = { provider: "test", sizing: "content" } as const;
it("有効な初回、縮小、幅変更だけを通知する", async () => {
  const { done, events, box, update } = start({
    ...base,
    render: async () => {
      await Promise.resolve();
    },
  });
  box.width = 100;
  box.height = 150;
  update();
  expect(events.map((m) => m.type)).toEqual(["ready"]);
  box.height = 12.2;
  await done;
  update();
  box.width = 90;
  update();
  box.height = 1;
  update();
  expect(events.map((m) => m.type)).toEqual(["ready", "rendered", "resize", "resize", "resize"]);
  expect(events[2]).toMatchObject({ height: 13, width: 100 });
});
it("非対応は安全なリンクかテキストにする", () => {
  expect(start().root.querySelector("a")?.rel).toContain("noopener");
  expect(start(undefined, "bad").root.querySelector("a")).toBeNull();
  expect(start(undefined, "https://speakerdeck.com/u/t").root.textContent).toContain("embed code");
  expect(
    start(undefined, "https://docs.google.com/presentation/d/key/edit").root.textContent,
  ).toContain("Publish to the web");
  expect(start(undefined, "https://speakerdeck.com.evil/u/t").root.textContent).not.toContain(
    "embed code",
  );
  expect(start(undefined, "https://www.google.com/maps/place/Tokyo").root.textContent).toContain(
    "map",
  );
  expect(start(undefined, "https://www.openstreetmap.org/").root.textContent).toContain("HTML");
  expect(start(undefined, "https://maps.app.goo.gl/abc").root.textContent).toContain("map");
  expect(start(undefined, "https://www.google.com/search").root.textContent).not.toContain("map");
  expect(start(undefined, "https://forms.gle/abc").root.textContent).toContain("respondent");
  expect(start(undefined, "https://docs.google.com/forms/d/key/edit").root.textContent).toContain(
    "respondent",
  );
  expect(start(undefined, "https://vt.tiktok.com/abc").root.textContent).toContain("video");
  expect(start().events[0]?.type).toBe("unsupported");
});
it.each([
  [new Failure("not_found"), "not_found"],
  [Error(), "load_failed"],
])("失敗を区別する %s", async (err, code) => {
  const job = start({
    ...base,
    render: async () => {
      throw err;
    },
  });
  await job.done;
  expect(job.events[1]).toMatchObject({ type: "error", code });
});
it("期限超過後に完了しても表示は変わらない", async () => {
  vi.useFakeTimers();
  const job = start({
    ...base,
    render: async (target) => {
      await new Promise((resolve) => setTimeout(resolve, 11000));
      target.textContent = "late";
    },
  });
  await vi.advanceTimersByTimeAsync(11001);
  await job.done;
  expect(job.events[1]).toMatchObject({ code: "timeout" });
  expect(job.root.textContent).not.toBe("late");
  vi.useRealTimers();
});
it("代替表示も幅と高さが正のときに測定する", () => {
  const job = start();
  job.box.width = 1;
  job.update();
  job.box.height = 1;
  job.update();
  expect(job.events[1]).toMatchObject({ type: "resize" });
});
it("X の最小幅は内側だけに適用し、通知は実際の外枠幅を使う", async () => {
  const job = start({
    ...base,
    provider: "x",
    render: async () => {
      await Promise.resolve();
    },
  });
  job.box.width = 280;
  job.box.height = 220;
  await job.done;
  expect(job.root.style.maxWidth).toBe("550px");
  expect(job.root.style.overflowX).toBe("auto");
  expect(job.root.querySelector("div")?.style.minWidth).toBe("300px");
  expect(job.events.at(-1)).toMatchObject({ type: "resize", width: 280 });
});

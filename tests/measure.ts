// 外部サイトに接続するため、通常のテストから分離し明示的に起動する。
import { chromium, firefox, webkit } from "@playwright/test";
import type { Page } from "@playwright/test";
import { ports } from "../scripts/ports.ts";
import { cases } from "./provider-cases.ts";

const [engine, ...ids] = process.argv.slice(2);
if (engine !== "chromium" && engine !== "firefox" && engine !== "webkit")
  throw new Error("chromium、firefox、webkit のいずれかを指定してください");
const selected = cases.filter((entry) => ids.length === 0 || ids.includes(entry.id));
if (ids.some((id) => !selected.some((entry) => entry.id === id))) throw new Error("不明なサービス");
const base = "http://localhost:" + ports(process.env["DEV_SLOT"])[1] + "/";

// 幅変更の順序を保ち、外部サイトへのアクセスも一件ずつ行う。
async function series<T, R>(items: T[], action: (value: T, index: number) => Promise<R>) {
  const results: R[] = [];
  await items.reduce(async (previous, item, index) => {
    await previous;
    results.push(await action(item, index));
  }, Promise.resolve());
  return results;
}

async function measure(page: Page, target: string) {
  await page.goto(base);
  const host = page.locator("#preview");
  const events = await page.evaluateHandle((url) => {
    const input = document.querySelector<HTMLInputElement>("#url");
    const preview = document.querySelector<HTMLElement>("#preview");
    if (!input?.form || !preview) throw new Error("プレビューが見つかりません");
    preview.style.cssText = "position:fixed;top:0;left:0;width:680px;max-width:none;z-index:100";
    const messages: unknown[] = [];
    const start = performance.now();
    window.addEventListener("message", (event: MessageEvent<unknown>) => {
      if (
        event.origin === location.origin &&
        event.source === preview.querySelector("iframe")?.contentWindow
      )
        messages.push([Math.round(performance.now() - start), event.data]);
    });
    input.value = url;
    input.form.requestSubmit();
    messages.push([0, preview.querySelector("iframe")?.clientHeight]);
    return messages;
  }, target);
  return series([680, 480, 340, 280, 680], async (width, index) => {
    await host.evaluate((node, value) => {
      node.style.width = value + "px";
    }, width);
    // 公式プレイヤーの初期化と画像、遅延通知を含む観測区間。安定の保証はない。
    await page.waitForTimeout(index === 0 ? 11000 : 2500);
    const frame = host.locator("iframe").first();
    const size = await frame.evaluate((node) => [node.clientWidth, node.clientHeight]);
    const embedded = page.mainFrame().childFrames()[0]?.childFrames()[0];
    const inner = await embedded
      ?.evaluate(() => ({
        start: performance.timeOrigin,
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }))
      .catch(() => null);
    return {
      width,
      size,
      inner,
      events: await events.evaluate((values) => values.splice(0)),
    };
  });
}
const browser = await { chromium, firefox, webkit }[engine].launch();
try {
  await series(selected, async ({ id, urls }) => {
    await series(urls, async (url, index) => {
      const page = await browser.newPage();
      try {
        console.log(JSON.stringify({ engine, id, index, results: await measure(page, url) }));
      } catch (error) {
        console.error(id, index, error);
        process.exitCode = 1;
      } finally {
        await page.close();
      }
    });
  });
} finally {
  await browser.close();
}

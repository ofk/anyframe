import { test, expect } from "@playwright/test";
import { ports } from "../scripts/ports";
const child = "http://127.0.0.1:" + ports(process.env["DEV_SLOT"])[3] + "/anyframe/";
test.beforeEach(async ({ page }) => {
  // 外部サービスの可用性とテストを分離する
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1") await route.continue();
    else if (url.hostname === "gist.github.com")
      await route.fulfill({
        contentType: "text/javascript",
        body: `document.write("<div class=gist><pre>sample</pre></div>")`,
      });
    else await route.fulfill({ body: "<p>fixture</p>", contentType: "text/html" });
  });
});
test("サブパス配信とコード生成", async ({ page, request }) => {
  await page.goto("./");
  await page.locator("#url").fill("https://example.org/");
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "YouTube" }).click();
  await expect(page.locator("#status")).toContainText("px");
  await page.locator("[name=ratio]").fill("2");
  await page.locator("[name=ratio]").blur();
  await expect(page.locator("textarea")).toHaveValue(/anyframe\/v1\/.*ratio=2/);
  await page.locator("#kind").selectOption("auto");
  await expect(page.locator("textarea")).toHaveValue(/attachResize/);
  await Promise.all(
    [
      "./v1/providers.json",
      "./v1/schema.json",
      "./llms.txt",
      "./v1/types.d.ts",
      "./v1/resize.js",
    ].map(async (file) => expect((await request.get(file)).ok()).toBe(true)),
  );
});
test("別 origin の親から SDK で高さを伸縮する", async ({ page }) => {
  await page.goto("./");
  await page.evaluate(async (base) => {
    const sdk: unknown = await import(base + "v1/resize.js");
    function hasSdk(
      value: unknown,
    ): value is { attachResize: (frame: HTMLIFrameElement, options: { src: string }) => void } {
      return (
        !!value &&
        typeof value === "object" &&
        "attachResize" in value &&
        typeof value.attachResize === "function"
      );
    }
    if (!hasSdk(sdk)) throw Error("missing SDK");
    const frame = document.createElement("iframe");
    frame.sandbox.value = "allow-scripts allow-same-origin allow-presentation";
    const src = base + "v1/#url=https://youtu.be/jNQXAC9IVRw&id=one";
    sdk.attachResize(frame, { src });
    frame.style.border = "0";
    frame.style.width = "640px";
    frame.src = src;
    document.body.append(frame);
  }, child);
  const frame = page.locator("body>iframe");
  await frame.scrollIntoViewIfNeeded();
  await expect(frame).toHaveCSS("height", "360px");
  await frame.evaluate((el) => (el.style.width = "320px"));
  await expect(frame).toHaveCSS("height", "180px");
});
test("デモは複数の通知を分離する", async ({ page }) => {
  await page.goto("./demo/");
  await expect(page.locator("iframe")).toHaveCount(3);
  await expect(page.frameLocator("iframe").nth(2).locator("main")).toContainText("URL");
  await expect(page.frameLocator("iframe").nth(1).frameLocator("iframe").locator("pre")).toHaveText(
    "sample",
  );
});
test("無効な入力と外部リンクを分離する", async ({ page }) => {
  await page.goto("./v1/#url=javascript%3Aalert(1)");
  await expect(page.locator("main")).toHaveText("URL を確認してください。");
  await page.goto("./v1/?test=1#url=https%3A%2F%2Fyoutube.com.example.org%2F");
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator("a")).toHaveAttribute("target", "_blank");
  await expect(page.locator("a")).toHaveAttribute("rel", "noopener noreferrer");
  const blocked = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener("securitypolicyviolation", (event) => resolve(event.blockedURI), {
          once: true,
        });
        const script = document.createElement("script");
        script.src = "https://example.org/forbidden.js";
        document.body.append(script);
      }),
  );
  expect(blocked).toContain("example.org");
});
test("生成した自動調整コードを別ページで実行できる", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "YouTube" }).click();
  await page.locator("#kind").selectOption("auto");
  const snippet = await page.locator("textarea").inputValue();
  await page.goto(child + "demo/");
  await page.setContent('<body style="width:480px">' + snippet + "</body>");
  await expect(page.locator("iframe")).toHaveCSS("height", "270px");
});
for (const [id, origin, height] of [
  ["nicovideo", "https://embed.nicovideo.jp/watch/sm9", "319px"],
  ["docswell", "https://www.docswell.com/slide/5PR21G/embed", "319px"],
  ["note", "https://note.com/embed/notes/n523d7ec4d403", "211px"],
  ["codepen", "https://codepen.io/", "400px"],
  ["figma", "https://embed.figma.com/", "520px"],
] as const) {
  test(id + " のデモは両方の受信方法で公式 iframe を表示する", async ({ page }) => {
    await page.goto("./demo/?provider=" + id);
    await Promise.all(
      [0, 1].map(async (index) => {
        const outer = page.locator("iframe").nth(index);
        await outer.scrollIntoViewIfNeeded();
        await expect(outer).toHaveCSS("height", height);
        const embed = outer.contentFrame().locator("iframe");
        await expect(embed).toHaveAttribute("src", new RegExp("^" + origin.replaceAll(".", "\\.")));
        await expect(embed.contentFrame().locator("p")).toHaveText("fixture");
      }),
    );
  });
}

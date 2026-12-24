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
        body: `document.write("<style>.gist .gist-file{margin-bottom:16px}</style><div class=gist><div class=gist-file><pre>sample</pre></div></div>")`,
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
  await expect(page.locator("#preview iframe")).toHaveAttribute("src", /[&#]id=preview/);
  await expect(page.locator("textarea")).not.toHaveValue(/id=preview/);
  await page.locator("#kind").selectOption("html");
  await expect(page.locator("textarea")).toHaveValue(/<iframe.*ratio=2/);
  await expect(page.locator("textarea")).not.toHaveValue(/id=preview/);
  await page.locator("#kind").selectOption("auto");
  await expect(page.locator("textarea")).not.toHaveValue(/id=preview/);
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
test("高さの自動調整は複数の通知を分離する", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: /Auto-resize/ }).click();
  await expect(page.getByRole("combobox")).toHaveValue("youtube");
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(page.getByRole("slider")).toHaveAttribute("max", "319");
  await page.getByRole("slider").press("Home");
  await Promise.all(
    [0, 1].map(async (index) =>
      expect(page.locator("iframe").nth(index)).toHaveCSS("height", "135px"),
    ),
  );
  await page.getByRole("combobox").selectOption("gist");
  await expect(page).toHaveURL(/provider=gist/);
  await page.getByText("Invalid URL example").click();
  await expect(page.locator("iframe")).toHaveCount(3);
  await expect(page.frameLocator("iframe").nth(2).locator("main")).toContainText("URL");
  await expect(
    page.frameLocator("iframe").nth(1).frameLocator("iframe").locator(".gist-file"),
  ).toHaveCSS("margin-bottom", "0px");
  await expect(page.frameLocator("iframe").nth(1).frameLocator("iframe").locator("pre")).toHaveText(
    "sample",
  );
});
test("無効な入力と外部リンクを分離する", async ({ page }) => {
  await page.goto("./v1/#url=javascript%3Aalert(1)");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("main")).toHaveText("Check the URL and try again.");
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
  await page.goto(child + "resize/");
  await page.setContent('<body style="width:480px">' + snippet + "</body>");
  await expect(page.locator("iframe")).toHaveCSS("height", "270px");
});
for (const [id, origin, height] of [
  ["applepodcasts", "https://embed.podcasts.apple.com/jp/podcast/id1550243290", "450px"],
  ["standfm", "https://stand.fm/embed/episodes/640802374fb050173b3c6e97", "182px"],
  ["googleforms", "https://docs.google.com/forms/d/e/", "1200px"],
  ["tiktok", "https://www.tiktok.com/player/v1/6718335390845095173", "640px"],
  ["nicovideo", "https://embed.nicovideo.jp/watch/sm9", "319px"],
  ["docswell", "https://www.docswell.com/slide/5PR21G/embed", "425px"],
  ["note", "https://note.com/embed/notes/n523d7ec4d403", "200px"],
  ["codepen", "https://codepen.io/", "400px"],
  ["figma", "https://embed.figma.com/", "520px"],
] as const) {
  test(id + " の高さの自動調整は両方の受信方法で公式 iframe を表示する", async ({ page }) => {
    await page.goto("./resize/?provider=" + id);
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
test("模擬フォームの回答を外部通信なしで送信できる", async ({ page }) => {
  await page.route("https://docs.google.com/forms/**", async (route) => {
    await route.fulfill({
      contentType: "text/html; charset=utf-8",
      body:
        route.request().method() === "POST"
          ? "回答済み"
          : '<form method="post"><button>送信</button></form>',
    });
  });
  await page.goto("./");
  await page.getByRole("link", { name: "All examples" }).click();
  await page.locator("#googleforms .examples a").click();
  await page.setViewportSize({ width: 375, height: 780 });
  await expect(page.locator("#preview iframe")).toHaveCSS("height", "1560px");
  const inner = page.frameLocator("#preview iframe").frameLocator("iframe");
  await inner.getByRole("button", { name: "送信" }).click();
  await expect(inner.locator("body")).toHaveText("回答済み");
  await page.getByRole("button", { name: "YouTube", exact: true }).click();
  await expect(page.locator("#preview iframe")).not.toHaveAttribute("sandbox", /allow-forms/);
});
test("狭い画面の stand.fm は操作部分の高さを確保し、手動指定を優先する", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("./");
  await page.getByRole("link", { name: "All examples" }).click();
  await page.locator("#standfm .examples a[href='../?sample=standfm']").click();
  const frame = page.locator("#preview iframe");
  await frame.scrollIntoViewIfNeeded();
  await expect(frame).toHaveCSS("height", "219px");
  await page.locator("[name=height]").fill("250");
  await page.locator("[name=height]").blur();
  await expect(frame).toHaveCSS("height", "250px");
});
test("トップから対応形式を検索し、JSON と高さの自動調整を開ける", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Services" }).click();
  await expect(page).toHaveURL(/\/anyframe\/services\/$/);
  await expect(page.getByRole("link", { name: /JSON/ })).toHaveAttribute(
    "href",
    "../v1/providers.json",
  );
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole("searchbox").fill("maps");
  await expect(page.locator("article:visible")).toHaveCount(1);
  await expect(page.locator("#standard #maps a[href='../?sample=maps']")).toHaveAttribute(
    "title",
    "https://www.google.com/maps/@35.65858,139.74543,15z",
  );
  await expect(page.locator("#maps .examples a")).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page
    .locator("#maps")
    .getByRole("link", { name: /Test resizing/ })
    .click();
  await expect(page).toHaveURL(/\/anyframe\/resize\/\?provider=maps$/);
  await expect(page.getByRole("combobox")).toHaveValue("maps");
});

for (const [id, key, expected] of [
  ["spotify", "spotify-artist", "/embed/artist/"],
  ["spotify", "spotify-playlist", "/embed/playlist/"],
  ["slides", "slides", "/embed$"],
  ["slideshare", "slideshare", "/slideshow/embed_code/6435157"],
  ["osm", "osm", "/export/embed.html?bbox="],
  ["maps", "maps", "/maps/embed?pb="],
] as const) {
  test("一覧から選んだサンプルを同じタブでプレビューする " + key, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("./services/");
    const link = page.locator("#" + id + ' a[href="../?sample=' + key + '"]');
    const url = await link.getAttribute("title");
    if (!url) throw Error("サンプル URL がありません");
    await link.click();
    await expect(page.locator("#url")).toHaveValue(url);
    await expect(page.locator("#url")).toBeInViewport();
    await expect(page.locator("#preview iframe")).toBeInViewport();
    await expect(page.locator("#copy")).toBeEnabled();
    await expect(page.frameLocator("#preview iframe").locator("iframe")).toHaveAttribute(
      "src",
      new RegExp(expected.replace("?", "[?]")),
    );
    const code = await page.locator("textarea").inputValue();
    expect(new URLSearchParams(new URL(code).hash.slice(1)).get("url")).toBe(url);
  });
}
test("X の上下の余白を高さに含めない", async ({ page }) => {
  await page.route("https://platform.twitter.com/widgets.js", async (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.twttr={ widgets:{ createTweet:async(id,root)=>{
      const tweet=document.createElement("div");
      tweet.className="twitter-tweet";
      tweet.style.cssText="width:300px;height:200px;margin:10px auto";
      root.append(tweet);
      return tweet;
    }}}`,
    }),
  );
  await page.goto("./?sample=x");
  await expect(page.locator("#preview iframe")).toHaveCSS("height", "200px");
});
for (const [url, width] of [
  ["https://note.com/a/n/n523d7ec4d403", 700],
  ["https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3n4xmoj7k2c26", 600],
] as const) {
  test(url + " のカードを中央に置き狭い画面では全幅にする", async ({ page }) => {
    await page.goto("./v1/#url=" + encodeURIComponent(url));
    const frame = page.locator("iframe:not([aria-hidden])");
    async function checkWidth(viewport: number) {
      await page.setViewportSize({ width: viewport, height: 600 });
      const size = Math.min(width, viewport);
      await expect(frame).toHaveCSS("width", size + "px");
      expect((await frame.boundingBox())?.x).toBe((viewport - size) / 2);
    }
    await checkWidth(900);
    await checkWidth(320);
  });
}
test("note の表示を維持しながら幅の往復に合わせて高さを更新する", async ({ page }) => {
  // 公式カードと同様、読み込み時に一度だけ高さを通知する。
  await page.route("https://note.com/embed/notes/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<p>article</p><script>parent.postMessage("height::"+location.href+"::"+(innerWidth<400?210:207),"*")</script>',
    }),
  );
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("./?sample=note");
  const outer = page.locator("#preview iframe");
  const card = outer
    .contentFrame()
    .locator("iframe:not([aria-hidden])")
    .contentFrame()
    .locator("p");
  await expect(outer).toHaveCSS("height", "197px");
  await card.evaluate((p) => {
    p.textContent = "kept";
  });
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(outer).toHaveCSS("height", "200px");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(outer).toHaveCSS("height", "197px");
  await expect(card).toHaveText("kept");
  await expect(outer.contentFrame().locator("iframe[aria-hidden]")).toHaveCount(0);
});
test("OpenStreetMap は実際の幅と指定した高さで初期表示範囲を決める", async ({ page }) => {
  const url = encodeURIComponent("https://www.openstreetmap.org/#map=15/0/0");
  async function check(width: number, height: number) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("./v1/?width=" + width + "#url=" + url + "&height=" + height);
    const frame = page.locator("iframe");
    await expect(frame).toHaveAttribute("src", /bbox=/);
    const box = await frame.evaluate((el) =>
      new URL(el.getAttribute("src") ?? "").searchParams.get("bbox")?.split(",").map(Number),
    );
    const scale = 360 / (256 * 2 ** 15);
    expect(box?.[2]).toBeCloseTo((width / 2) * scale, 7);
    expect(box?.[3]).toBeCloseTo((height / 2) * scale, 7);
  }
  await check(320, 190);
  const frame = page.locator("iframe");
  await frame
    .contentFrame()
    .locator("p")
    .evaluate((el) => (el.textContent = "操作後"));
  await page.setViewportSize({ width: 740, height: 700 });
  await expect(frame).toHaveCSS("width", "740px");
  await expect(frame.contentFrame().locator("p")).toHaveText("操作後");
  await check(960, 460);
});
test("Google マップの指定倍率を実際の表示高から計算する", async ({ page }) => {
  await page.goto("./?sample=maps");
  const map = page.frameLocator("#preview iframe").locator("iframe");
  async function check(height: number, expected: number) {
    await page.locator("[name=height]").fill(String(height));
    await page.locator("[name=height]").blur();
    await expect(map).toHaveCSS("height", height + "px");
    await expect(map).toHaveAttribute("src", /pb=/);
    const pb = new URL((await map.getAttribute("src")) ?? "").searchParams.get("pb");
    expect(Number(pb?.split("!1d")[1]?.split("!")[0])).toBeCloseTo(expected, 8);
  }
  await check(360, 6078.27749055323);
  await check(768, 12966.991979846889);
});
test("広い画面ではプレビューとコードを並べ、狭い画面では操作順に表示する", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("./");
  const preview = page.locator("#preview");
  const code = page.getByLabel("Generated code");
  await expect(page.locator("#copy")).toBeInViewport();
  const wide = await preview.boundingBox();
  expect((await code.boundingBox())?.x).toBeGreaterThanOrEqual((wide?.x ?? 0) + (wide?.width ?? 0));
  await page.setViewportSize({ width: 320, height: 690 });
  await page.getByRole("button", { name: "YouTube", exact: true }).click();
  await expect(page.locator("#status")).toContainText("px");
  const narrow = await preview.boundingBox();
  expect((await code.boundingBox())?.y).toBeGreaterThanOrEqual(
    (narrow?.y ?? 0) + (narrow?.height ?? 0),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
test("選んだサービスに適用できる設定だけを表示し、切り替え前の値を持ち込まない", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator(".settings")).toBeHidden();
  await page.getByRole("button", { name: "X", exact: true }).click();
  await expect(page.locator("[name=theme]")).toBeVisible();
  await page.locator("[name=lang]").fill("ja");
  await page.locator("[name=lang]").blur();
  await expect(page.locator("textarea")).toHaveValue(/lang=ja/);
  await page.getByRole("button", { name: "YouTube" }).click();
  await expect(page.locator("[name=ratio]")).toBeVisible();
  await expect(page.locator("[name=lang]")).toBeHidden();
  await expect(page.locator("textarea")).not.toHaveValue(/lang=|theme=/);
  await expect(page.locator("#status")).toContainText("YouTube");
});

const pages = [
  ["", "Generator", "Create an embed"],
  ["services/", "Services", "Supported services"],
  ["resize/", "Auto-resize", "Test automatic resizing"],
] as const;
for (const [path, label, heading] of pages) {
  test(label + "のナビ、現在地、見出しが配信パスと一致する", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("./" + path);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const nav = page.getByRole("navigation");
    await expect(nav.locator('[aria-current="page"]')).toHaveText(label);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page).toHaveTitle(heading + " — anyframe");
    await Promise.all(
      pages.map(([target, name]) =>
        expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute(
          "href",
          (path ? "../" : "./") + target,
        ),
      ),
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

for (const [id, destination] of [
  [
    "applemusic-song",
    "https://embed.music.apple.com/us/album/here-comes-the-sun/1441164426?i=1441164589",
  ],
  [
    "bandcamp",
    "https://bandcamp.com/EmbeddedPlayer/album=314386330/size=large/bgcol=ffffff/linkcol=0687f5/transparent=true/",
  ],
  ["jump", "https://shonenjumpplus.com/episode/9324146138974021341/embed"],
  ["loom", "https://www.loom.com/embed/55d97a35530c4db5ab2b691514b4f39c"],
] as const) {
  test(id + " のサンプルが公式プレイヤーの URL を開く", async ({ page }) => {
    await page.goto("./?sample=" + id);
    const player = page.frameLocator("#preview iframe").locator("iframe");
    await expect(player).toHaveAttribute("src", destination);
    await expect(player.contentFrame().locator("p")).toHaveText("fixture");
    await expect(page.locator("#status")).toContainText("px");
  });
}

test("保護の解除と再設定をプレビューと全形式に反映する", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 820 });
  await page.goto("./?sample=youtube");
  const toggle = page.getByRole("checkbox", { name: "Enhanced privacy" });
  const frame = page.frameLocator("#preview iframe").locator("iframe");
  const code = page.locator("textarea");
  await expect(toggle).toBeChecked();
  await expect(code).not.toHaveValue(/privacy=/);
  await expect(frame).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\//);
  await toggle.uncheck();
  await expect(frame).toHaveAttribute("src", /^https:\/\/www\.youtube\.com\//);
  await expect(frame.contentFrame().locator("p")).toHaveText("fixture");
  await expect(code).toHaveValue(/privacy=standard/);
  await page.locator("#kind").selectOption("html");
  await expect(code).toHaveValue(/privacy=standard/);
  await page.locator("#kind").selectOption("auto");
  await expect(code).toHaveValue(/privacy=standard/);
  await toggle.check();
  await expect(code).not.toHaveValue(/privacy=/);
  await expect(frame).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\//);
  await toggle.uncheck();
  await page.getByRole("button", { name: "X", exact: true }).click();
  await expect(toggle).toBeChecked();
  await expect(code).not.toHaveValue(/privacy=/);
  await page.getByRole("button", { name: "note", exact: true }).click();
  await expect(toggle).toBeHidden();
});
for (const [id, url, expected] of [
  ["YouTube", "https://youtu.be/jNQXAC9IVRw?t=1m30s&si=removed", "?start=90"],
  [
    "Google Slides",
    "https://docs.google.com/presentation/d/e/2PACX-123/pub?start=true&loop=false&delayms=3000",
    "?start=true&loop=false&delayms=3000",
  ],
  [
    "Google Sheets",
    "https://docs.google.com/spreadsheets/d/e/2PACX-1234567890123456789/pubhtml?single=true#gid=42",
    "?widget=true&headers=false&gid=42&single=true",
  ],
] as const) {
  test(id + " の元 URL を生成コードに保持し、表示指定だけをプレイヤーへ渡す", async ({ page }) => {
    await page.goto("./");
    await page.locator("#url").fill(url);
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    const player = page.frameLocator("#preview iframe").locator("iframe");
    await expect(player.contentFrame().locator("p")).toHaveText("fixture");
    const src = await player.getAttribute("src");
    expect(new URL(String(src)).search).toBe(expected);
    const code = new URL(await page.locator("textarea").inputValue());
    expect(new URLSearchParams(code.hash.slice(1)).get("url")).toBe(url);
  });
}

test("GitHub の範囲と単一行を公式ファイルの行番号で表示する", async ({ page }) => {
  await page.route("https://raw.githubusercontent.com/**", (r) =>
    r.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      body: "### Well hello there!\n\nThird line\n",
    }),
  );
  await page.goto("./?sample=github");
  const box = page.frameLocator("#preview iframe").locator(".github");
  await expect(box.locator("p")).toHaveText("Lines 1 to 3 in main");
  await expect(box).toHaveCSS("height", "133px");
  await expect(box.locator("header")).toHaveCSS("line-height", "15px");
  await expect(box.locator("code")).toHaveCSS("line-height", "20px");
  await page.goto("./?sample=github-line");
  await expect(box.locator("code")).toHaveText("Third line");
  await expect(box.locator(".numbers")).toHaveText("3");
});

test("Gist はファイルのアンカーだけを選び、未一致なら全件を残す", async ({ page }) => {
  const base = "https://gist.github.com/yyx990803/762ec427882a61be3e4affe02f8af555";
  const requests: string[] = [];
  await page.route(base + ".js*", async (route) => {
    const src = new URL(route.request().url());
    requests.push(src.search);
    const names = src.searchParams.has("file") ? ["commits"] : ["commits", "counter", "grid"];
    const html = names
      .map(
        (name) =>
          '<div class="gist-file"><div class="file" id="file-' +
          name +
          '-vue"><span id="file-' +
          name +
          '-vue-L1">' +
          name +
          "</span></div></div>",
      )
      .join("");
    await route.fulfill({
      contentType: "text/javascript",
      body: "document.write(" + JSON.stringify('<div class="gist">' + html + "</div>") + ")",
    });
  });
  const files = page.frameLocator("#preview iframe").frameLocator("iframe").locator(".gist-file");
  await page.goto("./");
  async function preview(suffix: string) {
    await page.locator("#url").fill(base + suffix);
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await expect(page.locator("#status")).toContainText("px");
  }
  await preview("#file-counter-vue");
  await expect(files).toHaveText(["counter"]);
  await preview("#file-missing");
  await expect(files).toHaveText(["commits", "counter", "grid"]);
  await preview("?file=commits.vue#file-counter-vue");
  await expect(files).toHaveText(["commits"]);
  await preview("#file-counter-vue-L1");
  await expect(files).toHaveText(["commits", "counter", "grid"]);
  await page.goto("./?sample=gist-counter");
  await expect(page.locator("#url")).toHaveValue(base + "#file-counter-vue");
  await expect(files).toHaveText(["counter"]);
  expect(requests).toEqual(["", "", "?file=commits.vue", "", ""]);
});
test("入力した幅と配置をプレビュー、埋め込み URL、両 HTML で共有する", async ({ page }) => {
  await page.goto("./?sample=youtube");
  const width = page.locator("[name=maxWidth]");
  const align = page.locator("[name=align]");
  await width.fill("320");
  await width.blur();
  await align.selectOption("right");
  const frame = page.locator("#preview iframe");
  await expect(frame).toHaveCSS("width", "320px");
  await expect(frame).toHaveCSS("height", "180px");
  await expect(frame).toHaveCSS("margin-right", "0px");
  await expect(page.locator("textarea")).toHaveValue(/maxWidth=320&align=right/);
  async function checkCode(kind: string) {
    await page.locator("#kind").selectOption(kind);
    await expect(page.locator("textarea")).toHaveValue(/max-width: 320px/);
  }
  await checkCode("auto");
  await checkCode("html");
  await page.locator("#kind").selectOption("url");
  await align.selectOption("");
  await width.clear();
  await width.blur();
  await expect(page.locator("textarea")).not.toHaveValue(/maxWidth=|align=/);
});
test("URL だけでも右寄せし、狭い枠から戻すと上限まで広がる", async ({ page }) => {
  await page.goto("./v1/#url=https://youtu.be/jNQXAC9IVRw&maxWidth=400&align=right");
  async function checkWidth(width: number) {
    await page.setViewportSize({ width, height: 600 });
    await expect(page.locator("iframe")).toHaveCSS("width", Math.min(400, width) + "px");
    expect((await page.locator("iframe").boundingBox())?.x).toBe(Math.max(0, width - 400));
  }
  await checkWidth(960);
  await checkWidth(280);
  await checkWidth(960);
});
test("狭い X の投稿は外側をはみ出さずに最後までスクロールできる", async ({ page }) => {
  await page.route("https://platform.twitter.com/widgets.js", (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body: 'window.twttr={widgets:{createTweet:async(id,root)=>{root.textContent="tweet";return root}}}',
    }),
  );
  await page.goto("./v1/#url=https://x.com/jack/status/20&maxWidth=280");
  const main = page.locator("main");
  await expect(main).toHaveText("tweet");
  expect(
    await main.evaluate((e) => {
      e.scrollLeft = 100;
      return [e.clientWidth, e.scrollWidth, e.scrollLeft];
    }),
  ).toEqual([280, 300, 20]);
});
test("画面が広くても指定した枠幅に合わせて高さを切り替える", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 800 });
  const src = "./v1/#url=https://stand.fm/episodes/640802374fb050173b3c6e97&align=left&maxWidth=";
  await page.goto(src + "479");
  await expect(page.locator("iframe")).toHaveCSS("height", "219px");
  expect((await page.locator("iframe").boundingBox())?.x).toBe(0);
  await page.goto(src + "480");
  await page.reload();
  await expect(page.locator("iframe")).toHaveCSS("height", "182px");
});

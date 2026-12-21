// @vitest-environment jsdom
import { it, expect } from "vitest";
import { catalog, select } from "../src/v1/providers";
import { parse } from "../src/v1/params";

async function destination(id: string, suffix: string, base?: string) {
  const input = base ?? catalog.find((p) => p.id === id)?.example;
  expect.assert(input);
  const url = new URL(input);
  if (suffix.startsWith("#")) url.hash = suffix;
  else {
    url.search = "";
    url.hash = "";
    url.href += suffix;
  }
  const plan = select(parse(new URLSearchParams({ url: url.href }).toString(), false));
  expect.assert(plan);
  const root = document.createElement("div");
  await plan.render(root, new AbortController().signal);
  const frame = root.querySelector("iframe");
  expect.assert(frame);
  return new URL(frame.src);
}
it.each([
  ["youtube", "?v=jNQXAC9IVRw&t=864s", "?start=864"],
  ["vimeo", "#t=50s", "?dnt=1#t=50s"],

  ["youtube", "?v=jNQXAC9IVRw&t=1h2m3s&end=4000&si=x", "?start=3723&end=4000"],
  ["youtube", "?v=jNQXAC9IVRw&t=1m30s&start=5&end=3", "?start=5"],
  ["youtube", "?v=jNQXAC9IVRw#t=75s", "?start=75"],
  [
    "youtube",
    "?v=jNQXAC9IVRw&t=1m30s&list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs&index=2",
    "?start=90&list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs&index=2",
  ],
  ["youtube", "?v=jNQXAC9IVRw&t=10x&end=0&index=4", ""],
  ["vimeo", "#t=1m30s&end=3m10s&share=copy", "?dnt=1#t=90s&end=190s"],
  ["vimeo", "#t=oops", "?dnt=1"],
  ["loom", "?t=10m8s&sid=abc", "?t=608s"],
  ["loom", "?t=999999h", ""],
  ["listen", "?t=40.5&token=x", "?t=40.5"],
  ["nicovideo", "?from=30&ref=abc", "?from=30"],
  ["spotify", "?t=10", ""],
  [
    "slides",
    "?start=true&loop=false&delayms=3000&start=false&usp=abc#slide=id.p1",
    "?start=true&loop=false&delayms=3000&slide=id.p1",
  ],
  ["slides", "?start=1&loop=on&delayms=-1&slide=bad", ""],
  [
    "googlesheets",
    "?gid=0&single=true&range=A1:B20&headers=true&usp=sharing",
    "?widget=true&headers=true&gid=0&single=true&range=A1%3AB20",
  ],
  [
    "googlesheets",
    "?gid=4&single=false&widget=false&chrome=false#gid=7",
    "?widget=false&headers=false&gid=4&single=false&chrome=false",
  ],
  ["googlesheets", "#gid=77&range=B2", "?widget=true&headers=false&gid=77&range=B2"],
  ["googlesheets", "?gid=-1&single=yes&range=A1%26token%3D2", "?widget=true&headers=false"],
  ["googleforms", "?entry.1=secret&usp=pp_url", "?embedded=true"],
  ["speakerdeck", "?slide=3", "?slide=3"],
  ["slideshare", "?startSlide=4", "?startSlide=4"],
  ["slidescom", "#/2/3", "#/2/3"],
  ["docswell", "#p3", "#p3"],
  [
    "stackblitz",
    "?file=src%2Fmain.ts&view=editor&terminal=run",
    "?embed=1&file=src%2Fmain.ts&view=editor",
  ],
  ["codesandbox", "?file=%2Fsrc%2Fapp.ts&view=preview", "?module=%2Fsrc%2Fapp.ts&view=preview"],
  ["codesandbox", "?module=..%2Fbad&file=ok&view=bad", ""],
  ["miro", "?moveToWidget=12345&moveToViewport=1,2,3,4", "?moveToWidget=12345"],
  ["miro", "?moveToViewport=-2,3,4,5", "?moveToViewport=-2%2C3%2C4%2C5"],
  [
    "owid",
    "?tab=map&time=1992..latest&country=~JPN~USA",
    "?tab=map&time=1992..latest&country=%7EJPN%7EUSA",
  ],
  ["owid", "?tab=wrong&country=bad%26t&time=bad", "?tab=chart"],
  ["figma", "?node-id=2%3A3&t=xxx", "?embed-host=anyframe&node-id=2-3"],
])("%s の表示指定だけを反映する %s", async (id, suffix, expected) => {
  const dest = await destination(id, suffix);
  expect(dest.search + dest.hash).toBe(expected);
});
it("Spotify はエピソードの開始秒を渡す", async () => {
  expect(
    (
      await destination(
        "spotify",
        "?t=22&si=abc",
        "https://open.spotify.com/episode/4SIKOVzMKAFXvvofeFlM7y",
      )
    ).search,
  ).toBe("?t=22");
});
it.each([
  ["marker=35,139", "35,139"],
  ["mlat=1&mlon=-2", "1,-2"],
  ["marker=91,0", null],
  ["marker=bad", null],
] as const)("地図上の位置を検証する %s", async (query, marker) => {
  const dest = await destination(
    "osm",
    "?bbox=0,0,1,1&" + query,
    "https://www.openstreetmap.org/export/embed.html",
  );
  expect(dest.searchParams.get("marker")).toBe(marker);
});

it("再生リストの位置を維持する", async () => {
  const list = "PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs";
  expect(
    (await destination("youtube", "?list=" + list + "&index=3", "https://www.youtube.com/playlist"))
      .search,
  ).toBe("?list=" + list + "&index=3");
});
it("Vimeo の限定公開情報を維持し終了位置の逆転を無視する", async () => {
  expect(
    (await destination("vimeo", "#t=60&end=20", "https://vimeo.com/76979871/1234567890")).href,
  ).toBe("https://player.vimeo.com/video/76979871?h=1234567890&dnt=1#t=60s");
});

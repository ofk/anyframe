import { carryParameters, parameterNames } from "./parameters.ts";
import type { Provider } from "./index.ts";
function frame(
  id: string,
  name: string,
  example: string,
  forms: string[],
  path: RegExp,
  target: string,
  height: number,
  documentation = example,
  originalUrl?: string,
): Provider {
  const { origin, hostname } = new URL(example);
  const hosts = id === "loom" ? [hostname, "loom.com"] : [hostname];
  const origins = hosts.map((host) => "https://" + host);
  const sizing = height ? "fixed" : "ratio";
  return {
    id,
    name,
    example,
    documentation,
    sizing,
    hosts,
    urlPatterns: origins.flatMap((base) => forms.map((form) => base + form)),
    ...(originalUrl ? { embedOnly: true, originalUrl } : {}),
    parameters: [
      height ? "height" : "ratio",
      ...(id === "applemusic" ? ["i"] : []),
      ...parameterNames(id),
    ],
    match(url, opts) {
      if (!origins.includes(url.origin) || !path.test(url.pathname)) return undefined;
      const dest = new URL(url.pathname.replace(path, target), origin);
      carryParameters(id, url, dest);
      let pixels = height;
      if (id === "applemusic") {
        const song = url.searchParams.get("i");
        if (song !== null) {
          if (!/^[1-9]\d{0,15}$/.test(song)) return undefined;
          dest.searchParams.set("i", song);
          pixels = 175;
        }
      }
      if (id === "mixcloud") dest.searchParams.set("feed", url.pathname.replace(/\/?$/, "/"));
      const size = height
        ? { sizing: "fixed" as const, recommendedHeight: opts.height ?? pixels }
        : { sizing: "ratio" as const, ratio: opts.ratio ?? 16 / 9 };
      return {
        provider: id,
        ...size,
        async render(root) {
          const el = document.createElement("iframe");
          el.title = name;
          el.referrerPolicy = "strict-origin-when-cross-origin";
          el.allow = "fullscreen; encrypted-media; picture-in-picture";
          if (size.sizing === "fixed") el.height = String(size.recommendedHeight);
          else el.style.aspectRatio = String(size.ratio);
          el.src = dest.href;
          root.append(el);
        },
      };
    },
  };
}
function comic(id: string, name: string, example: string) {
  return frame(
    id,
    name,
    example,
    ["/episode/{id}"],
    /^\/episode\/([1-9]\d{15,19})(?:\/embed)?\/?$/,
    "/episode/$1/embed",
    480,
  );
}
const googleHelp = "https://support.google.com/docs/answer/183965";
export const frames = [
  frame(
    "voicy",
    "Voicy",
    "https://voicy.jp/channel/767/119222",
    ["/channel/{channel}/{id}"],
    /^\/(?:embed\/)?channel\/([1-9]\d{0,11})\/([1-9]\d{0,11})\/?$/,
    "/embed/channel/$1/$2",
    385,
    "https://corp.voicy.jp/2019/12/05/634/",
  ),
  frame(
    "listen",
    "LISTEN",
    "https://listen.style/p/akikokoe/jmvmn36q",
    ["/p/{show}/{episode}"],
    /^\/p\/([\w-]{1,80})\/([\w-]{8})(?:\/player)?\/?$/,
    "/p/$1/$2/player",
    178,
  ),
  frame(
    "radiotalk",
    "Radiotalk",
    "https://radiotalk.jp/talk/1442565",
    ["/talk/{id}"],
    /^\/(?:talk|embed)\/([1-9]\d{0,11})\/?$/,
    "/embed/$1",
    176,
  ),
  frame(
    "applemusic",
    "Apple Music",
    "https://music.apple.com/us/album/abbey-road-remastered/1441164426",
    ["/{country}/album/{slug}/{id}", "/{country}/album/{slug}/{id}?i={song}"],
    /^\/([a-z]{2})\/album\/((?:[\w.-]|%[\da-fA-F]{2}){1,450})\/([1-9]\d{0,15})\/?$/,
    "https://embed.music.apple.com/$1/album/$2/$3",
    450,
    "https://artists.apple.com/ja-jp/support/1117-apple-music-marketing-tools",
  ),
  frame(
    "mixcloud",
    "Mixcloud",
    "https://www.mixcloud.com/vegarecords/blue-note-mix-by-louie-vega-january-16-17-2024/",
    ["/{user}/{mix}/"],
    /^\/[\w-]{1,60}\/[\w-]{1,200}\/?$/,
    "/widget/iframe/",
    180,
  ),
  frame(
    "bandcamp",
    "Bandcamp",
    "https://bandcamp.com/EmbeddedPlayer/album=314386330/size=large/bgcol=ffffff/linkcol=0687f5/transparent=true/",
    ["/EmbeddedPlayer/album={id}/"],
    /^\/EmbeddedPlayer\/album=([1-9]\d{0,11})\/(?:(?:size|bgcol|linkcol|transparent|tracklist|artwork|package)=[\w-]{1,16}\/)*$/,
    "/EmbeddedPlayer/album=$1/size=large/bgcol=ffffff/linkcol=0687f5/transparent=true/",
    470,
    "https://get.bandcamp.help/",
    "https://sublime-frequencies.bandcamp.com/album/indian-talking-machine-part-two-instrumental-gems-from-the-78rpm-era",
  ),
  frame(
    "loom",
    "Loom",
    "https://www.loom.com/share/55d97a35530c4db5ab2b691514b4f39c",
    ["/share/{id}", "/embed/{id}"],
    /^\/(?:share|embed)\/([a-f0-9]{32})\/?$/,
    "/embed/$1",
    0,
    "https://support.atlassian.com/loom/docs/embed-your-video-into-a-webpage/",
  ),
  frame(
    "ted",
    "TED",
    "https://www.ted.com/talks/sir_ken_robinson_do_schools_kill_creativity",
    ["/talks/{slug}"],
    /^\/talks\/([\w-]{1,200})\/?$/,
    "https://embed.ted.com/talks/$1",
    0,
  ),
  frame(
    "archive",
    "Internet Archive",
    "https://archive.org/details/BigBuckBunny_328",
    ["/details/{id}"],
    /^\/(?:details|embed)\/([\w-][\w.-]{0,99})\/?$/,
    "/embed/$1",
    0,
  ),
  frame(
    "canva",
    "Canva",
    "https://www.canva.com/design/DAFAb626QKM/_xcjbGr8v2zIgDR86MR3TA/view",
    ["/design/{id}/{key}/view"],
    /^\/design\/([\w-]{8,32})\/([\w-]{10,64})\/view\/?$/,
    "/design/$1/$2/view?embed",
    0,
    "https://www.canva.dev/blog/engineering/how-canva-makes-content-embeddable-and-why-you-should-too/",
  ),
  frame(
    "miro",
    "Miro",
    "https://miro.com/app/board/uXjVPZH3NrA=/",
    ["/app/board/{id}/", "/app/live-embed/{id}/"],
    /^\/app\/(?:board|live-embed)\/([\w-]{8,32}={0,2})\/?$/,
    "/app/live-embed/$1/",
    520,
    "https://help.miro.com/hc/en-us/articles/360016335640-Embed-a-Miro-board",
  ),
  frame(
    "slidescom",
    "Slides.com",
    "https://slides.com/hakim/reveal-js",
    ["/{user}/{deck}"],
    /^\/([\w-]{1,64})\/([\w-]{1,140})(?:\/embed)?\/?$/,
    "/$1/$2/embed",
    0,
  ),
  frame(
    "googledocs",
    "Google Docs",
    "https://docs.google.com/document/d/e/2PACX-1vS-0YLNvxSeaMkfZKwKx9q6K4T-lTOFAQzYvuBQvMLon20Ns31EFBWlxv4VC0hgj-eVCCUl2xkLjkI3/pub",
    ["/document/d/e/{id}/pub"],
    /^\/document\/d\/e\/([\w-]{20,128})\/pub\/?$/,
    "/document/d/e/$1/pub?embedded=true",
    520,
    googleHelp,
  ),
  frame(
    "googlesheets",
    "Google Sheets",
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI-XgDRVhy1z0CSrHAvYk_Nz_6agyJQQvCCdS_hN-Vco0mUG6zYRqu-ToLAfgVMlCRRxH3YthpDSTX/pubhtml",
    ["/spreadsheets/d/e/{id}/pubhtml"],
    /^\/spreadsheets\/d\/e\/([\w-]{20,128})\/pubhtml\/?$/,
    "/spreadsheets/d/e/$1/pubhtml?widget=true&headers=false",
    520,
    googleHelp,
  ),
  frame(
    "blueprintue",
    "blueprintUE",
    "https://blueprintue.com/blueprint/0ovgynk-/",
    ["/blueprint/{id}/", "/render/{id}/"],
    /^\/(?:blueprint|render)\/([\w-]{8})\/?$/,
    "/render/$1/",
    460,
  ),
  frame(
    "scratch",
    "Scratch",
    "https://scratch.mit.edu/projects/10015059/",
    ["/projects/{id}/"],
    /^\/projects\/([1-9]\d{0,11})(?:\/embed)?\/?$/,
    "/projects/$1/embed",
    410,
  ),
  frame(
    "geogebra",
    "GeoGebra",
    "https://www.geogebra.org/m/aSnkRwUX",
    ["/m/{id}"],
    /^\/m\/([a-zA-Z0-9]{8})\/?$/,
    "/material/iframe/id/$1",
    480,
  ),
  frame(
    "desmos",
    "Desmos",
    "https://www.desmos.com/calculator/4t8z6tvlha",
    ["/calculator/{id}"],
    /^\/calculator\/([a-z0-9]{10})\/?$/,
    "/calculator/$1?embed",
    480,
  ),
  frame(
    "owid",
    "Our World in Data",
    "https://ourworldindata.org/grapher/life-expectancy",
    ["/grapher/{chart}"],
    /^\/grapher\/([\w-]{1,200})\/?$/,
    "/grapher/$1?tab=chart",
    540,
  ),
  comic("jump", "少年ジャンプ＋", "https://shonenjumpplus.com/episode/9324146138974021341"),
  comic("gardo", "コミックガルド", "https://comic-gardo.com/episode/2550689798308778060"),
  comic("zenon", "ゼノンプラス", "https://comic-zenon.com/episode/2550912965638305777"),
  comic("days", "コミックDAYS", "https://comic-days.com/episode/2550912965979479118"),
  comic(
    "tonarinoyj",
    "となりのヤングジャンプ",
    "https://tonarinoyj.jp/episode/13932016480028985383",
  ),
  comic("webry", "サンデーうぇぶり", "https://www.sunday-webry.com/episode/2550689798702129315"),
  comic("kurage", "くらげバンチ", "https://kuragebunch.com/episode/14079602755256254898"),
  comic("trail", "コミックトレイル", "https://comic-trail.com/episode/12207421984500243856"),
  comic("ogyaaa", "COMIC OGYAAA!!", "https://comic-ogyaaa.com/episode/12207421984660803828"),
  comic("border", "コミックボーダー", "https://comicborder.com/episode/12207421984512655631"),
];

# anyframe

Many services. One iframe.

A self-hostable static site for embedding public content and reporting its display size to the parent page.

[Create an embed](https://ofk.github.io/anyframe/) · [Supported services](https://ofk.github.io/anyframe/services/) · [Automatic resizing](https://ofk.github.io/anyframe/resize/)

**Preview.** MIT is proposed, pending confirmation.

- [Japanese guide](docs/README.md) · [Hosting requirements](docs/deployment.md)
- [Development guide](dev/README.md) · [v1 specification in Japanese](dev/design/anyframe-spec.md)

## Integration

Host the embed on a separate HTTPS origin. Replace the example base URL with your deployment directory, including its trailing slash.

```js
const embed = new URL("./v1/", "https://embed.example.com/anyframe/");
embed.hash = new URLSearchParams({
  url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  id: "video-1",
}).toString();
```

For automatic resizing, follow the [receiver example](dev/design/anyframe-spec.md#9-利用側の契約). Derive the expected origin and ID from the planned embed URL. Register the listener before assigning the URL and inserting the frame. Verify both origin and source, then validate the message and bound the height. The optional SDK handles these checks. A resize describes the embed box. Playback and access to third-party content depend on the provider. Keep secrets out of URLs. Third parties may use storage or make network requests.

See the specification for [parameters](dev/design/anyframe-spec.md#5-呼び出し仕様), [provider formats](dev/design/anyframe-spec.md#6-provider), [events and errors](dev/design/anyframe-spec.md#8-通知-api子から親) and [versioning](dev/design/anyframe-spec.md#33-バージョニング).

## Development environment

Node.js 24.24.0 and npm 11.21.3 for development and builds only. The stack uses strict TypeScript, Vite, Vitest and Playwright. See the [setup plan](dev/development.md) and [provider checklist](dev/design/architecture.md). Run `npm ci`, then `npm run build`. Preview with `DEV_SLOT=0 npm run preview` on port 28401. For development set DEV_SLOT and run `npm run dev`, `npm run typecheck` and `npm test`. Use `mise run check` and `mise run test:e2e` after setup.

## Verified URL examples

Search `/services/` by service name, domain or URL pattern. Select a sample to open the generator with its URL, preview and code in the same tab. Only registered sample IDs such as `?sample=spotify-playlist` trigger automatic previews. The directory also links to the automatic height comparison and the machine-readable `/v1/providers.json`.

Use the public content URL where possible. For entries marked “embed URL only”, the directory shows the original page for reference (`originalUrl` in the JSON). To embed the content, copy the iframe src from the provider’s embed code into the same `url` parameter. Paste only the URL.

Google Slides accepts published links ending in `/pub` and publicly shared presentations ending in `/edit`. SlideShare accepts slideshow links ending in a numeric ID. OpenStreetMap converts `#map=zoom/lat/lon` to bounds using the actual iframe dimensions at first display. Subsequent resizes preserve the map’s current pan and zoom. All three still accept their embed URLs.

Google Maps uses the initial iframe height to convert a map center and zoom into a shared embed. A coordinate search adds a pin. The directory also includes satellite and facility examples. This conversion depends on an undocumented format. For shortened links, directions, or unsupported locations, use the iframe URL from Share → Embed a map.

For Google Forms, use the published respondent link ending in `/viewform`. The generated iframe adds `allow-forms` only for this provider. Add that sandbox token to your own outer iframe when embedding forms. Pre-filled values are dropped. Short links such as forms.gle and TikTok share redirects must be opened first.

For local Niconico playback, use localhost. The player may return HTTP 403 on 127.0.0.1.

<!-- providers -->

- [Apple Music](https://music.apple.com/us/album/abbey-road-remastered/1441164426) — https://music.apple.com/{country}/album/{slug}/{id}, https://music.apple.com/{country}/album/{slug}/{id}?i={song} (fixed)
- [Apple Podcasts](https://podcasts.apple.com/jp/podcast/id1550243290) — https://podcasts.apple.com/{country}/podcast/id{show}, https://podcasts.apple.com/{country}/podcast/{slug}/id{show}?i={episode} (fixed)
- [blueprintUE](https://blueprintue.com/blueprint/0ovgynk-/) — https://blueprintue.com/blueprint/{id}/, https://blueprintue.com/render/{id}/ (fixed)
- [Bluesky](https://bsky.app/profile/bsky.app/post/3n4xmoj7k2c26) — https://bsky.app/profile/{handle-or-did}/post/{rkey} (content)
- [Canva](https://www.canva.com/design/DAFAb626QKM/_xcjbGr8v2zIgDR86MR3TA/view) — https://www.canva.com/design/{id}/{key}/view (ratio)
- [CodePen](https://codepen.io/chriscoyier/pen/gfdDu) — https://codepen.io/{user}/pen/{id} (fixed)
- [CodeSandbox](https://codesandbox.io/s/new) — https://codesandbox.io/s/{id} (fixed)
- [COMIC OGYAAA!!](https://comic-ogyaaa.com/episode/12207421984660803828) — https://comic-ogyaaa.com/episode/{id} (fixed)
- [Desmos](https://www.desmos.com/calculator/4t8z6tvlha) — https://www.desmos.com/calculator/{id} (fixed)
- [Docswell](https://www.docswell.com/s/keima_napo/5PR21G-2026-04-15-222046) — https://www.docswell.com/s/{user}/{id}-{slug}, https://www.docswell.com/slide/{id}/embed (ratio)
- [Figma](https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4) — https://www.figma.com/design/{key} (fixed)
- [GeoGebra](https://www.geogebra.org/m/aSnkRwUX) — https://www.geogebra.org/m/{id} (fixed)
- [GitHub Gist](https://gist.github.com/octocat/6cad326836d38bd3a7ae) — https://gist.github.com/{user}/{id} (content)
- [Google Docs](https://docs.google.com/document/d/e/2PACX-1vS-0YLNvxSeaMkfZKwKx9q6K4T-lTOFAQzYvuBQvMLon20Ns31EFBWlxv4VC0hgj-eVCCUl2xkLjkI3/pub) — https://docs.google.com/document/d/e/{id}/pub (fixed)
- [Google Forms](https://docs.google.com/forms/d/e/1FAIpQLSd4Kedm-AlsaNGAR6IhKentMQmRD9PZuVarzYTD8797mvgzGQ/viewform) — https://docs.google.com/forms/d/e/{id}/viewform (fixed)
- [Google Maps](https://www.google.com/maps/@35.65858,139.74543,15z) — https://www.google.com/maps/@{lat},{lng},{zoom}z, https://www.google.com/maps?q={lat},{lng}&z={zoom}, https://www.google.com/maps/search/?api=1&query={lat},{lng}, https://www.google.com/maps/@?api=1&map_action=map&center={lat},{lng}&zoom={zoom}, https://www.google.com/maps/place/{place}/@{lat},{lng},{zoom}z/data={data}, https://www.google.com/maps?cid={cid}, https://www.google.com/maps?ftid={ftid}, https://www.google.com/maps/embed?pb={pb} (fixed)
- [Google Sheets](https://docs.google.com/spreadsheets/d/e/2PACX-1vQI-XgDRVhy1z0CSrHAvYk_Nz_6agyJQQvCCdS_hN-Vco0mUG6zYRqu-ToLAfgVMlCRRxH3YthpDSTX/pubhtml) — https://docs.google.com/spreadsheets/d/e/{id}/pubhtml (fixed)
- [Google Slides](https://docs.google.com/presentation/d/e/2PACX-1vTsSj-oftLksGEKTkzCoBSIpzooO61ZMGAUzoGBv7u20OzMQK8ctX3gCpWTMm4UowrrWumFrdQsY0Cd/pub) — https://docs.google.com/presentation/d/e/{id}/pub, https://docs.google.com/presentation/d/{id}/edit, https://docs.google.com/presentation/d/{id}/view, https://docs.google.com/presentation/d/{id}/preview, https://docs.google.com/presentation/d/{id}/present, https://docs.google.com/presentation/d/{id}/embed, https://docs.google.com/presentation/d/e/{id}/embed, https://docs.google.com/presentation/d/e/{id}/pubembed (ratio)
- [Instagram](https://www.instagram.com/p/CUbHfhpswxt/) — https://www.instagram.com/p/{code}/, https://www.instagram.com/reel/{code}/ (content)
- [Internet Archive](https://archive.org/details/BigBuckBunny_328) — https://archive.org/details/{id} (ratio)
- [JSFiddle](https://jsfiddle.net/hw9rcLL8/) — https://jsfiddle.net/{id}/ (fixed)
- [LISTEN](https://listen.style/p/akikokoe/jmvmn36q) — https://listen.style/p/{show}/{episode} (fixed)
- [Loom](https://www.loom.com/share/55d97a35530c4db5ab2b691514b4f39c) — https://www.loom.com/share/{id} (ratio)
- [Miro](https://miro.com/app/board/uXjVPZH3NrA=/) — https://miro.com/app/board/{id}/ (fixed)
- [Mixcloud](https://www.mixcloud.com/vegarecords/blue-note-mix-by-louie-vega-january-16-17-2024/) — https://www.mixcloud.com/{user}/{mix}/ (fixed)
- [note](https://note.com/ruindig/n/n523d7ec4d403) — https://note.com/{user}/n/{key} (content)
- [OpenStreetMap](https://www.openstreetmap.org/#map=15/35.66000/139.75000) — https://www.openstreetmap.org/#map={zoom}/{lat}/{lon}, https://www.openstreetmap.org/export/embed.html?bbox={west,south,east,north} (fixed)
- [Our World in Data](https://ourworldindata.org/grapher/life-expectancy) — https://ourworldindata.org/grapher/{chart} (fixed)
- [Radiotalk](https://radiotalk.jp/talk/1442565) — https://radiotalk.jp/talk/{id} (fixed)
- [Scratch](https://scratch.mit.edu/projects/10015059/) — https://scratch.mit.edu/projects/{id}/ (fixed)
- [Slides.com](https://slides.com/hakim/reveal-js) — https://slides.com/{user}/{deck} (ratio)
- [SlideShare](https://www.slideshare.net/slideshow/business-quotes-for-2011/6435157) — https://www.slideshare.net/slideshow/{slug}/{id}, https://www.slideshare.net/slideshow/embed_code/{id}, https://www.slideshare.net/slideshow/embed_code/key/{key} (ratio)
- [SoundCloud](https://soundcloud.com/forss/flickermood) — https://soundcloud.com/{user}/{track} (fixed)
- [Spotify](https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT) — https://open.spotify.com/track/{id}, https://open.spotify.com/album/{id}, https://open.spotify.com/playlist/{id}, https://open.spotify.com/show/{id}, https://open.spotify.com/episode/{id} (fixed)
- [StackBlitz](https://stackblitz.com/edit/angular) — https://stackblitz.com/edit/{id} (fixed)
- [stand.fm](https://stand.fm/episodes/640802374fb050173b3c6e97) — https://stand.fm/episodes/{id} (fixed)
- [TED](https://www.ted.com/talks/sir_ken_robinson_do_schools_kill_creativity) — https://www.ted.com/talks/{slug} (ratio)
- [TikTok](https://www.tiktok.com/@scout2015/video/6718335390845095173) — https://www.tiktok.com/@{user}/video/{id} (ratio)
- [Vimeo](https://vimeo.com/76979871) — https://vimeo.com/{id} (ratio)
- [Voicy](https://voicy.jp/channel/767/119222) — https://voicy.jp/channel/{channel}/{id} (fixed)
- [X](https://x.com/jack/status/20) — https://x.com/{user}/status/{id}, https://twitter.com/{user}/status/{id}, https://mobile.twitter.com/{user}/status/{id} (content)
- [YouTube](https://www.youtube.com/watch?v=jNQXAC9IVRw) — https://www.youtube.com/watch?v={videoId}, https://youtu.be/{videoId}, https://www.youtube.com/shorts/{videoId}, https://www.youtube.com/live/{videoId}, https://www.youtube.com/embed/{videoId}, https://www.youtube.com/playlist?list={playlistId} (ratio)
- [くらげバンチ](https://kuragebunch.com/episode/14079602755256254898) — https://kuragebunch.com/episode/{id} (fixed)
- [コミックDAYS](https://comic-days.com/episode/2550912965979479118) — https://comic-days.com/episode/{id} (fixed)
- [コミックガルド](https://comic-gardo.com/episode/2550689798308778060) — https://comic-gardo.com/episode/{id} (fixed)
- [コミックトレイル](https://comic-trail.com/episode/12207421984500243856) — https://comic-trail.com/episode/{id} (fixed)
- [コミックボーダー](https://comicborder.com/episode/12207421984512655631) — https://comicborder.com/episode/{id} (fixed)
- [サンデーうぇぶり](https://www.sunday-webry.com/episode/2550689798702129315) — https://www.sunday-webry.com/episode/{id} (fixed)
- [ゼノンプラス](https://comic-zenon.com/episode/2550912965638305777) — https://comic-zenon.com/episode/{id} (fixed)
- [となりのヤングジャンプ](https://tonarinoyj.jp/episode/13932016480028985383) — https://tonarinoyj.jp/episode/{id} (fixed)
- [ニコニコ動画](https://www.nicovideo.jp/watch/sm9) — https://www.nicovideo.jp/watch/{id}, https://nico.ms/{id} (ratio)
- [少年ジャンプ＋](https://shonenjumpplus.com/episode/9324146138974021341) — https://shonenjumpplus.com/episode/{id} (fixed)
- [Bandcamp](https://bandcamp.com/EmbeddedPlayer/album=314386330/size=large/bgcol=ffffff/linkcol=0687f5/transparent=true/) — https://bandcamp.com/EmbeddedPlayer/album={id}/ (fixed, embed URL only)
- [Speaker Deck](https://speakerdeck.com/player/923574ea8b1b487a8625ae8012497051) — https://speakerdeck.com/player/{id} (ratio, embed URL only)

<!-- /providers -->

## Embedding

Open the generator, choose a sample or submit an HTTPS URL and copy the desired snippet. Input goes into the fragment exactly once. Recreate the frame when changing it. A minimal fixed-height example follows.

```html
<iframe title="Embedded content" src="https://embed.example.com/v1/#url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DjNQXAC9IVRw"
  sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
  allow="fullscreen; encrypted-media; picture-in-picture" referrerpolicy="no-referrer"
  loading="lazy" style="display:block;width:100%;height:360px;border:0"></iframe>
```

For automatic height, use the URL created under Integration and run the following in a module. The host must allow cross-origin module requests.

```js
const frame = document.createElement("iframe");
frame.title = "Embedded content";
frame.sandbox.value = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation";
frame.allow = "fullscreen; encrypted-media; picture-in-picture";
frame.referrerPolicy = "no-referrer";
frame.style.cssText = "display:block;width:100%;height:360px;border:0";
const { attachResize } = await import(new URL("resize.js", embed).href);
const detach = attachResize(frame, { src: embed.href, maxHeight: 4000 });
frame.src = embed.href;
document.body.append(frame);
```

Call `detach()` before removal. To receive resize messages manually, replace the import and attach lines with the following.

```js
function receive(event) {
  const m = event.data;
  if (event.origin !== embed.origin || event.source !== frame.contentWindow) return;
  if (!m || m.source !== "embed" || m.version !== 1 || m.id !== "video-1") return;
  if (m.type === "resize" && Number.isSafeInteger(m.height) && m.height > 0 && m.height <= 4000)
    frame.style.height = m.height + "px";
}
window.addEventListener("message", receive);
const detach = () => window.removeEventListener("message", receive);
```

## v1 contract

CodePen accepts default-tab (html, css, js, result or a code tab paired with result). Figma design links may include a file name and a numeric node-id such as 123-45. Try resize/?provider=codepen or resize/?provider=figma. Both default to a fixed height (400 and 520 px respectively). Provider policies may block requests in some browsers.

- `url` is required (HTTPS, up to 8192 characters, no credentials or custom ports). First value wins. Invalid optional values are ignored.
- The generator omits `id` from URLs and both HTML formats. The preview uses `id=preview` internally. To distinguish multiple frames, append `&id=video-1` or `&id=video-2` to the generated URL fragment before registering each receiver. Use `&amp;id=video-1` in an HTML attribute. Without an ID, the message field `id` defaults to null. Use 1–64 ASCII letters, digits, underscores or hyphens. It identifies a frame and grants no privileges.
- `theme` accepts light, dark or auto (default). `lang` accepts a language tag and defaults to the browser language. X receives both settings. Google Maps uses the language and optional region when generating a new embed. A supplied pb keeps its own settings.
- `height` overrides fixed embeds (integer 1–4000 px). `ratio` overrides width divided by height (0.25–4, default 16:9, TikTok 9:16, Docswell 4:3). Content embeds use the measured wrapper. Width-limited cards are centered. When the available card width changes, note reloads to report its new height. Fixed embeds such as Google Forms may still have internal whitespace or scrolling.
- YouTube accepts playlist links or a video with a list ID. TikTok uses the official player at up to 360 px wide. The player may display an app prompt. Instagram supports posts and reels.
- Apple Podcasts accepts shows and episodes (the i parameter selects the episode). Spotify accepts tracks, albums, playlists, shows and episodes. Use a stand.fm episode page for a single broadcast.
- YouTube accepts integer seconds in start or t. Gist accepts file and runs the official script in a sandbox. Bluesky handles are resolved through the public Bluesky API. Bluesky, Instagram and note resize when their frames report a height.

All messages carry source "embed", version 1, id and type. See the deployed `v1/schema.json` and `v1/types.d.ts` for the full contract.

| Event       | Timing and fields                                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| ready       | Once before initialization. Includes provider and sizing, plus ratio or recommendedHeight when applicable.                  |
| rendered    | Initialization finished for provider.                                                                                       |
| resize      | Positive integer width and height in CSS pixels, initially and on change, including fallback content. May precede rendered. |
| unsupported | Missing, unsafe or unsupported target.                                                                                      |
| error       | Detected initialization failure. Code is load_failed, not_found, timeout (10 seconds), rate_limited or config_required.     |

Handle unsupported, error and excess height with a safe link or alternate UI. Host widgets on a dedicated origin separate from authenticated apps. Same-origin previews do not offer complete isolation. Provider outages and browser policies may affect results.

## Self-hosting and compatibility

For GitHub Pages, select GitHub Actions as the source and push to `main` or run the GitHub Pages workflow on `main`. On other HTTPS static hosts, publish the contents of `dist/` including dotfiles and enable directory indexes. Preserve relative paths. Open `/resize/` to compare SDK and manual resizing for the same sample. Select a provider and drag the width slider to see the dimensions and inspect the last ten messages in each frame. YouTube is the default. Share a selection with a link such as `/resize/?provider=codepen`. Validate from a different origin before deployment. Set VITE_EMBED_URL to a trusted absolute HTTPS v1 directory with a trailing slash at build time to separate preview and embed origins. Keep v1 assets when introducing breaking changes under v2.

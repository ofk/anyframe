# anyframe

English · [日本語](README.ja.md)

Many services. One iframe.

Turn a public URL into an iframe that can report its size to the parent page. Use [anyframe on GitHub Pages](https://ofk.github.io/anyframe/) without installing anything, or [host your own copy](#self-hosting-and-compatibility) to control the domain and updates.

[Create an embed](https://ofk.github.io/anyframe/) · [Supported services](https://ofk.github.io/anyframe/services/) · [Automatic resizing](https://ofk.github.io/anyframe/resize/)

[Releases](https://github.com/ofk/anyframe/releases) · Licensed under the [MIT License](LICENSE).

[Quick start](#quick-start) · [Embedding](#embedding) · [v1 contract](#v1-contract) · [Self-hosting](#self-hosting-and-compatibility) · [Verified URL examples](#verified-url-examples)

## Quick start

1. Open the [embed generator](https://ofk.github.io/anyframe/). Paste a public HTTPS URL and select Preview, or choose a sample. Keep credentials and private links out of the input.
2. Check the dimensions and adjust the settings available for that URL.
3. Choose **Embed URL** for an existing iframe, **HTML (fixed height)** for a 360 px frame or **HTML (auto-resize)** to adjust the height with JavaScript. Select **Copy** and paste the result into your site.

A resize describes the embed box. Playback and access depend on the provider. Third parties may use storage or make network requests.

### Width and alignment

**Max width (px)** limits an embed without making it wider than its container. Leave it empty for the service default. **Alignment** places a narrower embed on the left, in the center (default), or on the right. To set these options manually, append `&maxWidth=400&align=left` to the anyframe fragment. Use whole CSS pixels from 1 to 4000 and `left`, `center` or `right`.

Both HTML formats size and position the iframe itself. With just the embed URL, the options apply inside your iframe. A 400 px limit still fits a 320 px column. When handling resize messages, update only the height so the frame can grow again.

Default caps are TikTok 360 px, Radiotalk 460 px, X 550 px, Bluesky 600 px, GeoGebra 640 px, and Bandcamp and note 700 px. A smaller user limit wins. X scrolls horizontally inside frames narrower than 300 px. Other services use the available width and may keep their own internal margins.

### Enhanced privacy

For YouTube, Vimeo and X, **Enhanced privacy** is on by default. Clear it to try the provider’s standard player settings if content fails to display or you need analytics. This reloads the preview and updates the generated code. A new URL starts with protection on. A failed embed never switches modes automatically.

- YouTube uses [Privacy Enhanced Mode](https://support.google.com/youtube/answer/171780?hl=en) for videos and playlists.
- Vimeo uses [`dnt=1`](https://help.vimeo.com/hc/en-us/articles/12426260232977-About-Player-Parameters) to limit session data and analytics, including for existing anyframe URLs. [Essential cookies and existing cookies](https://help.vimeo.com/hc/en-us/articles/26080940921361-Vimeo-Player-Cookies) may still be used.
- X passes `dnt: true` to the [official widget](https://platform.twitter.com/widgets.js).

These settings still allow external requests. They do not guarantee cookie-free playback or replace a consent flow.

### Find a service

Search [Supported services](https://ofk.github.io/anyframe/services/) by service name, domain or URL pattern. Use the different samples to compare content lengths and formats. Select a sample to open the generator with its URL, preview and code in the same tab. Only registered sample IDs such as `?sample=spotify-playlist` trigger automatic previews. The directory also links to the automatic height comparison and the machine-readable [service list](https://ofk.github.io/anyframe/v1/providers.json).

Use the public content URL where possible. For entries marked “embed URL only”, the directory shows the original page for reference (`originalUrl` in the JSON). To embed the content, copy the iframe src from the provider’s embed code into the same `url` parameter. Paste only the URL.

### Compare automatic resizing

Open [Auto-resize](https://ofk.github.io/anyframe/resize/) to compare the SDK with a manual receiver. Choose a service and drag the width slider. At 320 px wide, YouTube defaults to 180 px high while CodePen stays at 400 px. Each frame shows its last ten messages. Expand the invalid URL example to inspect the fallback. YouTube is the default. Share the current selection with a link such as [the CodePen comparison](https://ofk.github.io/anyframe/resize/?provider=codepen).

## Embedding

The examples below use the public deployment. You can paste the [fixed-height HTML](#fixed-height) directly into your page. For [automatic height](#automatic-height), the SDK loads from the same deployment as the iframe.

To build the iframe URL in JavaScript, use the deployment directory as the base. Encode the original URL once with `URLSearchParams`.

```js
const embed = new URL("./v1/", "https://ofk.github.io/anyframe/");
embed.hash = new URLSearchParams({
  url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  id: "video-1",
}).toString();
```

### Fixed height

```html
<iframe title="Embedded content" src="https://ofk.github.io/anyframe/v1/#url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DjNQXAC9IVRw"
  sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
  allow="fullscreen; encrypted-media; picture-in-picture" referrerpolicy="no-referrer"
  loading="lazy" style="display:block;width:100%;height:360px;border:0"></iframe>
```

### Automatic height

Run the following in a module using `embed` from above. The SDK checks the sender and message contents. Register it before assigning the URL and inserting the frame so that early messages reach the receiver.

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

Call `detach()` before removal and recreate the frame when changing the target. To receive resize messages manually, replace the import and attach lines with the following.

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

### Identify multiple frames

The generator omits `id` from URLs and both HTML formats. The preview uses `id=preview` internally. To distinguish multiple frames, append `&id=video-1` or `&id=video-2` to the generated URL fragment before registering each receiver. Use `&amp;id=video-1` in an HTML attribute. Without an ID, the message field `id` defaults to null. Use 1–64 ASCII letters, digits, underscores or hyphens. It identifies a frame and grants no privileges.

```js
const src = new URL("https://ofk.github.io/anyframe/v1/#url=https%3A%2F%2Fyoutu.be%2FjNQXAC9IVRw");
const params = new URLSearchParams(src.hash.slice(1));
params.set("id", "video-1");
src.hash = params.toString();
```

Pass the updated URL to both the SDK and the iframe. A manual receiver must check the expected ID after verifying the origin and source. Match `null` when no ID is set.

## v1 contract

- `url` is required (HTTPS, up to 8192 characters, no credentials or custom ports). First value wins. Invalid optional values are ignored.
- `id` identifies a frame. See [Identify multiple frames](#identify-multiple-frames).
- `privacy` accepts `enhanced` (default, omitted in generated code) or `standard`. Append `&privacy=standard` to the anyframe URL fragment, outside the encoded content URL. Invalid values use `enhanced`. Only services listing `privacy` in `parameters` support [this setting](#enhanced-privacy).
- `theme` accepts light, dark or auto (default). `lang` accepts a language tag and defaults to the browser language. X receives both settings. GitHub uses the theme. Google Maps uses the language and optional region when generating a new embed. A supplied pb keeps its own settings.
- `height` overrides fixed embeds (integer 1–4000 px). `ratio` overrides width divided by height (0.25–4, default 16:9, TikTok 9:16, Docswell 4:3). Content embeds use the measured wrapper. Width-limited cards are centered. A note card starts at 200px and adjusts to the reported height. After a width change settles, a hidden frame loads the article again to measure it while the original card stays visible. Fixed embeds such as Google Forms may still have internal whitespace or scrolling.

All messages carry source "embed", version 1, id and type. See the [JSON schema](https://ofk.github.io/anyframe/v1/schema.json) and [TypeScript types](https://ofk.github.io/anyframe/v1/types.d.ts) for the full contract.

| Event       | Timing and fields                                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| ready       | Once before initialization. Includes provider and sizing, plus ratio or recommendedHeight when applicable.                  |
| rendered    | Initialization finished for provider.                                                                                       |
| resize      | Positive integer width and height in CSS pixels, initially and on change, including fallback content. May precede rendered. |
| unsupported | Missing, unsafe or unsupported target.                                                                                      |
| error       | Detected initialization failure. Code is load_failed, not_found, timeout (10 seconds), rate_limited or config_required.     |

Handle unsupported, error and excess height with a safe link or alternate UI. Host widgets on a dedicated origin separate from authenticated apps. Same-origin previews do not offer complete isolation. Provider outages and browser policies may affect results.

## Self-hosting and compatibility

Build with Node.js 24.24.0, npm 11.21.3 and a POSIX shell. The static host does not need Node.js.

1. Fork or clone the repository. Run `npm ci`, then `npm run build`. Preview with `DEV_SLOT=0 npm run preview` on port 28401.
2. For GitHub Pages, enable Actions on the fork, select [GitHub Actions as the source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and push to `main` or run the GitHub Pages workflow on `main`. On other HTTPS static hosts, publish the contents of `dist/` including dotfiles. Serve each directory's index.html and preserve relative paths.
3. Open the generator on your own deployment to create code that uses your host. In the examples above, replace `https://ofk.github.io/anyframe/` with your deployment directory, including the trailing slash. Keep `v1/` after that directory. Use a separate origin for embeds, especially when hosting authenticated apps. Paths alone do not isolate origins.
4. Check that all public paths work under your deployment prefix and that response headers allow embedding. Serve modules with a JavaScript MIME type. If cross-origin module requests are unavailable, host the SDK on the parent site or use the manual receiver.
5. Verify notifications, fallback UI and external requests from a parent on another origin. Keep v1 assets available when introducing v2.

For Cloudflare Pages, Netlify or Vercel, set the build command to `npm run build` and the output directory to `dist`. On hosts without directory indexes, map trailing slashes to index.html. To separate preview and embed origins, set `VITE_EMBED_URL` to a trusted absolute HTTPS URL ending in `/v1/` at build time.

## Development environment

The stack uses strict TypeScript, Vite, Vitest and Playwright. Set `DEV_SLOT` and run `npm run dev`, `npm run typecheck` and `npm test`. After setting up mise, run `mise run check` and `mise run test:e2e`.

## Verified URL examples

### Choosing a URL

Niconico accepts watch pages and `nico.ms` links. Use article URLs for note and either presentation or embed URLs for Docswell. Google Slides accepts published links ending in `/pub` and publicly shared presentations ending in `/edit`. SlideShare accepts slideshow links ending in a numeric ID. OpenStreetMap converts `#map=zoom/lat/lon` to bounds using the actual iframe dimensions at first display. Subsequent resizes preserve the map’s current pan and zoom. Google Slides, SlideShare and OpenStreetMap also accept their embed URLs.

YouTube accepts video and playlist embeds from `www.youtube.com` and `www.youtube-nocookie.com`. For unlisted Vimeo videos, keep the ten hexadecimal characters after the video ID or the player's `?h=` parameter. Anyone who can read the generated code can see this value. Only share links you are authorized to distribute. Vimeo's embedding restrictions still apply.

Google Maps uses the initial iframe height to convert a map center and zoom into a shared embed. A coordinate search adds a pin. The directory also includes satellite and facility examples. This conversion depends on an undocumented format. For shortened links, directions, or unsupported locations, use the iframe URL from Share → Embed a map.

Google Maps accepts `/maps/@35.65858,139.74543,15z` for a center and zoom or `/maps/search/?api=1&query=35.65858,139.74543` for a pin at zoom 15. For satellite imagery use `map_action=map` with `basemap=satellite`. Use a CID, FTID or place URL with identifiers for a facility. Google controls the card details and final zoom.

Use published Google Docs links ending in `/pub` and Sheets links ending in `/pubhtml`. Edit links are unsupported. For comics use a single episode URL. Speaker Deck and Bandcamp albums require the iframe URL. Direct media URLs are unsupported.

### GitHub files

Paste a public GitHub file URL containing `/blob/` and a branch, tag or commit. Show the whole file, [one line](https://github.com/octocat/Spoon-Knife/blob/main/README.md#L3) or [a range](https://github.com/octocat/Spoon-Knife/blob/main/README.md#L1-L3). Use a commit permalink to keep the lines stable. Each viewer fetches the file from raw.githubusercontent.com without credentials, even for a single line. Public UTF-8 text up to 1 MiB is supported. Images, binary files and unavailable ranges link back to GitHub. Long excerpts and unknown languages use plain text.

### Options in the original URL

Paste the complete URL, including its query and fragment. When building a link manually, pass it as one value to `URLSearchParams({ url })`. The generated link contains the original URL, so keep secrets out of it. Only selected options reach the player. Check each entry's `parameters` in the [service list](https://ofk.github.io/anyframe/v1/providers.json).

- YouTube videos accept `t=1m30s`, `#t=90s` or `start=90` (takes precedence), and an absolute `end` in seconds. Use `index` with `list`. Vimeo accepts `#t=30s&end=60s`. Use `t` for Loom, LISTEN and Spotify episodes, and `from` for Niconico.
- Google Slides accepts `?start=true&loop=true&delayms=3000` for automatic progression, repetition and the interval in milliseconds. A slide ID such as `#slide=id.p2` selects the starting slide. For Docswell use `#p2`, Slides.com `#/2`, Speaker Deck `?slide=2` and SlideShare `?startSlide=2`.
- For published Google Sheets, use `/pubhtml?gid=0&single=true&range=A1:B20` with the actual published sheet ID. A fragment such as `#gid=42` also works. Query values take precedence. An unavailable sheet may require sign-in.
- Select a file with `file` in StackBlitz or `module` in CodeSandbox. Use `node-id` for Figma, `moveToWidget` or `moveToViewport` for Miro, `marker` or `mlat` and `mlon` for OpenStreetMap, and `tab`, `time` and `country` for Our World in Data.

Players may ignore options or restrict playback.

### Video and audio

For local Niconico playback, use localhost. The player may return HTTP 403 on 127.0.0.1.

- YouTube accepts playlist links or a video with a list ID. TikTok uses the official player at up to 360 px wide. The player may display an app prompt. Instagram supports posts and reels.
- Apple Podcasts accepts shows and episodes (the i parameter selects the episode). Spotify accepts tracks, albums, artists, playlists, shows and episodes. All six work with regular links, language prefixes such as `/intl-ja/` and `/embed/` URLs. Use a stand.fm episode page for a single broadcast.
- Gist runs the official script in a sandbox. Paste a [file link](https://gist.github.com/yyx990803/762ec427882a61be3e4affe02f8af555#file-counter-vue) to display only that file. A nonempty `?file=counter.vue` takes priority. An anchor loads the whole Gist and shows all files if no file ID matches. Bluesky handles are resolved through the public Bluesky API. Bluesky, Instagram and note resize when their frames report a height.

Use `?i=` with an Apple Music album to select a track. Use individual broadcasts for Voicy, Radiotalk and LISTEN. Open TikTok short links in a browser first. With no explicit height, stand.fm uses 219 px below 480 px wide and 182 px otherwise.

### Google Forms

For Google Forms, use the published respondent link ending in `/viewform`. The generated iframe adds `allow-forms` only for this provider. Add that sandbox token to your own outer iframe when embedding forms. Pre-filled values are dropped. Open short links in a browser first. Submitting a preview sends a real response. The default height is 1200 px, or 1560 px at widths up to 480 px.

### CodePen and Figma

CodePen accepts default-tab (html, css, js, result or a code tab paired with result). Figma design links may include a file name and a numeric node-id such as 123-45. Try `resize/?provider=codepen` or `resize/?provider=figma`. Both default to a fixed height (400 and 520 px respectively). Provider policies may block requests in some browsers. Figma share tokens are discarded.

### URL patterns by service

Select a service name to open a real example. In the URL patterns, replace placeholders such as `{id}` with values from your content URL. Sizing follows a fixed height (`fixed`), an aspect ratio (`ratio`) or the measured wrapper (`content`).

<!-- providers -->

- [Apple Music](https://music.apple.com/us/album/abbey-road-remastered/1441164426) (fixed)
  - `https://music.apple.com/{country}/album/{slug}/{id}`
  - `https://music.apple.com/{country}/album/{slug}/{id}?i={song}`
- [Apple Podcasts](https://podcasts.apple.com/jp/podcast/id1550243290) (fixed)
  - `https://podcasts.apple.com/{country}/podcast/id{show}`
  - `https://podcasts.apple.com/{country}/podcast/{slug}/id{show}?i={episode}`
- [blueprintUE](https://blueprintue.com/blueprint/0ovgynk-/) (fixed)
  - `https://blueprintue.com/blueprint/{id}/`
  - `https://blueprintue.com/render/{id}/`
- [Bluesky](https://bsky.app/profile/bsky.app/post/3n4xmoj7k2c26) (content)
  - `https://bsky.app/profile/{handle-or-did}/post/{rkey}`
- [Canva](https://www.canva.com/design/DAFAb626QKM/_xcjbGr8v2zIgDR86MR3TA/view) (ratio)
  - `https://www.canva.com/design/{id}/{key}/view`
- [CodePen](https://codepen.io/chriscoyier/pen/gfdDu) (fixed)
  - `https://codepen.io/{user}/pen/{id}`
- [CodeSandbox](https://codesandbox.io/s/new) (fixed)
  - `https://codesandbox.io/s/{id}`
- [COMIC OGYAAA!!](https://comic-ogyaaa.com/episode/12207421984660803828) (fixed)
  - `https://comic-ogyaaa.com/episode/{id}`
- [Desmos](https://www.desmos.com/calculator/4t8z6tvlha) (fixed)
  - `https://www.desmos.com/calculator/{id}`
- [Docswell](https://www.docswell.com/s/keima_napo/5PR21G-2026-04-15-222046) (ratio)
  - `https://www.docswell.com/s/{user}/{id}-{slug}`
  - `https://www.docswell.com/slide/{id}/embed`
- [Figma](https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4) (fixed)
  - `https://www.figma.com/design/{key}`
- [GeoGebra](https://www.geogebra.org/m/aSnkRwUX) (fixed)
  - `https://www.geogebra.org/m/{id}`
- [GitHub](https://github.com/octocat/Spoon-Knife/blob/main/README.md#L1-L3) (content)
  - `https://github.com/{owner}/{repo}/blob/{ref}/{path}`
  - `https://github.com/{owner}/{repo}/blob/{ref}/{path}#L{start}`
  - `https://github.com/{owner}/{repo}/blob/{ref}/{path}#L{start}-L{end}`
- [GitHub Gist](https://gist.github.com/octocat/6cad326836d38bd3a7ae) (content)
  - `https://gist.github.com/{user}/{id}`
- [Google Docs](https://docs.google.com/document/d/e/2PACX-1vS-0YLNvxSeaMkfZKwKx9q6K4T-lTOFAQzYvuBQvMLon20Ns31EFBWlxv4VC0hgj-eVCCUl2xkLjkI3/pub) (fixed)
  - `https://docs.google.com/document/d/e/{id}/pub`
- [Google Forms](https://docs.google.com/forms/d/e/1FAIpQLSd4Kedm-AlsaNGAR6IhKentMQmRD9PZuVarzYTD8797mvgzGQ/viewform) (fixed)
  - `https://docs.google.com/forms/d/e/{id}/viewform`
- [Google Maps](https://www.google.com/maps/@35.65858,139.74543,15z) (fixed)
  - `https://www.google.com/maps/@{lat},{lng},{zoom}z`
  - `https://www.google.com/maps?q={lat},{lng}&z={zoom}`
  - `https://www.google.com/maps/search/?api=1&query={lat},{lng}`
  - `https://www.google.com/maps/@?api=1&map_action=map&center={lat},{lng}&zoom={zoom}`
  - `https://www.google.com/maps/place/{place}/@{lat},{lng},{zoom}z/data={data}`
  - `https://www.google.com/maps?cid={cid}`
  - `https://www.google.com/maps?ftid={ftid}`
  - `https://www.google.com/maps/embed?pb={pb}`
- [Google Sheets](https://docs.google.com/spreadsheets/d/e/2PACX-1vQI-XgDRVhy1z0CSrHAvYk_Nz_6agyJQQvCCdS_hN-Vco0mUG6zYRqu-ToLAfgVMlCRRxH3YthpDSTX/pubhtml) (fixed)
  - `https://docs.google.com/spreadsheets/d/e/{id}/pubhtml`
- [Google Slides](https://docs.google.com/presentation/d/e/2PACX-1vTsSj-oftLksGEKTkzCoBSIpzooO61ZMGAUzoGBv7u20OzMQK8ctX3gCpWTMm4UowrrWumFrdQsY0Cd/pub) (ratio)
  - `https://docs.google.com/presentation/d/e/{id}/pub`
  - `https://docs.google.com/presentation/d/{id}/edit`
  - `https://docs.google.com/presentation/d/{id}/view`
  - `https://docs.google.com/presentation/d/{id}/preview`
  - `https://docs.google.com/presentation/d/{id}/present`
  - `https://docs.google.com/presentation/d/{id}/embed`
  - `https://docs.google.com/presentation/d/e/{id}/embed`
  - `https://docs.google.com/presentation/d/e/{id}/pubembed`
- [Instagram](https://www.instagram.com/p/CUbHfhpswxt/) (content)
  - `https://www.instagram.com/p/{code}/`
  - `https://www.instagram.com/reel/{code}/`
- [Internet Archive](https://archive.org/details/BigBuckBunny_328) (ratio)
  - `https://archive.org/details/{id}`
- [JSFiddle](https://jsfiddle.net/hw9rcLL8/) (fixed)
  - `https://jsfiddle.net/{id}/`
- [LISTEN](https://listen.style/p/akikokoe/jmvmn36q) (fixed)
  - `https://listen.style/p/{show}/{episode}`
- [Loom](https://www.loom.com/share/55d97a35530c4db5ab2b691514b4f39c) (ratio)
  - `https://www.loom.com/share/{id}`
  - `https://www.loom.com/embed/{id}`
  - `https://loom.com/share/{id}`
  - `https://loom.com/embed/{id}`
- [Miro](https://miro.com/app/board/uXjVPZH3NrA=/) (fixed)
  - `https://miro.com/app/board/{id}/`
  - `https://miro.com/app/live-embed/{id}/`
- [Mixcloud](https://www.mixcloud.com/vegarecords/blue-note-mix-by-louie-vega-january-16-17-2024/) (fixed)
  - `https://www.mixcloud.com/{user}/{mix}/`
- [note](https://note.com/ruindig/n/n523d7ec4d403) (content)
  - `https://note.com/{user}/n/{key}`
- [OpenStreetMap](https://www.openstreetmap.org/#map=15/35.66000/139.75000) (fixed)
  - `https://www.openstreetmap.org/#map={zoom}/{lat}/{lon}`
  - `https://www.openstreetmap.org/export/embed.html?bbox={west,south,east,north}`
- [Our World in Data](https://ourworldindata.org/grapher/life-expectancy) (fixed)
  - `https://ourworldindata.org/grapher/{chart}`
- [Radiotalk](https://radiotalk.jp/talk/1442565) (fixed)
  - `https://radiotalk.jp/talk/{id}`
- [Scratch](https://scratch.mit.edu/projects/10015059/) (fixed)
  - `https://scratch.mit.edu/projects/{id}/`
- [Slides.com](https://slides.com/hakim/reveal-js) (ratio)
  - `https://slides.com/{user}/{deck}`
- [SlideShare](https://www.slideshare.net/slideshow/business-quotes-for-2011/6435157) (ratio)
  - `https://www.slideshare.net/slideshow/{slug}/{id}`
  - `https://www.slideshare.net/slideshow/embed_code/{id}`
  - `https://www.slideshare.net/slideshow/embed_code/key/{key}`
- [SoundCloud](https://soundcloud.com/forss/flickermood) (fixed)
  - `https://soundcloud.com/{user}/{track}`
- [Spotify](https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT) (fixed)
  - `https://open.spotify.com/track/{id}`
  - `https://open.spotify.com/album/{id}`
  - `https://open.spotify.com/artist/{id}`
  - `https://open.spotify.com/playlist/{id}`
  - `https://open.spotify.com/show/{id}`
  - `https://open.spotify.com/episode/{id}`
  - `https://open.spotify.com/intl-{lang}/{type}/{id}`
  - `https://open.spotify.com/embed/{type}/{id}`
- [StackBlitz](https://stackblitz.com/edit/angular) (fixed)
  - `https://stackblitz.com/edit/{id}`
- [stand.fm](https://stand.fm/episodes/640802374fb050173b3c6e97) (fixed)
  - `https://stand.fm/episodes/{id}`
- [TED](https://www.ted.com/talks/sir_ken_robinson_do_schools_kill_creativity) (ratio)
  - `https://www.ted.com/talks/{slug}`
- [TikTok](https://www.tiktok.com/@scout2015/video/6718335390845095173) (ratio)
  - `https://www.tiktok.com/@{user}/video/{id}`
- [Vimeo](https://vimeo.com/76979871) (ratio)
  - `https://vimeo.com/{id}`
  - `https://www.vimeo.com/{id}`
  - `https://vimeo.com/{id}/{hash}`
  - `https://player.vimeo.com/video/{id}`
  - `https://player.vimeo.com/video/{id}?h={hash}`
- [Voicy](https://voicy.jp/channel/767/119222) (fixed)
  - `https://voicy.jp/channel/{channel}/{id}`
- [X](https://x.com/jack/status/20) (content)
  - `https://x.com/{user}/status/{id}`
  - `https://twitter.com/{user}/status/{id}`
  - `https://mobile.twitter.com/{user}/status/{id}`
- [YouTube](https://www.youtube.com/watch?v=jNQXAC9IVRw) (ratio)
  - `https://www.youtube.com/watch?v={videoId}`
  - `https://youtu.be/{videoId}`
  - `https://www.youtube.com/shorts/{videoId}`
  - `https://www.youtube.com/live/{videoId}`
  - `https://www.youtube.com/embed/{videoId}`
  - `https://www.youtube-nocookie.com/embed/{videoId}`
  - `https://www.youtube.com/playlist?list={playlistId}`
  - `https://www.youtube.com/embed?listType=playlist&list={playlistId}`
  - `https://www.youtube.com/embed/videoseries?list={playlistId}`
  - `https://www.youtube-nocookie.com/embed?listType=playlist&list={playlistId}`
  - `https://www.youtube-nocookie.com/embed/videoseries?list={playlistId}`
- [くらげバンチ](https://kuragebunch.com/episode/14079602755256254898) (fixed)
  - `https://kuragebunch.com/episode/{id}`
- [コミックDAYS](https://comic-days.com/episode/2550912965979479118) (fixed)
  - `https://comic-days.com/episode/{id}`
- [コミックガルド](https://comic-gardo.com/episode/2550689798308778060) (fixed)
  - `https://comic-gardo.com/episode/{id}`
- [コミックトレイル](https://comic-trail.com/episode/12207421984500243856) (fixed)
  - `https://comic-trail.com/episode/{id}`
- [コミックボーダー](https://comicborder.com/episode/12207421984512655631) (fixed)
  - `https://comicborder.com/episode/{id}`
- [サンデーうぇぶり](https://www.sunday-webry.com/episode/2550689798702129315) (fixed)
  - `https://www.sunday-webry.com/episode/{id}`
- [ゼノンプラス](https://comic-zenon.com/episode/2550912965638305777) (fixed)
  - `https://comic-zenon.com/episode/{id}`
- [となりのヤングジャンプ](https://tonarinoyj.jp/episode/13932016480028985383) (fixed)
  - `https://tonarinoyj.jp/episode/{id}`
- [ニコニコ動画](https://www.nicovideo.jp/watch/sm9) (ratio)
  - `https://www.nicovideo.jp/watch/{id}`
  - `https://nico.ms/{id}`
- [少年ジャンプ＋](https://shonenjumpplus.com/episode/9324146138974021341) (fixed)
  - `https://shonenjumpplus.com/episode/{id}`
- [Bandcamp](https://bandcamp.com/EmbeddedPlayer/album=314386330/size=large/bgcol=ffffff/linkcol=0687f5/transparent=true/) (fixed, embed URL only)
  - `https://bandcamp.com/EmbeddedPlayer/album={id}/`
- [Speaker Deck](https://speakerdeck.com/player/923574ea8b1b487a8625ae8012497051) (ratio, embed URL only)
  - `https://speakerdeck.com/player/{id}`

<!-- /providers -->

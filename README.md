# anyframe

Many services. One iframe.

A self-hostable static site for embedding public content and reporting its display size to the parent page.

**Unreleased.** Bring your own HTTPS host. There is no official deployment yet. MIT is proposed, pending confirmation.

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

<!-- providers -->

- [YouTube](https://www.youtube.com/watch?v=jNQXAC9IVRw) — https://www.youtube.com/watch?v={videoId} (ratio)
- [GitHub Gist](https://gist.github.com/octocat/6cad326836d38bd3a7ae) — https://gist.github.com/{user}/{id} (content)
- [X](https://x.com/jack/status/20) — https://x.com/{user}/status/{id} (content)
- [GitHub](https://github.com/github/gitignore/blob/main/Node.gitignore) — https://github.com/{owner}/{repo}/blob/{ref}/{path} (content)
- [Image](https://interactive-examples.mdn.mozilla.net/media/cc0-images/grapefruit-slice-332-332.jpg) — https://interactive-examples.mdn.mozilla.net/media/cc0-images/{file}.jpg (content)
- [Video](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4) — https://interactive-examples.mdn.mozilla.net/media/cc0-videos/{file}.mp4 (content)
- [Vimeo](https://vimeo.com/76979871) — https://vimeo.com/{id} (ratio)
- [Spotify](https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT) — https://open.spotify.com/track/{id} (fixed)
- [SoundCloud](https://api.soundcloud.com/tracks/293) — https://api.soundcloud.com/tracks/{id} (fixed)
- [CodePen](https://codepen.io/chriscoyier/pen/gfdDu) — https://codepen.io/{user}/pen/{id} (fixed)
- [JSFiddle](https://jsfiddle.net/hw9rcLL8/) — https://jsfiddle.net/{id}/ (fixed)
- [CodeSandbox](https://codesandbox.io/s/new) — https://codesandbox.io/s/{id} (fixed)
- [StackBlitz](https://stackblitz.com/edit/angular) — https://stackblitz.com/edit/{id} (fixed)
- [OpenStreetMap](https://www.openstreetmap.org/export/embed.html?bbox=139.74,35.65,139.76,35.67) — https://www.openstreetmap.org/export/embed.html?bbox={west,south,east,north} (fixed)
- [Google Maps](https://www.google.com/maps/embed?pb=!1m3!2m2!1d139.75!2d35.66) — https://www.google.com/maps/embed?pb={pb} (fixed)
- [Speaker Deck](https://speakerdeck.com/player/923574ea8b1b487a8625ae8012497051) — https://speakerdeck.com/player/{id} (ratio)
- [Docswell](https://www.docswell.com/slide/5PR21G/embed) — https://www.docswell.com/slide/{id}/embed (ratio)
- [SlideShare](https://www.slideshare.net/slideshow/embed_code/key/6PCWPGFw9SwsAY) — https://www.slideshare.net/slideshow/embed_code/key/{key} (ratio)
- [Google Slides](https://docs.google.com/presentation/d/e/2PACX-1vTsSj-oftLksGEKTkzCoBSIpzooO61ZMGAUzoGBv7u20OzMQK8ctX3gCpWTMm4UowrrWumFrdQsY0Cd/embed) — https://docs.google.com/presentation/d/e/{id}/embed (ratio)
- [Figma](https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4) — https://www.figma.com/design/{key} (fixed)
- [Instagram](https://www.instagram.com/p/CUbHfhpswxt/) — https://www.instagram.com/p/{code}/ (fixed)
- [Bluesky](https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3n4xmoj7k2c26) — https://bsky.app/profile/{did}/post/{rkey} (fixed)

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

CodePen accepts default-tab (html, css, js, result or a code tab paired with result). Figma design links may include a file name and a numeric node-id such as 123-45. Try demo/?provider=codepen or demo/?provider=figma. Both default to a fixed height (400 and 520 px respectively). Provider policies may block requests in some browsers.

- `url` is required (HTTPS, up to 8192 characters, no credentials or custom ports). First value wins. Invalid optional values are ignored.
- `id` defaults to null. Use 1–64 ASCII letters, digits, underscores or hyphens. It identifies a frame and grants no privileges.
- `theme` accepts light, dark or auto (default). `lang` accepts a language tag and defaults to the browser language. X receives both settings.
- `height` overrides fixed embeds (integer 1–4000 px). `ratio` overrides width divided by height (0.25–4, default 16:9). Content embeds use the measured wrapper.
- YouTube accepts integer seconds in start or t. Gist accepts file. GitHub supports single-segment refs and line anchors such as #L10-L30. GitHub responses are capped at 1 MiB and file views at 200 lines. Direct media is restricted to the listed MDN directories.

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

Fork the repository and publish the contents of `dist/` including dotfiles to a Pages branch or any HTTPS static host with directory indexes. Preserve relative paths. Use `/demo/` to compare receivers and validate from a different origin. Set VITE_EMBED_URL to a trusted absolute HTTPS v1 directory with a trailing slash at build time to separate preview and embed origins. Keep v1 assets when introducing breaking changes under v2.

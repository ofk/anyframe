# anyframe

Many services. One iframe.

A self-hostable static site for embedding public content and reporting its display size to the parent page.

**Design stage.** There is no runnable build, hosted URL or verified provider yet. The first targets are X, GitHub Gist and YouTube. MIT is intended, pending confirmation.

- [Japanese guide](docs/README.md) · [Hosting requirements](docs/deployment.md)
- [Development guide](dev/README.md) · [v1 specification in Japanese](dev/design/anyframe-spec.md)

## Planned integration

Host the embed on a separate HTTPS origin. Replace the example base URL with your deployment directory, including its trailing slash.

```js
const embed = new URL("./v1/", "https://embed.example.com/anyframe/");
embed.hash = new URLSearchParams({
  url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  id: "video-1",
}).toString();
```

For automatic resizing, follow the [receiver example](dev/design/anyframe-spec.md#9-利用側の契約). Derive the expected origin and ID from the planned embed URL. Register the listener before assigning the URL and inserting the frame. Verify both origin and source, then validate the message and bound the height. The optional SDK will handle these checks. A resize describes the embed box. Playback and access to third-party content depend on the provider. Keep secrets out of URLs. Third parties may use storage or make network requests.

See the draft for [parameters](dev/design/anyframe-spec.md#5-呼び出し仕様), [provider formats](dev/design/anyframe-spec.md#6-provider), [events and errors](dev/design/anyframe-spec.md#8-通知-api子から親) and [versioning](dev/design/anyframe-spec.md#33-バージョニング).

## Planned development environment

Node.js 24.24.0 and npm 11.21.3 for development and builds only. The target stack is strict TypeScript, Vite, Vitest and Playwright. See the [setup plan](dev/development.md) and [provider checklist](dev/design/architecture.md). Package files and tasks are pending.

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
- [JSFiddle](https://jsfiddle.net/hw9rcLL8/) — https://jsfiddle.net/{id}/ (fixed)
- [CodeSandbox](https://codesandbox.io/s/new) — https://codesandbox.io/s/{id} (fixed)
- [StackBlitz](https://stackblitz.com/edit/angular) — https://stackblitz.com/edit/{id} (fixed)
- [OpenStreetMap](https://www.openstreetmap.org/export/embed.html?bbox=139.74,35.65,139.76,35.67) — https://www.openstreetmap.org/export/embed.html?bbox={west,south,east,north} (fixed)
- [Google Maps](https://www.google.com/maps/embed?pb=!1m3!2m2!1d139.75!2d35.66) — https://www.google.com/maps/embed?pb={pb} (fixed)
- [Speaker Deck](https://speakerdeck.com/player/923574ea8b1b487a8625ae8012497051) — https://speakerdeck.com/player/{id} (ratio)
- [Docswell](https://www.docswell.com/slide/5PR21G/embed) — https://www.docswell.com/slide/{id}/embed (ratio)
- [SlideShare](https://www.slideshare.net/slideshow/embed_code/key/6PCWPGFw9SwsAY) — https://www.slideshare.net/slideshow/embed_code/key/{key} (ratio)
- [Google Slides](https://docs.google.com/presentation/d/e/2PACX-1vTsSj-oftLksGEKTkzCoBSIpzooO61ZMGAUzoGBv7u20OzMQK8ctX3gCpWTMm4UowrrWumFrdQsY0Cd/embed) — https://docs.google.com/presentation/d/e/{id}/embed (ratio)
- [Instagram](https://www.instagram.com/p/CUbHfhpswxt/) — https://www.instagram.com/p/{code}/ (fixed)
- [Bluesky](https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3n4xmoj7k2c26) — https://bsky.app/profile/{did}/post/{rkey} (fixed)

<!-- /providers -->

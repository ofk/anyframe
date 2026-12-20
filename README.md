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

<!-- /providers -->

# anyframe

[English](README.md) · 日本語

動画や投稿などの公開 URL から、サイトに貼れる埋め込みコードを作成します。埋め込みの幅と高さを親ページに通知できる静的サイトです。[GitHub Pages の公開版](https://ofk.github.io/anyframe/)はインストール不要で、そのまま利用できます。ドメインや更新時期を自分で管理したい場合は[セルフホスト](#セルフホスト)もできます。

[埋め込みコードを作成](https://ofk.github.io/anyframe/) · [対応サービス](https://ofk.github.io/anyframe/services/) · [高さの自動調整](https://ofk.github.io/anyframe/resize/)

[リリース一覧](https://github.com/ofk/anyframe/releases) · [MIT ライセンス](LICENSE)で公開しています。

[使い方](#使い方) · [埋め込み](#埋め込み) · [v1 の仕様](#v1-の仕様) · [セルフホスト](#セルフホスト) · [対応 URL の例](#対応-url-の例)

## 使い方

1. [コード生成画面](https://ofk.github.io/anyframe/)に公開 HTTPS URL を入力し、「Preview」を押します。サンプルを選ぶと入力からプレビューまで自動で進みます。
2. 幅と高さを確認します。選んだ URL で使える設定だけが表示されます。認証情報や限定共有用の秘密を含む URL は入力しないでください。
3. iframe の `src` だけが必要なら「Embed URL」、高さを360pxに固定するなら「HTML (fixed height)」、内容に合わせるなら「HTML (auto-resize)」を選び、「Copy」でコピーして自分のサイトに貼り付けます。

高さは anyframe 内の表示領域を表します。外部動画の再生可否や内側のページ全体の高さは保証できません。第三者の通信や Cookie 利用が発生する場合があります。非公開コンテンツの制限は回避できません。

### 幅と配置

「Max width (px)」で最大幅を指定します。空欄ではサービスの既定値を使います。「Alignment」は枠が親より狭いときの配置で、左・中央（既定）・右から選べます。手動では anyframe のフラグメント末尾に `&maxWidth=400&align=left` を追加します。最大幅は1〜4000の整数（CSS px）、配置は `left`、`center`、`right` です。

両方の HTML 形式で iframe 自体の幅と配置を設定します。埋め込み URL だけを使う場合は iframe の内側に適用します。400px を指定しても親が320pxなら320pxに収まります。幅を広げ直せるよう、resize 通知で変更するのは高さだけにしてください。

上限は TikTok 360px、Radiotalk 460px、X 550px、Bluesky 600px、GeoGebra 640px、Bandcamp と note 700px です。指定値がこれより小さければ指定値を使います。X は300px未満で枠内を横スクロールできます。ほかのサービスは親幅を使いますが、提供元の内部余白は残ることがあります。

### プライバシー保護

YouTube、Vimeo、X では「Enhanced privacy」が既定でオンです。表示できない場合や視聴の計測が必要な場合は、チェックを外すと提供元の標準設定に切り替わり、プレビューと生成コードが更新されます。別の URL ではオンに戻ります。表示に失敗しても自動で解除しません。

- YouTube の動画と再生リストは[プライバシー強化モード](https://support.google.com/youtube/answer/171780?hl=ja)で表示します。
- Vimeo では既存の anyframe URL も含め、[`dnt=1`](https://help.vimeo.com/hc/en-us/articles/12426260232977-About-Player-Parameters) でセッションデータの収集やアクセス解析を制限します。[必須の Cookie や保存済みの Cookie](https://help.vimeo.com/hc/en-us/articles/26080940921361-Vimeo-Player-Cookies) は引き続き使われる場合があります。
- X は[公式ウィジェット](https://platform.twitter.com/widgets.js)に `dnt: true` を渡します。

保護を有効にしても外部通信は発生します。すべての Cookie を遮断する保証はなく、閲覧者から同意を得る機能もありません。

### 対応サービスを調べる

ヘッダーの[Services](https://ofk.github.io/anyframe/services/)から、サービス名・ドメイン・URL 形式で検索できます。通常の URL と埋め込み専用 URL は別々に掲載しています。複数のサンプルで内容の長さや形式による違いを比較できます。「Try an example」や「Try a playlist」を押すと、同じタブでコード生成画面に戻り、URL の入力、プレビュー、コード生成まで自動で進みます。各サービスの「Test resizing」から SDK を使う場合と使わない場合を比較できます。

埋め込み専用 URL が必要なサービスには、サンプルの元ページも掲載しています。「Original page (for reference only)」は別タブで開きます。プログラムで利用する場合は[Service list (JSON)](https://ofk.github.io/anyframe/v1/providers.json) を参照してください。

自動プレビューは `?sample=spotify-playlist` などの登録済みサンプル ID に限ります。

### 高さの自動調整

コードを生成するときはトップページを使います。埋め込み先での高さ調整を検証するときは、ヘッダーの[Auto-resize](https://ofk.github.io/anyframe/resize/)を開いてください。

1. サービスを選びます。最初は YouTube が表示されます。選択した状態は URL に反映されるので、同じサンプルへのリンクを共有できます。
2. スライダーで両方の枠の幅を変えます。SDK による自動調整と、親ページが通知を検証して高さを設定する手動受信を比較できます。YouTube で幅を320pxにすると高さは180pxです。固定高の CodePen では高さは400pxのままです。
3. 各枠の「Last 10 messages」で直近10件を確認します。「Invalid URL example」を開くと、非対応の入力に対する通知と代替表示を確認できます。

## 埋め込み

以下の例は GitHub Pages の公開版を使います。[固定高の HTML](#高さを固定する) はそのままページに貼り付けられます。[高さを自動調整する](#高さを自動調整する)場合は、iframe と同じ配信先から SDK を読み込みます。

JavaScript で iframe の URL を組み立てる場合は、配信先のディレクトリをベース URL にします。元の URL は `URLSearchParams` で一度だけエンコードします。

```js
const embed = new URL("./v1/", "https://ofk.github.io/anyframe/");
embed.hash = new URLSearchParams({
  url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  id: "video-1",
}).toString();
```

### 高さを固定する

```html
<iframe title="Embedded content" src="https://ofk.github.io/anyframe/v1/#url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DjNQXAC9IVRw"
  sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
  allow="fullscreen; encrypted-media; picture-in-picture" referrerpolicy="no-referrer"
  loading="lazy" style="display:block;width:100%;height:360px;border:0"></iframe>
```

### 高さを自動調整する

上の `embed` を使い、次のコードをモジュール内で実行します。SDK は送信元と通知内容を検証します。読み込み前の通知を取りこぼさないよう、`src` の設定と iframe の挿入より先に受信を登録します。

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

対象を変更するときは `detach()` を呼んでから iframe を作り直します。自分で通知を処理する場合は、上の SDK の読み込みと `attachResize` の2行を次のコードに置き換えます。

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

### 複数の埋め込みを id で区別する

生成した URL、iframe HTML、自動高さ調整付き HTML には `id` を含めません。イベントログに表示される `id=preview` はプレビュー専用です。省略した場合、通知の `id` は `null` です。

複数の枠を区別するには、生成した URL の末尾（`#` 以降）に `&id=video-1`、`&id=video-2` のように枠ごとに異なる値を付けます。HTML の src 属性では `&amp;id=video-1` と書きます。使える文字は半角英数字、ハイフン、アンダースコアで、長さは1〜64文字です。

```js
const src = new URL("https://ofk.github.io/anyframe/v1/#url=https%3A%2F%2Fyoutu.be%2FjNQXAC9IVRw");
const params = new URLSearchParams(src.hash.slice(1));
params.set("id", "video-1");
src.hash = params.toString();
```

SDK には設定後の `src.href` を渡し、同じ値を iframe に指定します。手動受信では `event.origin` と `event.source` を検証したうえで `event.data.id` を照合してください。

## v1 の仕様

- `url` は必須です。HTTPS で8192文字以内、認証情報や標準以外のポートを含まない URL を指定します。同じキーが複数ある場合は最初の値を使い、不正なオプションは無視します。
- `id` は枠の識別用です。アクセス権限は付与しません。手動受信では省略時に `null` と照合してください。
- `privacy` は `enhanced`（既定、生成時は省略）または `standard` です。手動で解除する場合は、元の URL をエンコードした後、anyframe のフラグメント末尾に `&privacy=standard` を追加します。不正値は `enhanced` として扱い、`parameters` に `privacy` がないサービスは[この設定](#プライバシー保護)を無視します。
- `theme` は `light`、`dark`、`auto`（既定）です。`lang` は言語タグで、省略時はブラウザの言語を使います。X は両方を、GitHub はテーマを、Google マップの新規変換は言語と地域を参照します。
- `height` は固定高の上書き用で1〜4000pxの整数です。`ratio` は幅を高さで割った値で0.25〜4を指定します。既定は16:9、TikTok は9:16、Docswell は4:3です。内容に合わせる場合は外枠を計測します。固定高の枠には余白やスクロールが残る場合があります。

通知には `source`（`embed`）、`version`（1）、`id`、`type` が含まれます。[JSON スキーマ](https://ofk.github.io/anyframe/v1/schema.json)と [TypeScript の型定義](https://ofk.github.io/anyframe/v1/types.d.ts) で型を確認できます。

| イベント    | タイミングと内容                                                                                                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| ready       | 初期化前に1回。サービス名の識別子とサイズ方式、必要に応じて比率または推奨高を通知します。                                    |
| rendered    | サービスの初期化が完了しました。                                                                                             |
| resize      | 初回とサイズ変更時に CSS ピクセル単位で幅と高さを正の整数で通知します。代替表示も含み、rendered より先に届く場合があります。 |
| unsupported | URL が未指定、安全でない、または非対応です。                                                                                 |
| error       | 初期化の失敗です。コードは `load_failed`、`not_found`、`timeout`（10秒）、`rate_limited`、`config_required` です。           |

非対応、エラー、高さ超過の場合は安全な元ページへのリンクなどを用意します。同一オリジンのプレビューでは完全な隔離はできません。

## セルフホスト

Node.js 24.24.0、npm 11.21.3 と POSIX シェルを使います。ホスト側に Node.js は不要です。

1. リポジトリを Fork または複製し、対象の版を checkout します。指定版の Node.js と npm で `npm ci`、`npm run build` を実行します。`DEV_SLOT=0 npm run preview`（ポート28401）で生成結果を確認します。
2. GitHub Pages では Settings → Pages で[公開元](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)を GitHub Actions に設定します。Fork 先では Actions を有効にしてください。main に push するか Actions で「GitHub Pages」を選び、main から実行すると、検査後に `dist/` の内容が配信されます。ほかの静的ホストでは同じ内容を配信し、各ディレクトリの index.html を返してください。
3. 自分の配信先でコード生成画面を開くと、その配信先を使ったコードを生成できます。上の例を使う場合は、`https://ofk.github.io/anyframe/` を自分の配信先の URL に末尾のスラッシュを含めて置き換えます。その後の `v1/` は残します。埋め込み先は利用ページや認証アプリと別 origin にします。同じホストのパス違いでは分離できません。
4. 公開パスをサブパス下でも確認します。外部からの埋め込みをヘッダーで遮断していないか確認します。SDK のモジュール読み込みに必要な CORS を設定できない場合は利用側で SDK を配信するか手動で受信します。
5. 別 origin の親から実際に埋め込み、通知、失敗表示、外部通信を確認します。旧版の URL と参照アセットを更新時にも維持します。

Cloudflare Pages、Netlify、Vercel ではビルドコマンドを `npm run build`、公開ディレクトリを `dist` に指定します。S3 等でディレクトリインデックスを解決できない構成では配信側で末尾 / に index.html を補います。モジュールは JavaScript の MIME タイプで配信します。公開ホストでの動作は配置後に検証してください。

プレビューと埋め込みの配信元を分ける場合は、ビルド時に `VITE_EMBED_URL` を信頼できる HTTPS の絶対 URL（末尾は `/v1/`）に設定します。v2 を導入しても v1 の URL とアセットを維持します。

## 開発環境

TypeScript の strict モードと Vite、Vitest、Playwright を使います。開発時は `DEV_SLOT` を設定し、`npm run dev`、`npm run typecheck`、`npm test` を実行します。mise のセットアップ後は `mise run check` と `mise run test:e2e` で検証できます。

## 対応 URL の例

### URL の選び方

- ニコニコ動画は視聴ページか nico.ms の動画リンク、note は記事、ドクセルは資料ページの URL を使えます。ドクセルは従来の埋め込み URL にも対応します。
- Google スライドはウェブに公開した `/pub` または一般公開した資料の `/edit` などの共有 URL、SlideShare は末尾が数値 ID の `/slideshow/資料名/ID` を使えます。共有設定は変わりません。
- OpenStreetMap は `#map=15/35.66000/139.75000` のようにズームと緯度・経度のある地図 URL を貼ります。初回表示時に iframe の実際の幅と高さから表示範囲を求めます。その後は枠の幅を変えても、地図上で移動・拡大した状態を保ちます。範囲を指定するには従来の `bbox` 付き埋め込み URL を使えます。
- Google マップは `/maps/@35.65858,139.74543,15z` で中心と倍率を指定します。ピンを立てるには `/maps/search/?api=1&query=35.65858,139.74543` を使います。座標検索の既定倍率は15です。航空写真は `map_action=map` の `basemap=satellite` で指定できます。施設は CID、FTID または識別情報を含む場所の URL で表示します。言語に `ja-JP` などを指定すると新しく生成する地図に反映します。元からある pb の設定は維持します。施設カードの内容や倍率は Google 側で変わることがあります。
- Google マップの変換には非公式の共有形式を使います。短縮 URL、地名だけの検索、経路には対応しません。変換できない場合は「共有」→「地図を埋め込む」から iframe の src にある `/maps/embed?pb=…` の URL を貼ってください。
- Google ドキュメントはウェブ公開した `/pub`、スプレッドシートは `/pubhtml` で終わる URL を使います。編集用リンクは対象外です。
- 漫画は各話のページを指定します。閲覧範囲は配信元の設定に従います。
- Apple Music はアルバムと曲（`?i=曲ID`）に対応します。Voicy、Radiotalk、LISTEN は放送やエピソードごとの URL を使います。
- Speaker Deck と Bandcamp のアルバムは埋め込み専用 URL が必要です。共有画面の埋め込みコードから iframe の src の値だけをコピーし、通常と同じ入力欄または `url` に指定します。HTML 全体は入力できません。
- Bluesky のハンドルは公式 API で解決します。Bluesky、Instagram、note は提供元からの通知で高さを調整します。Gist は公式スクリプトを隔離して実行します。[ファイルへのリンク](https://gist.github.com/yyx990803/762ec427882a61be3e4affe02f8af555#file-counter-vue)を貼ると、そのファイルだけを表示します。空でない `?file=counter.vue` が優先です。アンカー指定では全ファイルを読み込み、ファイル ID が一致しない場合は全件を表示します。画像・動画ファイルの直リンクは対象外です。

ニコニコ動画のローカル確認には localhost を使ってください。127.0.0.1 ではプレーヤーが表示されても再生時に 403 が返る場合があります。

### GitHub のファイル

ブランチ・タグ・コミットを指定した公開ファイルの `/blob/` URL を貼ります。全文、[単一行](https://github.com/octocat/Spoon-Knife/blob/main/README.md#L3)、[行範囲](https://github.com/octocat/Spoon-Knife/blob/main/README.md#L1-L3)に対応します。内容を固定するにはコミットへのパーマリンクを使います。行指定でも閲覧者のブラウザが raw.githubusercontent.com から資格情報なしでファイルを取得します。対象は 1 MiB までの UTF-8 テキストです。画像、バイナリ、範囲外の場合は GitHub へのリンクを表示します。長文や未知の言語は単色で表示します。

### 元 URL の表示指定

クエリとフラグメントを含む URL 全体を貼り付けます。手動で組み立てる場合は `URLSearchParams({ url })` に1つの値として渡します。生成リンクには元 URL が入るので、秘密を含めないでください。プレイヤーには許可した指定だけを渡します。[サービス一覧](https://ofk.github.io/anyframe/v1/providers.json)の各項目の `parameters` を参照してください。

- YouTube 動画は `t=1m30s`、`#t=90s`、`start=90`（優先）で開始位置を、`end` で動画の先頭からの終了秒を指定できます。`index` は `list` と併用します。Vimeo は `#t=30s&end=60s`、Loom・LISTEN・Spotify のエピソードは `t`、ニコニコ動画は `from` で指定します。
- Google スライドの `?start=true&loop=true&delayms=3000` は自動進行、繰り返し、間隔（ミリ秒）を指定します。開始ページは `#slide=id.p2` などのスライド ID を使います。Docswell は `#p2`、Slides.com は `#/2`、Speaker Deck は `?slide=2`、SlideShare は `?startSlide=2` です。
- 公開した Google スプレッドシートでは `/pubhtml?gid=0&single=true&range=A1:B20` の ID を実際の公開シートに合わせます。`#gid=42` も使えます。クエリを優先します。指定先が非公開の場合などはログイン画面になることがあります。
- ファイルを選ぶには StackBlitz の `file`、CodeSandbox の `module` を使います。Figma は `node-id`、Miro は `moveToWidget` または `moveToViewport`、OpenStreetMap は `marker` または `mlat` と `mlon`、Our World in Data は `tab`、`time`、`country` を使えます。

実際の表示や再生には提供元の制限があります。

### 動画と音声のサンプル

トップの「All examples」から YouTube の再生リスト、Instagram リール、Spotify のアルバム・アーティスト・プレイリスト・番組・エピソード、Apple Podcasts のエピソードを試せます。

- Spotify は曲、アルバム、アーティスト、プレイリスト、番組、エピソードの全6種類で通常の URL、`/intl-ja/` などの言語付き URL、`/embed/` 付き URL に対応します。
- Vimeo の限定公開動画では、動画 ID の後ろの16進数10桁またはプレイヤー URL の `?h=` を残してください。生成コードを読める人にはこの値が見えるため、共有してよいリンクだけを使ってください。Vimeo 側の埋め込み制限は引き続き適用されます。
- YouTube は `www.youtube.com` と `www.youtube-nocookie.com` の動画・再生リストの埋め込み URL に対応します。動画の URL に含まれる `list` と開始位置を併用できます。
- TikTok はブラウザで動画を開き、`https://www.tiktok.com/@ユーザー名/video/動画ID` を貼ります。既定は縦横比9:16、最大幅360pxです。提供元がアプリへの案内を表示する場合があります。
- 幅に上限のあるカードは中央に表示します。note は初期高を200pxとし、通知された高さに合わせます。幅の変更が落ち着いたら、カードを表示したまま非表示の枠で同じ記事を読み込んで再計測します。Docswell は既定で 4:3 です。資料に応じて比率を変更できます。
- stand.fm は高さを指定しない場合、枠幅480px未満で219px、それ以外で182pxになります。stand.fm は放送ページ、Apple Podcasts は番組またはエピソードの共有リンクを使います。エピソードを指定する `?i=…` は残してください。

### Google フォーム

公開したフォームの回答用 URL（末尾が `/viewform`）を使います。短縮 URL はブラウザで開いてからコピーしてください。編集用の URL は使えません。事前入力値は引き継ぎません。

生成コードはフォームの場合だけ外側の iframe の sandbox に `allow-forms` を追加します。手動で埋め込むときも回答の送信には同じ権限が必要です。プレビューでも実際に送信されるため、表示確認だけなら送信しないでください。高さの初期値は1200px、枠幅480px以下では1560pxです。フォームに合わせて高さを指定できます。

### CodePen と Figma

- [CodePen の公式例](https://codepen.io/chriscoyier/pen/gfdDu) は高さ400pxが既定です。元 URL の `default-tab` で html、css、js、result を選べます。コードのタブには `,result` も付けられます。
- [Figma の公式例](https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4) は高さ520pxが既定です。公開デザインの URL はファイル名付きでも使えます。`node-id=123-45` の形式で表示対象を指定できます。共有トークンは埋め込み先に転送しません。

配信先の `resize/?provider=codepen` と `resize/?provider=figma` で SDK と手動受信を比較できます。ブラウザや接続環境によっては提供元が表示を拒否します。高さ通知だけでは表示成功を判定できません。

### サービス別の URL 形式

サービス名を選ぶと実例が開きます。`{id}` などはコンテンツごとの値に置き換えてください。`fixed` は固定高、`ratio` は縦横比、`content` は内容に合わせる方式です。`embed URL only` は埋め込み専用 URL が必要なサービスです。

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

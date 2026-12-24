# anyframe 仕様書

- ステータス: v1 実装案
- 更新日: 2026-12-20
- プロジェクト名: anyframe
- ライセンス: [MIT](../../LICENSE)
- タグライン: Many services. One iframe.

## 1. 概要

anyframe は、外部サービスのコンテンツを共通の iframe インターフェースで表示する、セルフホスト可能な静的 Web サービスである。

利用側は対象の URL を anyframe の埋め込み URL に渡すだけで、対応するサービスの埋め込みを表示できる。埋め込みページは自身の表示領域の高さを postMessage で通知する。利用側は外部サービスごとのスクリプトを直接組み込む必要がない。

### 1.1 目的

- X、YouTube、GitHub、GitHub Gist、CodePen、地図、スライドなどの埋め込み方法を統一する。
- 外部サービスのスクリプトを利用側のページから分離する。
- コンテンツに応じた高さを共通 API で通知する。
- URL 入力、表示設定、実際のプレビュー、コード生成を提供する。
- 誰でも Fork、変更、セルフホストできるようにする。
- 人間と AI が同じ公開仕様を参照して利用、実装、拡張できるようにする。

### 1.2 対象外

- サーバー側処理、汎用プロキシ、任意の oEmbed・OGP 取得、リンクカード生成。
- 認証、ユーザー管理、解析、広告、利用者の行動追跡。
- 埋め込み禁止、非公開、認証必須コンテンツの制限回避。
- 任意のクロスオリジン iframe 内部の DOM や実際の文書の高さの取得。
- スクリーンショット生成、任意サイトの静的画像化。
- anyframe 自身による Cookie、localStorage、sessionStorage、IndexedDB の利用。

外部サービスが独自に通信やストレージ利用を行う可能性はある。

## 2. 技術構成

| 項目           | 方針                                                                          |
| -------------- | ----------------------------------------------------------------------------- |
| 言語           | TypeScript、strict モード                                                     |
| UI             | HTML、CSS、Vanilla TypeScript                                                 |
| 開発・ビルド   | Vite                                                                          |
| パッケージ管理 | npm、lockfile を管理                                                          |
| テスト         | Vitest、実ブラウザでの結合テスト                                              |
| 実行環境       | モダンブラウザ                                                                |
| 実行時の依存   | 原則として npm ライブラリなし。公式埋め込みのスクリプトは必要に応じて読み込む |
| 配信           | 静的 HTML、CSS、JavaScript、JSON                                              |
| ライセンス     | MIT                                                                           |

React、Vue 等の UI フレームワークは使用しない。Node.js は開発、検証、ビルドにだけ必要となる。

### 2.1 コマンド

| コマンド            | 用途                     |
| ------------------- | ------------------------ |
| `npm ci`            | 開発依存のインストール   |
| `npm run dev`       | 開発サーバー             |
| `npm run typecheck` | TypeScript の型検査      |
| `npm test`          | 単体テスト               |
| `npm run build`     | 型検査と静的ファイル生成 |
| `npm run preview`   | ビルド成果物の確認       |

Vite のビルド時に型検査を別途実行する。対応する Node.js バージョンは採用する Vite のバージョンに合わせてREADMEとpackage.jsonに明記する。

## 3. 配置と公開

### 3.1 ホスティング

GitHub Pages を初期の公開先として想定する。Cloudflare Pages、Netlify、Vercel、S3、自前の Web サーバーなどにも配置できる。

- Vite の `base` は `"./"` とし、複数の HTML エントリを明示する。
- 自サービスの URL、アセット、ナビゲーションは配置場所から相対的に解決する。
- 特定の GitHub アカウントや `github.io` ドメインをコード内に固定しない。
- HTTPS で配信する。開発時の localhost は許容する。
- ビルド成果物の内容を静的ホストへ置くだけで動作する。
- 利用側と埋め込みページは別 origin に配置することを本番利用の前提とする。同じ github.io ホスト内でパスを分けても origin は分離されない。

### 3.2 GitHub Pages

[GitHub Pages への配信](../adr/0011-pages.md)に従い、main から GitHub Actions で `dist/` をビルドして公開する。

Fork したリポジトリでも同じ手順で公開できること。公開 URL は例示コードや README の設定値として差し替え可能にする。

### 3.3 バージョニング

埋め込み API のメジャーバージョンを URL のパスに含める。

- `/v1/` は互換性を維持する。
- 新しい対応サービス、後方互換のオプション追加は v1 で許容する。
- イベント名、必須項目の意味、URL の仕様を破壊する場合は `/v2/` を追加する。
- 新バージョンの公開後も旧バージョンの URL および必要なアセットを維持する。

## 4. ファイル構成

```text
anyframe/
├── index.html
├── v1/
│   └── index.html
├── services/
│   └── index.html
├── resize/
│   └── index.html
├── src/
│   ├── app/
│   │   ├── main.ts
│   │   └── style.css
│   ├── v1/
│   │   ├── main.ts
│   │   ├── style.css
│   │   ├── types.ts
│   │   ├── params.ts
│   │   ├── events.ts
│   │   ├── measure.ts
│   │   ├── resize.ts
│   │   └── providers/
│   │       ├── index.ts
│   │       ├── x.ts
│   │       ├── youtube.ts
│   │       ├── gist.ts
│   │       └── ...
│   ├── directory.ts
│   └── demo.ts
├── public/
│   └── .nojekyll
├── scripts/
│   └── generate-metadata.ts
├── tests/
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── README.md
├── README.ja.md
└── LICENSE
```

上記は実装時の初期構成を示す。ビルド成果物では次の公開パスを維持する。トップページ、対応サービス一覧、埋め込み本体、高さの自動調整を別エントリとして生成し、SDK と公開メタデータも所定の名前で出力する。

| 公開パス             | 役割                                         |
| -------------------- | -------------------------------------------- |
| `/`                  | 埋め込みコード生成ツール                     |
| `/services/`         | 対応サービスと URL 形式の検索・サンプル      |
| `/v1/`               | 埋め込みページ                               |
| `/v1/resize.js`      | 任意で利用できる親ページ用 SDK               |
| `/v1/providers.json` | 対応サービスと対応 URL、オプション、サンプル |
| `/v1/schema.json`    | 通知イベントの JSON Schema                   |
| `/v1/types.d.ts`     | 公開 TypeScript 型定義                       |
| `/resize/`           | 高さの自動調整を試すページ                   |
| `/llms.txt`          | AI 向けの利用ガイド                          |

以下のパス表記は配信ルートを基準とする。ホスト全体のルート直下にあることは要求しない。

## 5. 呼び出し仕様

### 5.1 URL

```text
https://embed.example.com/v1/#url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DjNQXAC9IVRw&theme=light&lang=ja&id=abc
```

対象 URL と設定は fragment に置く。ブラウザから配信サーバーへの HTTP リクエストには fragment が含まれない。外部サービスのスクリプトには参照され得るため、秘密情報を含めない。

```typescript
const embed = new URL("./v1/", deploymentBaseUrl);
embed.hash = new URLSearchParams({
  url: targetUrl,
  theme: "light",
  lang: "ja",
  id: "abc",
}).toString();
```

`deploymentBaseUrl` は anyframe の配置先を示す末尾スラッシュ付きの URL とする。二重 URL エンコードをしない。

### 5.2 共通パラメータ

| 名前     | 型・形式                                     | 既定値                 | 説明                                                                   |
| -------- | -------------------------------------------- | ---------------------- | ---------------------------------------------------------------------- |
| url      | HTTPS URL                                    | 必須                   | 対象 URL                                                               |
| privacy  | enhanced / standard                          | enhanced               | [公式の保護機能](../adr/0016-privacy.md)を優先。非対応では無視         |
| theme    | light / dark / auto                          | auto                   | auto は prefers-color-scheme に従う                                    |
| lang     | BCP 47 言語タグ                              | ブラウザの言語         | 非対応の言語は公式ウィジェットの既定値に任せる                         |
| id       | 英数字、ハイフン、アンダースコア、最大64文字 | null                   | 利用側が決める識別子                                                   |
| maxWidth | 正整数、1〜4000                              | サービス上限または親幅 | 親幅とサービス上限を超えない最大幅（CSS px）                           |
| align    | left、center、right                          | center                 | 余った幅の中での配置                                                   |
| height   | 正整数、1〜4000                              | Provider に依存        | 固定サイズの Provider の高さを指定する。比率・コンテンツ型では無視する |
| ratio    | 正の有限数、0.25〜4                          | Provider に依存        | 比率型 Provider の幅÷高さを上書きする。その他の型では無視する          |

- fragment は `URLSearchParams` で解析する。
- 必須の url がない、無効、非対応の場合は unsupported とする。
- 重複する共通パラメータは最初の値を採用する。
- 不正な任意パラメータと未知のパラメータは無視する。
- lang は `Intl.getCanonicalLocales` などで検証する。
- URL は最大 8192 文字を初期上限とする。
- 読み込み後の hashchange には追従しない。対象を変更する場合は iframe を作り直す。
- Provider 固有の設定は元 URL のクエリやフラグメントから、許可した項目だけを解析する。
- [サービス別の表示指定](../provider-parameters.md)を登録し、元 URL の表示対象・範囲・再生位置を公式の形式に変換する。外側の設定と混ぜず、未知の値を転送しない。

theme や lang がすべての Provider に適用されることは保証しない。

## 6. Provider

### 6.1 インターフェース

```typescript
type Sizing = "content" | "ratio" | "fixed";

interface EmbedOptions {
  privacy: "enhanced" | "standard";
  theme: "light" | "dark";
  lang?: string;
  id: string | null;
  maxWidth?: number;
  align: "left" | "center" | "right";
  height?: number;
  ratio?: number;
}

interface RenderResult {
  // 描画後のサイズ決定方式。内側の文書の成功を保証しない。
  sizing: Sizing;
}

interface Provider<T> {
  name: string;
  displayName: string;
  examples: readonly string[];
  match(url: URL): T | null;
  getSizing(
    input: T,
    options: EmbedOptions,
  ): {
    sizing: Sizing;
    ratio?: number;
    recommendedHeight?: number;
  };
  render(
    container: HTMLElement,
    input: T,
    options: EmbedOptions,
    signal: AbortSignal,
  ): Promise<RenderResult>;
}
```

異なる型の入力を持つ Provider は、登録時に型安全なアダプターを介して共通の選択・呼び出し処理に接続する。Provider は直接 postMessage を送らず、親側の高さも変更しない。

### 6.2 共通処理と Provider の責務

| 共通処理                     | Provider                                 |
| ---------------------------- | ---------------------------------------- |
| URL の共通検証               | ホスト、パス、ID、固有パラメータの検証   |
| Provider の選択              | 正規化された公式埋め込み URL の生成      |
| ライフサイクル、タイムアウト | DOM、公式 iframe、公式ウィジェットの描画 |
| 代替リンク                   | 公式 API の結果と検出可能なエラーの返却  |
| 高さ計測、イベント通知       | サイズ決定方式と推奨値                   |
| 共通表示設定                 | 対応するテーマ、言語、固有の設定         |

Provider のメタデータには、対応 URL パターン、サンプル、設定一覧、公式ドキュメント、制約、必要な通信先を含める。トップページのサンプルと公開 providers.json はこのメタデータから生成する。

### 6.3 対応範囲

v1 の目標と拡張候補を以下に示す。表のサービスは実装済みを意味しない。公開時には実ブラウザで検証できた URL 形式のみを対応済みとしてマニフェストと README に掲載する。

| 分類           | v1 優先対象                                                                                                                                                         | 拡張候補                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| SNS            | X、Bluesky、Instagram、TikTok                                                                                                                                       | Threads、Mastodon、Reddit |
| 動画・音楽     | YouTube、Vimeo、Spotify、SoundCloud、ニコニコ動画、stand.fm、Apple Podcasts、Apple Music、Bandcamp、Mixcloud、Voicy、LISTEN、Radiotalk、TED、Loom、Internet Archive | Twitch                    |
| 開発           | GitHub、GitHub Gist、CodePen、JSFiddle、CodeSandbox、StackBlitz、blueprintUE、Scratch                                                                               | Observable、Replit        |
| スライド       | Speaker Deck、Docswell、SlideShare、Google Slides、Canva、Slides.com                                                                                                | —                         |
| デザイン・文書 | Figma、note、Google フォーム、Miro、Google Docs、Google Sheets                                                                                                      | 公開 PDF                  |
| 教材・統計     | GeoGebra、Desmos、Our World in Data                                                                                                                                 | —                         |
| 漫画           | [公開一覧](../../README.md#verified-url-examples)にある国内10媒体の話ページ                                                                                         | —                         |
| 地図           | Google Maps、OpenStreetMap                                                                                                                                          | Google Static Maps        |

初回公開では X、Gist、YouTube の動的・比率型の基礎を確立し、地図、コード、スライド等への拡張を進める。一般 Web サイトの生 iframe は既定で有効化しない。将来、管理者が明示的に許可したホストを対象とするオプションを検討する。

### 6.4 主要 Provider の詳細

| Provider | 受け付ける URL の初期仕様                                                                                                      | 描画                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| X        | x.com、twitter.com、mobile.twitter.com の /{user}/status/{id}。ID は数字1〜20桁                                                | 公式 widgets.js の createTweet                                 |
| YouTube  | youtube.com、www.youtube.com、m.youtube.com の /watch?v=、/shorts/、/embed/、/live/。youtu.be/{id}。ID は英数字・_・- の11文字 | youtube-nocookie.com/embed/{id}（standard は www.youtube.com） |
| GitHub   | github.com/{owner}/{repo}/blob/{ref}/{path}。#L3、#L1-L3 に対応                                                                | 公開テキストを取得し行番号付きで描画                           |
| Gist     | gist.github.com/{user}/{id}。ユーザー名は英数字・- の1〜39文字、ID は16進20〜40文字。必要に応じて ?file=                       | 公式スクリプトを隔離して実行                                   |
| CodePen  | codepen.io/{user}/pen/{id}                                                                                                     | 公式 embed URL。default-tab を許可                             |
| Bluesky  | bsky.app/profile/{actor}/post/{rkey}                                                                                           | 公式埋め込み                                                   |
| Maps     | Google Maps の地図 URL または公式共有埋め込み URL、OpenStreetMap の地図 URL または公式埋め込み URL                             | 公式 iframe                                                    |

#### X

- https://platform.twitter.com/widgets.js を読み込む。
- twttr.widgets.createTweet(id, container, { theme, lang, dnt: privacy === "enhanced", align: "center" }) を使用する。
- 公式 API の結果から投稿が存在しないと判断できる場合は not_found。
- サイズ方式は content。ウィジェットのレイアウト変更を計測する。
- 元 URL の conversation=none 等は公式仕様を検証したうえで許可する。

#### GitHub

[ADR 0020](../adr/0020-github-files.md) に基づき公開 blob の UTF-8 テキストを取得する。行指定は1始まりで両端を含む。単一行はその行だけ、未指定は全文を表示する。行番号は元の番号を使い、非テキストは元ページへ案内する。

#### Gist

- [ファイルアンカー](../adr/0019-gist-anchor.md)は file が空または未指定のときだけ照合する。ファイルの ID が一致すればそのファイルのみ、一致しなければ全件を表示して高さを測る。

- 検証済みの Gist URL に .js を付け、任意の file だけを引き継ぐ。公式スクリプトの document.write は allow-same-origin を付与しない子 iframe に隔離する。
- [ADR 0005](../adr/0005-embeds.md) に従い、画像・動画ファイルの直接表示は対象外とする。

#### YouTube

- 既定は 16:9、開始位置の t / start から秒の非負整数を検証する。
- 埋め込み iframe に fullscreen、encrypted-media、picture-in-picture 等の必要な権限を付与する。
- referrerpolicy は strict-origin-when-cross-origin とする。実際の再生と Referer 要件を確認する。
- 初期 v1 は通常の公式 iframe とする。iframe の load イベントだけでは動画が再生できることや削除済みであることを判定できない。再生エラー通知が必要な場合は公式 IFrame Player API を追加実装する。
- 再生リストは /playlist の list を videoseries に、動画と併用する場合は同じ list を動画の埋め込み先に渡す。

#### 動画・音声の追加形式

- TikTok の動画は player/v1 に ID を渡す。縦横比の初期値は9:16、幅の上限は360px。Instagram リールは通常投稿と同様に高さ通知を検証する。
- YouTube、Vimeo、Spotify、Miro、Loom の共有 URL と公式埋め込み URL の扱いは [ADR 0015](../adr/0015-provider-urls.md) を参照。
- Spotify のトラック・エピソードは152px、アルバム・アーティスト・プレイリスト・番組は352px。stand.fm の放送は182px（枠幅480px未満で高さ未指定なら219px）、Apple Podcasts は番組450px、i 付きのエピソード175pxを初期値とする。

#### Google フォーム

公開回答用の /forms/d/e/{id}/viewform から embedded=true を指定する。初期高は1200px（枠幅480px以下で高さ未指定なら1560px）。外枠の sandbox は [ADR 0006](../adr/0006-forms.md) に従い、フォームの場合だけ allow-forms を追加する。

#### Google Maps と静的地図

- Google マップは [共有用 pb の解析](google-maps-pb.md) と [ADR 0007](../adr/0007-maps-pb.md) に従う。中心指定、座標検索、施設 ID を受け付ける。初回実測高から倍率を換算する。緯度は±85.05112878度、経度は±180度、倍率は0〜22。施設 ID だけの場合は Google 側の表示範囲に従う。共有用 iframe の src も受け付ける。短縮 URL は展開しない。
- Maps Embed API を利用するモードはセルフホスト設定のオプションとし、キーと適切な制限設定を必要とする。
- Maps Static API は画像を返すが API キーと課金設定が必要。署名用の秘密鍵をブラウザ向けファイルに置かない。必要なら外部で生成した正規の署名済み URL を使用する。
- 地図の著作権表示、利用規約、公式 UI を維持する。
- OpenStreetMap は内側 iframe の幅と高さが初めてともに正になった時点で、実寸と #map=ズーム/緯度/経度 から Web メルカトルで bbox を算出する。以後のリサイズは公式地図に任せ、再読み込みしない。ズームは整数0〜22、緯度は±85.05112878度、経度は±180度までとし、範囲は世界地図の端で切り詰める。既存の bbox 付き埋め込み URL も受け付ける。タイル画像の大量取得や独自静的地図の生成は対象外とする。

#### スライド・デザイン

ドクセルと SlideShare は通常ページの ID を使用できる。SlideShare は末尾の数値 ID を公式プレーヤーに渡す。Google スライドは公開リンクの /d/e/{id}/pub と共有リンクの /d/{id}/edit 等をそれぞれ同じ ID の /embed に変換する。既存の埋め込み URL も維持する。Speaker Deck は embedOnly とし、同じ url に公式 iframe の src を指定する。サンプルを分け、通常ページの URL には取得方法を案内する。

## 7. 描画と高さ調整

### 7.1 サイズ方式

| sizing  | 意味                            | 計測・決定方法                  |
| ------- | ------------------------------- | ------------------------------- |
| content | 内容に合わせて変化する          | anyframe 内のラッパー要素を実測 |
| ratio   | 幅に比例する                    | コンテンツ要素の aspect-ratio   |
| fixed   | Provider の推奨値、または指定値 | 確定した表示領域の高さ          |

YouTube、スライド等の内側 iframe が持つ文書の実際の高さは、クロスオリジンの制限により取得できない。ratio と fixed でも anyframe の表示領域は測定し、共通の resize イベントを送る。

### 7.2 レイアウト

- html と body は余白なし、透過背景、overflow: hidden を基本とする。
- 埋め込みページではヘッダー、フッター、ツールバーを表示しない。
- [ADR 0021](../adr/0021-embed-width.md) に従って main に幅の上限と配置を適用し、resize.width には実効幅を入れる。外側の iframe の幅を通知値で固定しない。
- 計測用の `<main id="embed">` を設け、display: flow-root、width: 100% とする。
- Provider の表示要素は計測用ラッパー内に収める。原則として 100vh や親 iframe の現在の高さに依存したレイアウトにしない。
- 表示幅に上限のあるカードは中央に配置する。Bluesky は最大600px、note は最大700px とし、狭い枠では枠幅に合わせる。Docswell の既定比率は 4:3 とする。
- X の上下と Gist の末尾の外側余白は計測に含めない。note は公式の高さ通知に含まれる余白10pxを除く。初期高は200px。通知は読み込み時だけなので、カード幅の変更が200ms落ち着いたら表示を保ったまま非表示の枠で再計測する。[ADR 0013](../adr/0013-embed-height.md) を参照。
- 画像やコードの横方向のオーバーフローはコンテンツ内で適切に処理する。
- theme に応じた color-scheme を指定する。
- 読み込み中は空の表示とする。ローディング枠は利用側が用意する。

### 7.3 計測

```typescript
const root = document.querySelector<HTMLElement>("#embed")!;
let lastHeight = -1;
let lastWidth = -1;

const publishSize = () => {
  const rect = root.getBoundingClientRect();
  const height = Math.ceil(rect.height);
  const width = Math.ceil(rect.width);
  if (height <= 0 || width <= 0) return;
  if (height === lastHeight && width === lastWidth) return;
  lastHeight = height;
  lastWidth = width;
  notify("resize", { height, width });
};

const observer = new ResizeObserver(publishSize);
observer.observe(root, { box: "border-box" });
```

初回描画後にも計測を実行する。ResizeObserver の通知を必要に応じて requestAnimationFrame でまとめる。高さが変わらなくても幅が変化した場合は情報を更新する。代替リンクも同じラッパーで測る。成功前の空の高さは送信しない。

## 8. 通知 API（子から親）

### 8.1 共通形式

```json
{
  "source": "embed",
  "version": 1,
  "id": "abc",
  "type": "resize",
  "provider": "youtube",
  "height": 360,
  "width": 640
}
```

`window.parent.postMessage(message, "*")` を使用する。外部の利用者を限定しないため、イベントには秘密情報、入力 URL の全文、外部サービスのレスポンス本文を含めない。トップレベルで開いた場合は親への通知を省略してもよい。

### 8.2 イベント一覧

全イベントに source、version、id、type が含まれる。provider は判定済みのときに含まれる。

| type        | 追加項目                                                                   | 発生条件                                                 |
| ----------- | -------------------------------------------------------------------------- | -------------------------------------------------------- |
| ready       | provider、sizing、ratio（ratio 型のみ）、recommendedHeight（fixed 型のみ） | Provider が決まり描画を開始するとき。1回                 |
| rendered    | provider                                                                   | Provider の描画初期化が完了したとき。1回                 |
| resize      | height、width。いずれも CSS px の整数                                      | 表示領域の有効なサイズが初めて確定したとき、および変更時 |
| unsupported | なし                                                                       | URL がない、無効、非対応である                           |
| error       | code、判定済みなら provider                                                | 検出可能な失敗が発生したとき                             |

rendered は anyframe 側で埋め込み要素が準備できたことを表す。外部 iframe 内のコンテンツが再生・操作できることまで保証しない。

### 8.3 エラーコード

| code            | 発生条件                                                        |
| --------------- | --------------------------------------------------------------- |
| load_failed     | スクリプト、API、公式ウィジェットの読み込みや描画の失敗         |
| not_found       | 公式 API 等により削除済み、存在しない、非公開等を確認できた場合 |
| timeout         | Provider の初期化が10秒以内に完了しない                         |
| rate_limited    | 取得 API によるレート制限                                       |
| config_required | 必要なセルフホスト設定が無い                                    |

### 8.4 ライフサイクル

```mermaid
flowchart TD
  A[URL 解析] --> B{対応 Provider}
  B -->|あり| C[ready]
  B -->|なし| D[unsupported]
  C --> E[描画初期化]
  E -->|成功| F[rendered]
  E -->|検出可能な失敗| G[error]
  D --> H[代替リンク]
  G --> H
  F --> I[resize]
  H --> I
```

- ready は利用可能性の確定ではなく、URL の判定と初期化開始を知らせる。
- 初期化の期限は10秒。AbortController 等を使用し、期限後の非同期処理が代替リンクを上書きしないようにする。必要な場合は古い描画コンテナを取り外す。
- resize は rendered より前に発生してもよい。一時的なサイズを受けた利用側は後続通知で更新する。
- unsupported と error の後は代替表示の高さを通知する。
- 初期化の終端イベント（rendered / unsupported / error）は原則1回。v1 では rendered 後の外部 iframe 内エラーは保証しない。
- 非対応の URL が HTTPS かつ安全な形式であれば、対象 URL へのリンクを表示する。URL が無効な場合は短いエラーテキストだけを表示する。

## 9. 利用側の契約

### 9.1 iframe の例

以下は固定高で表示する例。自動調整する場合は、代わりに第9.2節または第9.3節の手順で iframe を生成する。

```html
<iframe
  id="example"
  title="Embedded content"
  src="https://embed.example.com/v1/#url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DjNQXAC9IVRw&amp;id=abc"
  sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
  allow="fullscreen; encrypted-media; picture-in-picture"
  referrerpolicy="no-referrer"
  loading="lazy"
  style="display:block;width:100%;height:360px;border:0"
></iframe>
```

外部サービスによって追加権限が必要な場合は Provider の文書に記載する。親 iframe の高さ初期値は用途に応じて指定する。利用側のページと anyframe は別 origin に置くこと。

### 9.2 postMessage の受信例

```javascript
const embed = new URL("https://embed.example.com/v1/");
embed.hash = new URLSearchParams({
  url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  id: "abc",
}).toString();
const expectedOrigin = embed.origin;
const expectedId = new URLSearchParams(embed.hash.slice(1)).get("id");

const frame = document.createElement("iframe");
frame.title = "Embedded content";
frame.sandbox = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation";
frame.allow = "fullscreen; encrypted-media; picture-in-picture";
frame.referrerPolicy = "no-referrer";
frame.loading = "lazy";
frame.style.cssText = "display:block;width:100%;height:360px;border:0";

window.addEventListener("message", (event) => {
  const message = event.data;
  if (event.origin !== expectedOrigin) return;
  if (event.source !== frame.contentWindow) return;
  if (!message || typeof message !== "object") return;
  if (message.source !== "embed" || message.version !== 1) return;
  if (message.id !== expectedId) return;
  if (message.type !== "resize") return;
  if (!Number.isSafeInteger(message.height) ||
      message.height <= 0 || message.height > 4000) return;

  frame.style.height = `${message.height}px`;
});

frame.src = embed.href;
document.body.append(frame);
```

実運用ではイベントリスナーを iframe の src 設定・挿入より前に登録する。height 上限を超えた場合は、利用側が枠の拡大や元ページへのリンクを選択できるようにする。ready 未着のタイムアウトは、lazy loading でまだ読み込まれていない iframe に対して開始しない。unsupported、error も受信し、必要に応じて利用側の代替リンクを表示する。

### 9.3 任意の親側 SDK

SDK は postMessage の検証と高さ調整を簡略化するためのもの。SDK は外部サービスのウィジェットスクリプトを親ページで実行しない。

```html
<script type="module">
  import { attachResize } from "https://embed.example.com/v1/resize.js";

  const iframe = document.createElement("iframe");
  iframe.title = "Embedded content";
  iframe.sandbox = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation";
  iframe.allow = "fullscreen; encrypted-media; picture-in-picture";
  iframe.referrerPolicy = "no-referrer";
  iframe.style.cssText = "display:block;width:100%;height:360px;border:0";

  const src = "https://embed.example.com/v1/#url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DjNQXAC9IVRw";
  attachResize(iframe, { src, maxHeight: 4000 });
  iframe.src = src;
  document.body.append(iframe);
</script>
```

公開インターフェース案:

```typescript
interface AttachResizeOptions {
  src?: string;
  maxHeight?: number;
  onEvent?: (message: EmbedMessage) => void;
}

declare function attachResize(
  iframe: HTMLIFrameElement,
  options?: AttachResizeOptions,
): () => void;
```

戻り値はリスナーを解除する関数。src 変更時は解除して再登録する。別 origin から ES module として SDK を読み込む場合は、配信先で適切な CORS ヘッダーが必要となる。対応できないホストでは SDK を利用側で配信するか、直接 postMessage を受信する方法を案内する。SDK 自身も origin、source、id、version、型、サイズ範囲の検証を行う。親が外部スクリプトを実行したくない場合は SDK を読み込まず、自身で受信処理を記述する。

v1 では親から子への独自 message API を設けない。

## 10. トップページと高さの自動調整

### 10.1 トップページ

[画面設計](interface.md) に従い、広い画面ではプレビューとコードを並べ、狭い画面では縦に並べる。余分な説明やアニメーションを増やさない。

1. anyframe の名前と短い説明、README・GitHub へのリンク（公開後に設定）。
2. 代表的なサービスのサンプルボタンと全サンプルへのリンク。
3. 対象 URL 入力欄。
4. URL 確定後、対応する privacy、theme、lang、height、ratio だけを表示し、非表示の設定は出力しない。既存の Google マップの pb は言語を保持する。
5. 実際の埋め込み iframe を表示するプレビュー。
6. 解決された Provider、計測された高さ、表示状態。
7. 埋め込み URL、iframe HTML、および自動高さ調整コードのコピー。生成する3形式では id を省略し、プレビュー枠にだけ id=preview を付ける。
8. 折りたたみ可能なイベントログと対応サービス一覧へのリンク。

サンプルボタンをクリックすると公開コンテンツの例示 URL が入力され、プレビューと生成コードが更新される。一覧で選んだサンプルはトップの sample パラメータに登録済み ID を渡し、同じ操作を行う。任意の URL や未登録の値を指定しても自動で読み込まない。

設定変更時は既存 iframe を作り直す。入力欄へのタイプ途中のネットワーク通信を抑えるため、Enter、「Preview」、またはサンプル選択で読み込みを開始する。表示するイベントログに秘密情報を残さず、ログ件数に上限を設ける。

/services/ では providers.json と同じメタデータから通常 URL と埋め込み専用 URL を分けて表示する。サービス名・ドメイン・URL 形式による検索、各サンプルからコード生成画面への直接移動、高さの自動調整と JSON への移動を提供する。埋め込み専用 URL が必要な場合は、参照用の元ページ（originalUrl）を入力不可と明記し、別タブで開く。

### 10.2 高さの自動調整

/resize/ は利用側の契約に従った手動検証ページとする。複数 iframe の同時表示、サイズ変更、無効 URL、成功・失敗イベント、SDK を使う場合と使わない場合を確認できるようにする。

トップページの「Auto-resize」から移動し、サービス選択と幅スライダーで同じサンプルの2枠を比較する。provider は公開一覧の ID で、未指定・不明な場合は YouTube にする。通知は枠ごとに最新10件を表示する。無効 URL の例は折りたたむ。

トップページや同じ配信先の /resize/ のプレビューは同一 origin になり得る。外部スクリプトを含む本番の隔離を確認するためのテストでは、別 origin にホストした高さの自動調整画面から埋め込む。公開トップページでは信頼した Provider のみをプレビューし、任意の HTML や任意スクリプトを実行しない。同一 origin のプレビューについては sandbox による完全な隔離を保証しない。より強い隔離が必要な配置では、トップページから設定可能な別 origin の埋め込み先を参照する。

## 11. セキュリティ、プライバシー

### 11.1 入力と DOM

- URL は new URL() で解析し、HTTPS のみ許可する。開発環境の配信元 localhost は対象 URL 検証とは別扱いとする。
- URL のユーザー情報と非標準ポートを拒否する。
- Provider のホストは完全一致で比較する。サブドメインを許可する場合は明示する。
- ID、パス、クエリ値を Provider ごとに検証し、iframe や script の URL を固定の公式ホストに対して組み立てる。
- 入力文字列を innerHTML、document.write、インラインスクリプト等に渡さない。DOM API と textContent を基本とする。
- 外部 API の HTML を取り扱う必要がある場合は、信頼できる提供元に限定し、許可した要素・属性・URL のみを再構築する方法を別途検証する。
- 代替リンクの target は _blank、rel は noopener noreferrer とする。
- base target="_blank" を使用して anyframe 自身のリンクの既定の遷移先を新規タブにする。外部 iframe 内のリンク動作は提供元に依存する。
- allow-top-navigation を付与しない。

### 11.2 CSP

埋め込みページの HTML 先頭付近に meta http-equiv="Content-Security-Policy" を設置し、外部サービスの読み込み先を必要な範囲に限定する。

実際の許可先は v1/index.html を参照する。Provider の追加時に実通信を確認し、最小限を更新する。Gist のスクリプトとスタイル、Bluesky のハンドル解決 API、各公式 iframe の許可先を分ける。

- inline script、eval は許可しない。
- CSS の inline 許可は公式ウィジェットとの互換性に必要な場合のみ維持する。
- 外部メディアの直接再生を追加する場合は media-src 等を検討する。
- Referer は strict-origin-when-cross-origin を基本とする。
- robots は noindex とする。
- 可能なホストでは HTTP レスポンスヘッダーによる CSP も選択できる。公開サービスは frame-ancestors や X-Frame-Options で意図せず外部埋め込みを拒否しないよう設定する。
- anyframe は認証情報を扱うアプリと origin を共有しない。公式スクリプトは anyframe の origin で任意のコードを実行できるため、そのスクリプト提供元を信頼することが前提となる。
- postMessage は親で origin と source を必ず検証する。id はルーティングに使用し、認証情報として扱わない。

## 12. README と機械可読データ

利用者向けの README.md（英語）と README.ja.md（日本語）は相互にリンクし、作業用の dev/ を参照せずに利用できる構成にする。実装した API と記載内容が一致することをテストする。

含める項目:

- サービスの概要、提供範囲、制約。
- 公開 URL（公開後に設定）、最短の iframe 例、手動の postMessage 受信例、SDK 利用例。
- URL パラメータの型、既定値、範囲、Provider 固有パラメータ。
- イベントの完全なスキーマ、送信タイミング、エラーコード、サイズ方式。
- 対応サービスの URL 形式とコピー可能な例。
- テーマ・言語対応状況、高さ取得の制約、外部提供元の読み込み失敗に関する注意。
- サンプル、Fork、ローカル開発、ビルド、各種静的ホストへのデプロイ手順。
- セキュリティ上の利用契約、別 origin の重要性、外部通信。
- Provider の追加手順、テスト実行、ライセンス、バージョン互換性。

### 12.1 providers.json

```json
{
  "version": 1,
  "providers": [
    {
      "id": "youtube",
      "name": "YouTube",
      "hosts": ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
      "urlPatterns": [
        "https://www.youtube.com/watch?v={videoId}",
        "https://youtu.be/{videoId}",
        "https://www.youtube.com/shorts/{videoId}",
        "https://www.youtube.com/embed/{videoId}",
        "https://www.youtube.com/live/{videoId}"
      ],
      "examples": ["https://www.youtube.com/watch?v=jNQXAC9IVRw"],
      "sizing": "ratio",
      "ratio": 1.7777777778,
      "parameters": [
        {
          "name": "start",
          "type": "integer",
          "minimum": 0,
          "location": "target-url"
        }
      ],
      "theme": false,
      "language": false,
      "requiresConfiguration": false,
      "documentation": "https://developers.google.com/youtube/player_parameters"
    }
  ]
}
```

上記は公開データ形式を示す設計例。実際の出力は検証された Provider メタデータから生成する。urlPatterns は人間・AI 向けの形式説明であり、実行時の安全な URL 判定は TypeScript 実装が行う。未対応形式を公式埋め込みへ推測で変換することを要求しない。

### 12.2 schema.json、types.d.ts、llms.txt

- schema.json はイベントの共通項目と type ごとの必須項目、列挙値、型を JSON Schema で表す。
- types.d.ts は同じ契約に対応する識別可能な union 型と SDK の型を提供する。
- llms.txt はサービスの用途、URL 生成方法、入力・通知仕様の要点、詳細な公開文書への相対リンクを掲載する。
- トップページのサンプル、対応サービスページ、README の対応サービス一覧とマニフェストを単一の Provider メタデータから生成し、リリース前に差分を確認する。
- AI に対して、対応しているか不明なサービスの表示成功や実際の外部文書の高さを保証しないよう明記する。

## 13. テストと受け入れ条件

### 13.1 単体テスト

- 共通 URL 検証と Provider 選択、各 ID やパスの境界値。
- 正常 URL、短縮形式、固有パラメータ、エンコード、重複項目、未指定。
- http:、javascript:、data:、ホスト偽装、URL の認証情報、非標準ポート、引用符を含む入力。
- 通知の TypeScript 型と JSON Schema の整合性。
- SDK が異なる origin、異なる source、異なる id、未対応 version、無効な height を拒否すること。

### 13.2 実ブラウザテスト

Chrome、Safari、Firefox のモダンバージョンで、少なくとも主要 Provider を検証する。

| #  | 条件                               | 合格基準                                                             |
| -- | ---------------------------------- | -------------------------------------------------------------------- |
| 1  | X、Gist、YouTube                   | 正常な公開コンテンツが表示される                                     |
| 2  | X、Gist                            | 読み込み後に iframe の高さが内容に合う。横幅変更後も追従する         |
| 3  | 内容の縮小                         | 高さが縮み、余白や調整ループが発生しない                             |
| 4  | YouTube                            | 再生可能、16:9 の表示、親 sandbox 付きでも全画面にできる             |
| 5  | 削除済み投稿、存在しない Gist      | 公式 API で検出可能な場合に error と代替リンクを表示する             |
| 6  | 非対応 URL・不正 URL               | unsupported。安全な代替表示が出る                                    |
| 7  | HTML・引用符・ホスト偽装を含む URL | コード実行、別 Provider への不正な通信が発生しない                   |
| 8  | 遅延・タイムアウト                 | 代替表示が遅れて完了した処理に上書きされない                         |
| 9  | 外部リンク                         | 利用側のページを意図せず遷移させない                                 |
| 10 | 複数 iframe                        | id と event.source により別々に高さを調整できる                      |
| 11 | CSP                                | 正常系で埋め込みに必要な通信が許可され、想定外の読み込みは阻止される |
| 12 | サブパス配信                       | /anyframe/ などの下でも全エントリ、SDK、JSON、生成 URL が動作する    |
| 13 | 別 origin 配信                     | sandbox を維持しながら正しい通知を受け取る                           |
| 14 | トップページ                       | サンプル選択、設定、プレビュー、コピーが動作する                     |
| 15 | 公開マニフェスト                   | 対応済みと掲載した各 Provider に正常系と拒否系のテストがある         |

外部 iframe の load イベントだけで成功を断定しない。第三者サービスの障害、地域、Cookie 制限、コンテンツの削除によって動作が変わるため、テスト日と確認した URL 形式を記録する。

## 14. 実装順序

1. Vite + TypeScript の最小構成、バージョン付きエントリ、共通の URL 検証とイベント。
2. X、Gist、YouTube を実装し、動的・比率型の高さ調整と CSP を実ブラウザで確認。
3. トップページ、コード生成、サンプルボタン、SDK、公開マニフェスト、README。
4. 優先対象の中から公式 iframe 変換、地図、コード、スライド、SNS を順次追加。
5. サブパス・別 origin の検証、CI、公開成果物の作成、Fork とデプロイ手順の確定。
6. v1 公開後は互換性を保って Provider とサンプルを追加。

## 15. 参考資料

- [Zenn の Markdown 記法一覧](https://zenn.dev/zenn/articles/markdown-guide)
- [Zenn の開発者向け構成説明](https://zenn-dev.github.io/zenn-docs-for-developers/basics/overview)
- [zenn-editor](https://github.com/zenn-dev/zenn-editor)
- [MDN: iframe](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
- [MDN: ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver)
- [YouTube 埋め込みプレーヤーのパラメータ](https://developers.google.com/youtube/player_parameters)
- [Google Maps の共有と埋め込み](https://support.google.com/maps/answer/7101463)
- [Maps Embed API](https://developers.google.com/maps/documentation/embed/embedding-map)
- [Maps Static API](https://developers.google.com/maps/documentation/maps-static/start)
- [GitHub Pages の公開ソースを設定する](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 16. 公開前の確認事項

- anyframe の商標、既存プロジェクト名、公開先、ドメインの取得可否は未確認。
- Gist の描画方式、すべての公式 URL 形式、CSP の具体的な許可先、各ブラウザでの外部ウィジェット動作は実装時の検証が必要。
- 本仕様は実装の指針であり、対応予定のサービスがすべて動作確認済みであることを意味しない。

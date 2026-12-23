# 埋め込み単位で選べるプライバシー設定

2026-12-22、[ADR 0016](adr/0016-privacy.md) に基づき、54サービスの埋め込み先、公式スクリプト、入力から引き継ぐ値、公開された設定を調査した。対象は anyframe が使う埋め込み方式。各サービスの確認先は配信する `v1/providers.json` の documentation と examples に記載する。説明ページを取得できない場合は公開例、公式ヘルプの検索結果、生成先も参照した。下表の「保留」は、埋め込む側が選べる保護設定を確認できず、両モードで同じ動作を維持することを示す。サービス自体の安全性や計測の有無を判定するものではない。

## 採用する設定

| ID      | enhanced（既定）         | standard            | 根拠・限界                                                                                                                                                                                                                                                    |
| ------- | ------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| youtube | www.youtube-nocookie.com | www.youtube.com     | [プライバシー強化モード](https://support.google.com/youtube/answer/171780?hl=ja)を動画と再生リストに適用。再生履歴によるパーソナライズを制限する                                                                                                              |
| vimeo   | dnt=1                    | dnt を省略          | [セッションデータと解析を制限](https://help.vimeo.com/hc/en-us/articles/12426260232977-About-Player-Parameters)。[必須 Cookie と既存 Cookie](https://help.vimeo.com/hc/en-us/articles/26080940921361-Vimeo-Player-Cookies)は対象外。限定公開の h は先頭に維持 |
| x       | dnt を true にする       | dnt を false にする | [公式ウィジェット](https://platform.twitter.com/widgets.js)の createTweet に渡す。提供元やブラウザが独自に適用する制限は解除できない                                                                                                                          |

## ほかのサービス

表示項目の非表示、認証、限定公開、作者側の解析設定や利用者の Cookie 同意を、閲覧者のための埋め込みオプションと混同しない。識別子や共有用のクエリは既定でも標準でも必要な項目だけを採用する。Google マップの提供済み pb など、構造を分解できない値の中身までは除去しない。

| ID            | 判断 | 確認した範囲                                                                                                                               |
| ------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| applemusic    | 保留 | 曲・アルバムの公式プレイヤー。曲指定 i を維持                                                                                              |
| applepodcasts | 保留 | 番組・エピソードの公式プレイヤー。エピソード指定 i を維持                                                                                  |
| archive       | 保留 | Internet Archive の embed と公開動画                                                                                                       |
| bandcamp      | 保留 | EmbeddedPlayer のアルバム ID と外観設定                                                                                                    |
| blueprintue   | 保留 | render の公開例。説明ページの直接取得は403                                                                                                 |
| bluesky       | 保留 | [埋め込み仕様](https://docs.bsky.app/docs/advanced-guides/oembed)とハンドル解決。公開 API には両モードで認証情報を付けない                 |
| canva         | 保留 | 公開デザインの view と embed                                                                                                               |
| codepen       | 保留 | [埋め込み設定](https://blog.codepen.io/docs/embeds/)の表示タブとプレビュー                                                                 |
| codesandbox   | 保留 | sandbox の embed。説明ページの直接取得は403                                                                                                |
| desmos        | 保留 | グラフの埋め込み表示と電卓の操作設定                                                                                                       |
| docswell      | 保留 | 公開資料とスライドの埋め込み                                                                                                               |
| figma         | 保留 | [埋め込み設定](https://developers.figma.com/docs/embeds/embed-figma-file/)の embed-host と node-id                                         |
| geogebra      | 保留 | 教材 iframe とアプレットの表示・操作設定                                                                                                   |
| github        | 保留 | 公開テキストを raw.githubusercontent.com から資格情報・リファラーなしで取得。保護の解除設定なし                                            |
| gist          | 保留 | 公式スクリプトの file 指定。専用 sandbox を維持                                                                                            |
| googledocs    | 保留 | ウェブ公開文書の表示オプション                                                                                                             |
| googleforms   | 保留 | 回答用 viewform の embedded。送信権限はフォームだけに限定                                                                                  |
| googlesheets  | 保留 | ウェブ公開シートの widget と headers                                                                                                       |
| instagram     | 保留 | 投稿・リールの埋め込みと oEmbed                                                                                                            |
| jsfiddle      | 保留 | [埋め込み設定](https://docs.jsfiddle.net/embedding-fiddles)のタブと外観                                                                    |
| listen        | 保留 | エピソードの player と共有コード                                                                                                           |
| loom          | 保留 | [公式埋め込み](https://support.atlassian.com/loom/docs/embed-your-video-into-a-webpage/)の表示設定。閲覧者を識別するパラメータは転送しない |
| maps          | 保留 | Google マップの共有 iframe と pb。位置・言語設定と区別                                                                                     |
| miro          | 保留 | [live-embed](https://help.miro.com/hc/en-us/articles/360016335640-Embed-a-Miro-board)の共有権限と Cookie の許可。直接取得は403             |
| mixcloud      | 保留 | ウィジェットの feed と表示設定                                                                                                             |
| nicovideo     | 保留 | ニコニコ動画の外部プレイヤーと共有コード                                                                                                   |
| note          | 保留 | 記事カードと公式の高さ通知。ヘルプの直接取得は403                                                                                          |
| osm           | 保留 | OpenStreetMap の export/embed と地図範囲                                                                                                   |
| owid          | 保留 | Our World in Data の grapher とチャート表示                                                                                                |
| radiotalk     | 保留 | 放送の共有プレイヤー                                                                                                                       |
| scratch       | 保留 | 公開プロジェクトの embed                                                                                                                   |
| slides        | 保留 | Google スライドの公開・共有プレイヤー                                                                                                      |
| slidescom     | 保留 | Slides.com のプレイヤーと作成者側の解析設定                                                                                                |
| slideshare    | 保留 | embed_code とプレイヤー側の Cookie 同意                                                                                                    |
| soundcloud    | 保留 | [Widget API](https://developers.soundcloud.com/docs/api/html5-widget)のプレイヤー操作と表示設定                                            |
| speakerdeck   | 保留 | スライドの player と共有用 ID                                                                                                              |
| spotify       | 保留 | [公式プレイヤー](https://developer.spotify.com/documentation/embeds)の6種類。共有用 si などを引き継がない                                  |
| stackblitz    | 保留 | [埋め込み設定](https://developer.stackblitz.com/guides/integration/embedding)のレイアウトと実行設定                                        |
| standfm       | 保留 | 放送の埋め込みと再生 UI                                                                                                                    |
| ted           | 保留 | 講演の埋め込みプレイヤー                                                                                                                   |
| tiktok        | 保留 | [Embed Player](https://developers.tiktok.com/docs/en/embed-player)の再生・操作・表示設定                                                   |
| voicy         | 保留 | [埋め込みプレイヤー](https://corp.voicy.jp/2019/12/05/634/)の共有コード                                                                    |

漫画10媒体は各公式ページの話 ID を使う外部ビューアーを確認した。公開範囲やログイン状態を切り替えず、閲覧者の計測を選択できる共通パラメータは確認できなかった。

| ID         | 判断 | 媒体                   |
| ---------- | ---- | ---------------------- |
| border     | 保留 | コミックボーダー       |
| days       | 保留 | コミックDAYS           |
| gardo      | 保留 | コミックガルド         |
| jump       | 保留 | 少年ジャンプ＋         |
| kurage     | 保留 | くらげバンチ           |
| ogyaaa     | 保留 | COMIC OGYAAA!!         |
| tonarinoyj | 保留 | となりのヤングジャンプ |
| trail      | 保留 | コミックトレイル       |
| webry      | 保留 | サンデーうぇぶり       |
| zenon      | 保留 | ゼノン                 |

## 検証記録

2026-12-22、macOS の Chrome 159 で localhost の別々のブラウザコンテキストを使用。YouTube の動画・再生リスト、Vimeo の公開動画2件、X の投稿3件を各3通り（省略、enhanced、standard）で表示し、親の幅を680→480→340→280→680pxと変えた。計21表示で初期化と表示を確認し、モードによる高さの差はなかった。実際の文書リクエストで次の違いを確認した。

- YouTube は省略・enhanced で www.youtube-nocookie.com、standard で www.youtube.com へ接続した。再生リストも同じ切り替えになった。
- Vimeo は省略・enhanced で dnt=1、standard で dnt なし。限定公開の h は実データを使わず変換テストで確認した。
- X は platform.twitter.com/embed/Tweet.html の dnt が省略・enhanced で true、standard で false だった。

ほかの51サービスは公開例115件と検証専用フォーム1件で、外部応答や寸法を固定して3通りの生成結果を比較した。公式の埋め込み先、属性、スクリプト指定に差はなかった。外部の解析システム、Cookie の保存状態、地域別の同意画面は検証範囲外。

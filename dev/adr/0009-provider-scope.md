# 0009 初回公開に向けたサービスの選定

## Status

Accepted（選定のみ。実装済みの範囲は [README](../../README.md) を参照）

## Context

[公式埋め込みの方針](0005-embeds.md)に従い、公開コンテンツから公式の iframe やスクリプトを生成する。比較対象が記事内で受け付けるサービスと、比較対象の記事自体を外部表示できるかは別に調べた。以下は利用頻度の統計ではなく、公式ガイドと 07c6e78 の公開一覧の照合。25サービスのうち24は通常 URL に対応し、Speaker Deck は player URL が必要。サービス名の一致は全 URL やオプションの互換性を意味しない。

- [Zenn](https://zenn.dev/zenn/articles/markdown-guide) のコンテンツ埋め込みから汎用リンクカードを除いた13サービス中11に対応。X、YouTube、GitHub Gist、CodePen、SlideShare、Speaker Deck、Docswell、JSFiddle、CodeSandbox、StackBlitz、Figma が共通。GitHub のファイル表示と blueprintUE が差分。
- Cosense（旧 Scrapbox）の[動画](https://scrapbox.io/help-jp/動画を埋め込む)では YouTube と Vimeo に対応し、Gyazo GIF は対象外。[地図](https://scrapbox.io/help-jp/location記法)の Google Maps も共通だが、住所検索など入力形式は異なる。
- [Notion](https://www.notion.com/ja/help/embed-and-connect-other-apps) は Iframely 経由で1,900以上のドメインを扱う。ドメイン数とサービス数は比較できない。例示された Loom と Miro は未対応。
- [note](https://www.help-note.com/hc/ja/articles/360019596133) の動画6サービスのうち YouTube、ニコニコ動画、Vimeo、TikTok に対応し、Twitch と Netflix は未対応。音声では Spotify、SoundCloud、stand.fm、Apple Podcasts に対応する一方、国内の配信プレイヤーに追加余地がある。[はてなブログ](https://help.hatenablog.com/entry/editor/advlink) の汎用ブログカードや oEmbed の自動展開は目標に含めない。

## Decision

初回公開の追加検証は次の5サービスまで。国内音声、音楽、技術記事で使う画面録画、公開ドキュメントを補う。検証に通ったものだけを登録し、5件の成立を公開条件にはしない。

| 優先順 | 対象と根拠                                                                              | 入力と範囲                                                                                                                |
| ------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1      | [Voicy](https://corp.voicy.jp/2019/12/05/634/)                                          | 公開放送の単体プレイヤー。チャンネル全体は含めない                                                                        |
| 2      | [LISTEN](https://listen.style/p/iraq/jmvmn36q)                                          | 公開エピソードの標準プレイヤー。文字起こしの独自表示はしない                                                              |
| 3      | [Apple Music](https://artists.apple.com/ja-jp/support/1117-apple-music-marketing-tools) | 曲とアルバム。地域と曲指定を維持し、全曲再生を保証しない                                                                  |
| 4      | [Loom](https://support.atlassian.com/loom/docs/embed-your-video-into-a-webpage/)        | ログイン不要の共有動画。組織限定とパスワード付きは対象外                                                                  |
| 5      | [Notion サイト](https://www.notion.com/ja/help/public-pages-and-web-publishing)         | 公式の「このページを埋め込む」で発行した iframe の src に限定。閲覧のみ。編集用リンク、独自ドメイン、フォーム送信は対象外 |

最初の4件は通常 URL を優先し、変換できない場合だけ公式の専用 URL を検討する。Notion は一般の共有リンクから公開状態を推測しない。Zenn 記事と Cosense ページ自体は今回の調査で外部向けの公式プレイヤーを確認できず、対象外とする。

## Alternatives

- 次期候補は Threads、[Canva](https://www.canva.dev/blog/engineering/how-canva-makes-content-embeddable-and-why-you-should-too/)、[Miro](https://help.miro.com/hc/en-us/articles/360016335640-Embed-a-Miro-board)、[Google ドキュメントとスプレッドシート](https://support.google.com/docs/answer/183965?hl=ja)。投稿の表示権限、閲覧と編集の区別、公開専用 URL の判定を個別に検証する。
- [Twitch](https://dev.twitch.tv/docs/embed) は親ドメインの指定が必要。任意の配信先で使う二重 iframe の親を確定できるまで保留。blueprintUE は用途が限定されるため利用要望で再評価する。
- GitHub ファイルの独自描画、画像・動画の直貼り、任意サイトのカード化、EC 商品の独自取得は扱わない。

## Consequences

公式埋め込みのないサービスのために中継サーバーや認証を追加しない。公開一覧とサンプルに検証前の名前を載せない。入力先エディターが anyframe を許可することも保証しない。

## 検証・再評価

各候補で公開例、URL の許可・拒否、別 origin の親での描画と高さ通知、狭い幅、ログイン不要の閲覧、提供元の表示条件を確認する。権限を広げず公式表示を再現できない場合は見送る。提供元の仕様変更や具体的な利用要望があれば再検討する。

件数上限と Notion の入力範囲は [0010](0010-more-embeds.md) で更新した。

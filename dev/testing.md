# 品質と受け入れ

## 自動検査の実装条件

- ブラウザと Node 用の型環境を分ける。strict、noUncheckedIndexedAccess、exactOptionalPropertyTypes、noImplicitReturns、noFallthroughCasesInSwitch、noImplicitOverride、noPropertyAccessFromIndexSignature、verbatimModuleSyntax、isolatedModules、forceConsistentCasingInFileNames を適用する。外部入力は実行時にも検証する。
- Oxlint は correctness を error、suspicious と perf を warn、denyWarnings と typeAware を有効化し、未使用抑制も error。any、安全でない型操作・断言、非 null 断言、void を含む未処理 Promise、誤った非同期処理、switch の漏れ、循環 import を検出する。named export を原則とし設定ファイルの例外は限定する。
- 自作の src・scripts とテストを整形・lint・型検査する。自作ロジックの coverage は [ADR 0002](adr/0002-toolchain.md) に従い、生成コード・外部コード・テスト自体・ビルド出力を分ける。生成ソースは原則 lint 外、型検査とビルド対象。意味が変わらない場合だけ整形する。除外には事前合意、理由、隣接テスト、解消条件が必要。
- 正常例のほか、型情報が必要な違反、警告のみ、不要な抑制が各々失敗することを試す。整形・生成を2回実行し差分ゼロを確認する。
- pre-commit は mise run check:changed で index を検査する。部分 stage は snapshot で検査できなければ明示的に拒否する。未 stage の変更を書き換えたり取り込んだりしない。文書だけなら書式・リンク・記述整合、局所変更は逆依存まで検査する。root 設定、lock、公開契約、削除、改名、混在、不明な影響は全検査。各分岐と失敗終了を試す。
- mise run check は文書・生成差分・整形・lint・型・単体・coverage・ビルド・配信スモークを含める。境界変更時に関連 E2E、公開前に全 E2E。別 checkout で setup から再現し、並列起動、競合、再起動、片側だけの停止、再割当も確認する。

## 振る舞い

[仕様書第13章](design/anyframe-spec.md#13-テストと受け入れ条件)を合否の基準にする。日本語で期待動作を命名し、実装詳細や呼出回数だけを固定しない。固定 fixture は架空データを使う。外部通信・時計・障害の再現で fake が必要な理由をテストに残す。

- 単体では URL 長8192、ID 長64、height 1〜4000、ratio 0.25〜4 の上下と境界、言語、重複・欠落・二重エンコード、各 Provider の ID・パス・許可項目を確認する。HTTP、危険なスキーム、偽ホスト、資格情報、非標準ポート、引用符を拒否または安全に処理する。
- 全イベントの正常・不正例で型と Schema を照合する。SDK は異なる origin・source・id・version、不正な型・高さを無視し、解除後に反応しない。タイムアウト後の上書きと終端イベントの重複を防ぐ。
- Playwright 管理の専用ブラウザ・隔離 context で親子を別 origin に置く。通常のプロファイル、実アカウント、保存済み Cookie は使用しない。実際の Chrome・Safari・Firefox でも主要形式を確認する。WebKit の結果だけで Safari 確認済みにしない。

| 第13.2節 | 確認する結果                                                                 |
| -------- | ---------------------------------------------------------------------------- |
| 1〜4     | 3サービスが表示され、伸縮・幅変更に追従し、YouTube が再生・全画面表示できる  |
| 5〜9     | 削除・非対応・不正入力・遅延の代替表示が安全で、外部リンクが親を遷移させない |
| 10〜13   | 複数枠を分離し、CSP の許可と拒否、サブパス、別 origin での通知を確認できる   |
| 14〜15   | サンプルからコピーまで操作でき、掲載全形式に成功・拒否テストがある           |

実施記録には日付、コミット、OS、ブラウザと版、公開 URL 形式、配置条件、該当番号、期待値、観測結果、合否、未確認理由を残す。外部障害・地域・Cookie 制限と製品の不具合を分ける。

## v1 動作確認記録

2026-12-20、macOS arm64、localhost で確認。初回検証は c33c020 までの記録。現行の対象形式と例は [README](../README.md#verified-url-examples) の生成一覧に対応する。

- X、Gist、YouTube の埋め込みを Playwright Chromium 161、Firefox 162、WebKit 27.2 で開き、投稿本文・コード・プレーヤーを確認した。Chrome for Testing 161 のトップページから親 sandbox 付きで YouTube の再生位置の進行と全画面への移行を確認した。
- 追加17形式は Chromium でタイトル、表示内容、地図の帰属表示、画像の自然幅またはメディア領域を確認した。全操作や再生の保証はしない。CodePen と Figma は Chrome for Testing で 403 になった。Firefox 162 と WebKit 27.2 ではトップページから両方の公式サンプルの内容と高さ通知（400px、520px）を確認した。
- [ADR 0005](adr/0005-embeds.md) の変更後、WebKit 27.2 のトップページでニコニコ動画、ドクセル、SoundCloud のタイトルや資料、Gist のコードを確認。Bluesky、Instagram、note の高さ通知がそれぞれ830、970、207pxで反映された。Chromium では Google マップのカメラ操作メニューから拡大し、地図リンクの z が15から16に変わった。Chrome 159 のニコニコ動画（sm9）は localhost のプレビューで再生位置が2.7秒から6.7秒に進んだ。127.0.0.1 では公式 iframe 単体でも再生要求が403になった。
- Chromium 161 の localhost で stand.fm の放送、Apple Podcasts の番組・エピソード、公開フォーム、Instagram リール、YouTube 再生リスト、Spotify の追加4形式の内容表示を確認した。実フォームへの送信は行わない。TikTok は Chrome 159 で公式スクリプトと同じアプリ案内を確認し、動画再生は未確認。
- `tests/site.spec.ts` はネットワーク障害を分離するため外部応答を固定し、3エンジンでサブパス、別ポート間の SDK と生成コード、幅の縮小、複数枠、CSP の拒否、代替表示を確認する。画面外ではブラウザが更新を遅らせる場合があるため、対象を表示領域へ移動して測定する。
- 高さの自動調整はトップからの移動、スマートフォン幅でのスライダー操作、サービス変更時の URL 更新、無効 URL の代替表示を検証する。幅240pxの YouTube で両方式とも高さ135pxになることを確認する。
- Safari 製品版、公開 HTTPS ホスト、第三者サイトの地域・Cookie 設定差、全形式の全操作は未確認。リリース前に対象環境で再確認する。

## Google マップの共有 URL 変換

[ADR 0007](adr/0007-maps-pb.md) の確認では、localhost の生成画面を隔離した Chrome で開いた。東京タワー周辺の通常 URL で高さ360、380、768pxの地図内リンクがいずれも緯度35.65858、経度139.74543、ズーム15を示した。座標検索で中央の赤いピン、航空写真で地図種別、施設で東京タワーの CID 5195627782660688349 を照合した。全地域や半整数での丸めは未確認。

## 追加プレイヤーの確認

2026-12-21、macOS の Playwright Chromium で [0010](adr/0010-more-embeds.md) の追加分を確認。親 localhost:28401 から子 127.0.0.1:28408 の v1 に公開一覧の URL を渡した。29媒体と Apple Music の曲について、公式 iframe 内のコンテンツ表示と親のサイズ通知を確認した。漫画10媒体は各話のビューアー。音声・動画の全編再生や課金、編集、実機 Safari は確認範囲外。

Notion は別 origin の親で HTTP 429、Dailymotion は Forbidden、Lichess と一部漫画は表示拒否、Sketchfab はモデルの読み込みエラーで見送った。サービス全体の非対応を示す結果ではない。

## 埋め込みの高さ

2026-12-21、macOS の Playwright Chromium で [ADR 0013](adr/0013-embed-height.md) を検証した。note の公開記事10件を同時に表示し、カード幅を順に変えて公式カードの本文高と iframe の高さを照合した。サービス一覧から標準、長いタイトル、短いタイトルの3件を試せる。

| 幅    | 176px | 197px | 200px | 224px |
| ----- | ----- | ----- | ----- | ----- |
| 680px | 0     | 8     | 0     | 2     |
| 480px | 5     | 0     | 5     | 0     |
| 340px | 1     | 0     | 9     | 0     |
| 280px | 1     | 0     | 9     | 0     |

680pxに戻す操作を含む50回すべてで高さが一致した。変更前は幅を変えるたびに表示中のカードの performance.timeOrigin が変わり、変更後は全件で維持された。200pxからの差は最大24pxだった。別の記事、フォント、通信環境では異なる可能性がある。

同じサンプルで親への高さ通知を比較した。Gist は150→282pxから282pxのみ、Bluesky は400→298→810pxから400→810pxになった。Instagram は2件で600→764pxと600→903pxだった。投稿による差があり、画像などが遅れて読み込まれる場合もあるため最終高は提供元の通知に従う。

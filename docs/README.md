# anyframe 利用ガイド

v1 はセルフホスト用です。[対応 URL とサンプル](../README.md#verified-url-examples)を確認してから使ってください。

1. [配信条件](deployment.md)を満たす配置先を用意します。トップページで公開 URL を入力して「表示」を押すか、サンプルを選びます。
2. テーマ、言語、対応する場合は高さや比率を選び、プレビューを確認します。URL に認証情報や限定共有用の秘密を含めないでください。
3. 固定の高さで使う場合は iframe HTML をコピーします。自動調整には [仕様書第9章](../dev/design/anyframe-spec.md#9-利用側の契約)の SDK または手動受信例を使います。設定予定の埋め込み URL から origin と id を取得し、受信登録を済ませてから src を設定して挿入します。
4. 対象を変更するときは受信を解除し、iframe を作り直します。表示できないときや高さが上限を超えるときは、安全な元ページへのリンクを用意します。

高さは anyframe 内の表示領域を表します。外部動画の再生可否や内側のページ全体の高さは保証できません。第三者の通信や Cookie 利用が発生する場合があります。非公開コンテンツの制限は回避できません。

## URL の選び方

- ニコニコ動画は視聴ページか nico.ms の動画リンク、note は記事、ドクセルは資料ページの URL を使えます。ドクセルは従来の埋め込み URL にも対応します。
- Google マップ、OpenStreetMap、Google スライド、SlideShare、Speaker Deck は埋め込み専用 URL が必要です。共有画面の埋め込みコードから iframe の src の値だけをコピーし、通常と同じ入力欄または `url` に指定します。HTML 全体は入力できません。
- Bluesky のハンドルは公式 API で解決します。Bluesky、Instagram、note は提供元からの通知で高さを調整します。Gist は公式スクリプトで表示します。GitHub のファイルページと画像・動画ファイルの直リンクは対象外です。

ニコニコ動画のローカル確認には localhost を使ってください。127.0.0.1 ではプレーヤーが表示されても再生時に 403 が返る場合があります。

## CodePen と Figma

- [CodePen の公式例](https://codepen.io/chriscoyier/pen/gfdDu) は高さ400pxが既定です。元 URL の `default-tab` で html、css、js、result を選べます。コードのタブには `,result` も付けられます。
- [Figma の公式例](https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4) は高さ520pxが既定です。公開デザインの URL はファイル名付きでも使えます。`node-id=123-45` の形式で表示対象を指定できます。共有トークンは埋め込み先に転送しません。

配信先の `demo/?provider=codepen` と `demo/?provider=figma` で SDK と手動受信を比較できます。ブラウザや接続環境によっては提供元が表示を拒否します。高さ通知だけでは表示成功を判定できません。

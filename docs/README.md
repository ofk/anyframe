# anyframe 利用ガイド

v1 はセルフホスト用です。[対応 URL とサンプル](../README.md#verified-url-examples)を確認してから使ってください。

1. [配信条件](deployment.md)を満たす配置先を用意します。トップページで公開 URL を入力して「表示」を押すか、サンプルを選びます。
2. テーマ、言語、対応する場合は高さや比率を選び、プレビューを確認します。URL に認証情報や限定共有用の秘密を含めないでください。
3. 固定の高さで使う場合は iframe HTML をコピーします。自動調整には [仕様書第9章](../dev/design/anyframe-spec.md#9-利用側の契約)の SDK または手動受信例を使います。設定予定の埋め込み URL から origin と id を取得し、受信登録を済ませてから src を設定して挿入します。
4. 対象を変更するときは受信を解除し、iframe を作り直します。表示できないときや高さが上限を超えるときは、安全な元ページへのリンクを用意します。

高さは anyframe 内の表示領域を表します。外部動画の再生可否や内側のページ全体の高さは保証できません。第三者の通信や Cookie 利用が発生する場合があります。非公開コンテンツの制限は回避できません。

## CodePen と Figma

- [CodePen の公式例](https://codepen.io/chriscoyier/pen/gfdDu) は高さ400pxが既定です。元 URL の `default-tab` で html、css、js、result を選べます。コードのタブには `,result` も付けられます。
- [Figma の公式例](https://www.figma.com/design/nrPSsILSYjesyc5UHjYYa4) は高さ520pxが既定です。公開デザインの URL はファイル名付きでも使えます。`node-id=123-45` の形式で表示対象を指定できます。共有トークンは埋め込み先に転送しません。

配信先の `demo/?provider=codepen` と `demo/?provider=figma` で SDK と手動受信を比較できます。ブラウザや接続環境によっては提供元が表示を拒否します。高さ通知だけでは表示成功を判定できません。

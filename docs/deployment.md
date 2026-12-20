# セルフホストの準備

Node.js 24.24.0、npm 11.21.3 と POSIX シェルを使います。ホスト側に Node.js は不要です。

1. リポジトリを Fork または複製し、対象の版を checkout します。指定版の Node.js と npm で `npm ci`、`npm run build` を実行します。`DEV_SLOT=0 npm run preview`（ポート28401、並列作業では [割当](../dev/development.md#ローカル資源) を確認） で生成結果を確認します。
2. GitHub Pages では公開用ブランチのルートへ `dist/` の**中身**を隠しファイルも含めて配置します。必要に応じて `.nojekyll` を含め、[Pages の公開元](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)にそのブランチとルートを指定します。ほかの静的ホストでも同じ内容を配信します。各ディレクトリの index.html を返し、全パスをトップに転送しません。
3. HTTPS の公開先を確認し、例のベース URL を末尾スラッシュ付きで置き換えます。埋め込み先は利用ページや認証アプリと別 origin にします。同じホストのパス違いでは分離できません。
4. [公開パス一覧](../dev/design/anyframe-spec.md#4-ファイル構成)をサブパス下でも確認します。外部からの埋め込みをヘッダーで遮断していないか確認します。SDK のモジュール読み込みに必要な CORS を設定できない場合は利用側で SDK を配信するか手動で受信します。
5. 別 origin の親から実際に埋め込み、通知、失敗表示、外部通信を確認します。旧版の URL と参照アセットを更新時にも維持します。

Cloudflare Pages、Netlify、Vercel ではビルドコマンドを `npm run build`、公開ディレクトリを `dist` に指定します。S3 等でディレクトリインデックスを解決できない構成では配信側で末尾 / に index.html を補います。モジュールは JavaScript の MIME タイプで配信します。公開ホストでの動作は配置後に検証してください。

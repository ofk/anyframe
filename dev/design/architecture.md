# v1 の責務と拡張手順

[仕様書](anyframe-spec.md)第4〜12章の実装方針。

## データの流れ

1. `src/app/` は URL 入力を Enter、表示、サンプル選択で確定する。入力途中に通信しない。設定変更時は古い受信を解除して iframe を再生成する。日本語のラベル、キーボード操作、読み上げ可能な状態表示、件数制限付きログ、URL・HTML・自動調整コードのコピーを備える。[UI 文言の参考](https://smarthr.design/products/contents/ui-text/app-writing/)
2. `src/v1/params.ts` は fragment を一度だけ解析し、重複は先頭を採用する。必須 URL の不備は unsupported、未知・不正な任意値は無視する。第5章の範囲を適用し、auto を解決してから渡す。URLSearchParams に渡す前に再エンコードしない。
3. `src/v1/providers/index.ts` はmatch で検証済みの入力からサイズ方式と render を持つ Plan を返す。選択後に共通層が ready を一度送り、10秒で初期化を打ち切る。AbortSignal と古い描画先の切り離しで遅延完了を無効にする。
4. `engine.ts` は rendered・unsupported・error のどれか一つで初期化を終える。同じモジュールで初回と ResizeObserver 通知時に #embed の幅・高さを切り上げ、正の値で前回と異なる組だけを送る。幅だけの変更、縮小、代替表示も対象。resize は rendered に先行し得る。100vh や親の高さに依存させない。
5. `src/v1/resize.ts` は親用 ES module。attachResize を src 設定前に登録し、解除関数を返す。origin、contentWindow、source、version、id、イベント別の型とサイズを検証する。既定上限4000px。遅延読み込み前から ready の期限を数えない。`src/demo.ts` で手動受信と SDK を比較する。

## Provider を追加する

- 最初に公式資料と実際の通信を調べ、公開 URL 例、拒否例、ホスト、パス、ID、許可パラメータ、サイズ方式、テーマ・言語、制約、権限、必要な通信先を記録する。
- 正常・境界・拒否テストを書き、共通検証済み URL を完全一致のホストと固有ルールで絞る。公式 URL は固定した送信先から組み立てる。取得テキストは textContent で表示する。Provider は親を操作しない。
- X は公式 createTweet、Gist は同一 origin 権限を持たない sandbox 内の公式スクリプト、YouTube は nocookie の16対9を初期値とする。Gist、Instagram、Bluesky、note は iframe の contentWindow と origin を照合し、妥当な高さだけを反映する。Gist の origin は null の文字列となる。
- [ADR 0005](../adr/0005-embeds.md) に従い、通常 URL を優先する。専用 URL が必要な場合は embedOnly を設定し、通常ページの URL に対する案内を追加する。
- 標準例は Provider の ID を使い、追加例は providers/examples.ts に一意の ID とともに登録する。一覧と providers.json で同じ例を使う。トップは sample に一致する登録済み ID だけを自動表示する。外枠の送信権限は [ADR 0006](../adr/0006-forms.md) に従い、生成時に同じ判定処理で Google フォームに限定する。
- 埋め込み HTML 冒頭の CSP は default-src 'none' から必要な送信先だけを許可する。第11章の例は検証用。inline script、eval、top navigation を許可しない。外側の no-referrer と内側の strict-origin-when-cross-origin を区別する。安全な代替リンクだけを _blank、noopener noreferrer で開く。
- [受け入れ試験](../testing.md)後、検証済み形式だけを登録メタデータからトップの例・README 対応表・providers.json に出力する。urlPatterns は説明用。照合ロジックを代替しない。
- schema.json、types.d.ts、SDK、llms.txt、両言語の利用例を同じ変更で検証する。生成物は生成元から更新する。未検証の表示成功や内側文書の高さを保証しない。

追加・変更は[サービス単位の受け入れ手順](../testing.md#サービス単位の受け入れ手順)に従う。複数の実例、初期値の根拠、共通処理への影響を確認する。

新規追加・形式変更では、[プライバシー設定の判断](../adr/0016-privacy.md)に従い公式の保護機能、送信先、既定値、制限、標準設定への戻し方を調べる。対応しない場合も[調査記録](../provider-privacy.md)に理由を残す。

元 URL の表示指定は[ADR 0017](../adr/0017-provider-parameters.md)に従う。providers/parameters.ts の共通規則と各 Provider の固有変換で送信先を構築する。新規追加時は[判断表](../provider-parameters.md)に非採用の理由も記す。

[GitHub](../adr/0020-github-files.md) は公開ファイルを子ページで読み、サイズを既存の ResizeObserver で通知する。ファイルの内容は textContent で設定し、既知の言語かつ選択部分が 32,768 文字（UTF-16 コード単位）以下の場合に色分けする。highlight.js の共通言語セットは拡張子を持つ短い抜粋で遅延読み込みする。Octicons のマークとライブラリのライセンスは public/THIRD-PARTY-NOTICES.txt に収録する。

[幅と配置](../adr/0021-embed-width.md)の制約は src/v1/width.ts に集約する。app/parent.ts は固定・自動調整の生成コードとプレビューに、engine.ts は main に同じ上限と配置を適用する。マニフェストの maxWidth はサービス上限、minWidth は枠内で確保する幅で、利用者の上書き値とは区別する。Google Forms と stand.fm は main のコンテナークエリで高さを変更する。

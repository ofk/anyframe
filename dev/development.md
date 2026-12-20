# 開発環境

Node.js と dprint は mise、npm 依存は package-lock.json で固定する。シェルタスクには POSIX 環境を使う。

## 版の選定

2026-12-20 にローカルの Node.js と同梱 npm を確認し、開発依存は npm レジストリの latest と engines・peerDependencies を照合した。検証環境は macOS arm64。

| 用途                                           | 選定版                     |
| ---------------------------------------------- | -------------------------- |
| mise で管理する Node.js / 同梱 npm             | 24.24.0 / 11.21.3          |
| dprint / Markdown プラグイン / JSON プラグイン | 0.67.1 / 0.31.1 / 0.28.3   |
| TypeScript / Vite                              | 7.1.2 / 8.4.4              |
| Vitest / @vitest/coverage-v8                   | ともに 5.1.2               |
| @playwright/test                               | 1.66.1                     |
| Oxlint / oxlint-tsgolint / Oxfmt               | 1.98.0 / 7.1.2000 / 0.83.0 |

[Vite](https://vite.dev/guide/) と [Vitest](https://vitest.dev/guide/) の Node 条件を満たし、Vitest の Vite 対応範囲に含まれる組み合わせ。更新時は mise.toml、package.json の engines・packageManager、README、package-lock.json を同期する。型解析は [Oxlint の公式手順](https://oxc.rs/docs/guide/usage/linter/type-aware)と採用版の schema で確認する。

## 初回セットアップ

各 checkout で次の順に準備する。

1. `mise.toml` を確認し、必要なら `mise trust` を実行する。
2. [ローカル資源](#ローカル資源)の割当を確認し、`mise.local.toml` の `[env]` に `DEV_SLOT` を設定する。main も明示する。
3. `mise install`、`mise run setup` の順に実行する。
4. 結合テスト用に `mise exec -- npx playwright install chromium firefox webkit` を実行する。
5. `mise tasks` でタスクを確認し、`mise run check` で全体を検証する。

| mise run の後に指定       | 実行内容                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| setup                     | 版とスロット確認、npm ci、既存 hook を確認してから git config --local core.hooksPath .githooks         |
| dev                       | npm run dev で Vite 起動、同じ端末で Ctrl+C により停止                                                 |
| typecheck / test          | npm run typecheck で tsc --noEmit、npm test で Vitest 単発実行と coverage                              |
| lint / fmt / fmt:check    | 型情報付き Oxlint、dprint と Oxfmt による[担当別の整形](adr/0002-toolchain.md)、書き換えなしの整形検査 |
| gen                       | scripts/metadata.ts を基に README を更新し、公開データをビルド                                         |
| build / preview           | npm run build で型検査・生成・Vite ビルド、npm run preview で dist/ 確認                               |
| check:changed / check     | [変更範囲検査と全検査](testing.md)                                                                     |
| test:e2e:smoke / test:e2e | 専用ブラウザで基本経路、全結合試験                                                                     |

既存 hook や LFS があれば上書きせず統合する。依存不一致時は固定版と lock の差を調べる。開発サーバーの標準出力と専用ブラウザの Console・Network でエラー、CSP、配信パスを確認する。

## ローカル資源

暫定案は localhost の 28400〜28439、幅4、main が0、並列作業が1〜9。ほかの停止中の案件の予約は未確認。実装時に予約と OS の動的割当範囲を照合して確定する。

- `git worktree list --porcelain` と、`git rev-parse --git-common-dir` が示す共有ディレクトリ内の `anyframe-slots/` を照合する。同じ作業場所は既存の番号を使う。初回は main に0、追加の worktree に空いている1〜9を選ぶ。空きがなければ停止する。
- Git 管理外の `mise.local.toml` の `[env]` に main なら `DEV_SLOT = "0"`、スロット1なら `DEV_SLOT = "1"` を設定する。setup で番号ごとのディレクトリを排他的に作成し、所有する作業場所の絶対パスを記録する。未指定・整数0〜9以外・別の所有者との重複を拒否する。停止中も割当を維持する。
- `28400 + 4 × DEV_SLOT` に dev は0、preview は1、結合試験の親は2、子は3を加える。例として1なら 28404〜28407。起動・停止・テストで同じ割当を使う。
- loopback 限定、strictPort を使い、競合時は番号を表示して自分の起動分だけ片付ける。停止後も再起動には同じ番号を使う。作業終了時は番号と所有パスを控え、専用プロセスの停止と worktree の撤去を確認してから、一致する台帳の登録だけを解放する。
- node_modules、dist、coverage、テスト出力、ブラウザ context を作業ごとに分ける。これらとローカル設定・秘密は Git 管理外とする。

本番の必須環境変数・鍵はゼロ。任意の公開設定 VITE_EMBED_URL は v1/ を含む末尾スラッシュ付き HTTPS URL（例 https://embed.example.com/v1/）。トップと高さの自動調整画面の子ページに使用する。localhost は開発配信にのみ許可する。秘密をクライアント、ログ、履歴、テスト成果物に入れない。

# 0002 単一パッケージの開発環境

## Status

Accepted（構成決定。依存の固定・実行検証は実装時）

## Context

仕様第2章の npm と Vanilla TypeScript を守り、3ページと SDK で契約を共有する。依存や品質規約を分散させない。

## Decision

[環境表](../development.md)の版を初期候補とする。mise から npm scripts を呼び出し、直接依存は完全版指定、推移依存は package-lock.json で固定する。本番の npm 依存は原則ゼロ。Node.js は開発・検証・ビルド限定。

独立した tsc、型情報付き Oxlint、Oxfmt、Vitest と V8 coverage、Playwright を採用する。Markdown と共通 JSON は dprint、TypeScript・JavaScript・HTML・CSS・package.json は Oxfmt で整形する。npm が生成する package-lock.json は整形しない。テスト可能な自作ロジックは未 import のファイルも含め行・文・関数・分岐それぞれ100%を必須にする。計測範囲と例外は[検証方針](../testing.md)に従う。

## Alternatives

独立配布する複数パッケージがないため pnpm workspace、Turbo は不要。UI は標準 DOM と CSS で実現し、React や Vue を加えない。整形対象の重複を防ぐため、各ツールに担当ファイルだけを渡す。

## Consequences

バンドルと型検査を別工程で維持する。Playwright のエンジン検証に加え、実製品ブラウザでの確認が必要になる。

## 検証・再評価

別 checkout でインストール、正常・違反例、整形の冪等性、生成差分、実ブラウザを検証する。更新時は公式の変更履歴、Node サポート、peer 依存、設定スキーマ、診断の変更を照合して再実行する。

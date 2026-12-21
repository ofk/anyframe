# 0012 公開画面の言語

## Status

Accepted（[0008](0008-navigation.md) のラベルと見出しを更新）

## Context

コード生成から埋め込み先の代替表示まで、利用者向けの案内を英語で統一する。

## Decision

| ナビ        | パス          | 見出し                  |
| ----------- | ------------- | ----------------------- |
| Generator   | `./`          | Create an embed         |
| Services    | `./services/` | Supported services      |
| Auto-resize | `./resize/`   | Test automatic resizing |

3画面と v1 の文書言語を en とし、読み上げ名、通知、入力エラーも英語にする。サービス名は README と同じ正式表記を使い、日本語の固有名詞も維持する。外部コンテンツの言語指定は UI と独立し、lang が省略されたときは引き続きブラウザの言語を使う。

## Alternatives

言語ごとのページや動的切り替えは設けない。

## Consequences

日英の README で同じ英語の操作名を案内する。開発文書とテスト名には日本語を使う。ID と既存のリンクは維持する。

## 検証と再評価条件

英語の見出し、リンク、エラー、320px 幅、検索、埋め込み先の表示を確認する。複数言語の UI が必要になったときに再評価する。

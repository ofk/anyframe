# 0020 公開 GitHub ファイルの表示

## Status

Accepted（[0005](0005-embeds.md) のうち GitHub ファイルの扱いを変更）

## Context

[Zenn の GitHub 埋め込み](https://zenn.dev/zenn/articles/markdown-guide#github)と同じ行選択とレイアウトを、静的配信と既存の通知契約のまま提供する。

## Decision

github.com の公開 blob URL のみを受け付け、raw.githubusercontent.com に資格情報なしで直接アクセスする。クエリを転送せず、行番号は端末内で処理する。UTF-8 を最大 1 MiB まで読み、画像やバイナリは元ファイルへのリンクで代替する。コードを実行せず、短い既知言語の色分けに highlight.js、マークに Octicons を使う。

## Alternatives

GitHub REST API の認証、独自サーバー、Zenn の配信物への依存を避ける。Gist は従来の公式スクリプトを維持する。

## Consequences

行指定でも元ファイルを取得する。ブランチやタグは更新され得る。固定したい場合はコミットを指定する。スラッシュを含む参照名では先頭区切りまでを見出しの参照名とする。長文や未知の言語は単色で表示する。

## 検証と再評価条件

公開例と狭幅での表示、行指定、危険な文字列、上限、テーマ、通信失敗と高さを検証する。配信元の CORS や Zenn の表示変更時に再評価する。

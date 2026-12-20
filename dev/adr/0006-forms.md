# 0006 公開フォームの送信権限

## Status

Accepted

## Context

Google フォームへの回答には外側の iframe の sandbox に allow-forms が必要になる。ほかのサービスにこの権限は不要である。

## Decision

[公式埋め込み](0005-embeds.md)の方針に従い、docs.google.com の公開回答用 URL のみを対象にする。共通の URL 判定で Google フォームと認識した場合だけ、生成 HTML、自動調整コード、プレビュー、デモの外枠に allow-forms を加える。埋め込み先には embedded=true だけを指定し、事前入力や追跡パラメータは転送しない。anyframe 自身の CSP は form-action 'none' を維持する。

## Alternatives

全サービスでのフォーム許可、短縮リンクの追跡、編集用 ID からの回答用 ID の推測は行わない。

## Consequences

手動で設置する場合には Google フォームの外枠に送信権限が必要になる。フォームの公開設定や回答制限は提供元に従う。回答は Google フォーム内で扱う。

## 検証・再評価

実フォームでは表示だけを確認し、回答操作は外部に送信しない模擬フォームで検証する。権限を要するサービスの追加時に再評価する。

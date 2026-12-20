# 0011 GitHub Pages への配信

## Status

Accepted

## Context

ofk/anyframe の公開元は GitHub Actions に設定済み。公開用ブランチの手動更新を省き、検査した静的ファイルを配信する。

## Decision

main への push と main からの手動実行でビルドする。依存は lock ファイルで固定し、lint、単体テスト、型検査、ビルドと配信物検査の成功後に dist だけを渡す。ビルドは読み取り権限で行い、Pages と OIDC の書き込み権限は github-pages 環境の配信ジョブに限定する。

## Alternatives

生成物のブランチ管理や外部ホスティングへの転送は行わない。別 origin が必要な配置は引き続きセルフホストできる。

## Consequences

公開 URL は https://ofk.github.io/anyframe/ となる。同一ホストの別パスは origin を共有するため、認証が必要なアプリと分離する。正式な製品リリース宣言とは別に扱う。

## 検証と再評価条件

公開後は Actions の結果、公開パスと MIME、別 origin での通知を確認する。復旧には修正コミットを main に反映し、同じ検査を通す。配信元や権限を変更する場合は再検討する。

# 公開手順

TSVエディターの公開先は GitHub Pages だけです。GAS版は2026-12-26で終了しました。`gas/` は記録として残し、更新しません（`gas/index.html` は古いままです）。

1. `index.html` を直す。
2. `node tests/run_all.js` と、変更に応じた画面テスト（`python tests/〇〇_ui_test.py`）を実行する。
3. `main` にコミットする。
4. `powershell -ExecutionPolicy Bypass -File .\publish.ps1` を実行する。

公開スクリプトは、公開するファイルがコミット済みかを確かめてからGitHubへ通常pushし、公開ページの中身が手元と一致したときだけ成功とします。途中で止まったら、表示された理由を直して同じコマンドをもう一度実行してください。`-VerifyOnly` を付けると、公開せずに照合だけします。

認証は既存の `git` と `gh` を使います。認証情報をリポジトリに置かないでください。

Duet版（Claude上の自分用）は、この `index.html` から別に組み立てます。本体の動きを直すときは、必ずこちらを先に直します。

`tools/bug_report_autofix.py`（GAS版の不具合報告から自動で直す仕組み）は、GAS版の終了により使いません。

# 席種カラー照合・色の決まり（部品）

- seatcolor.js … 元の色の表と判定
- color_ui.js / color_ui.css … 画面と、表への注記
- embed.py … `python3 embed.py 元のindex.html 新しいファイル.html`。もう入っているファイルなら中身だけ入れ替える。元のファイルは変えない

足した決まりはブラウザの localStorage `tsvEditor.seatColorRules` に残る（決まりだけ。表の中身は入れない）。外との通信は無い。

#!/usr/bin/env python3
"""配布HTML版に「席種カラー照合・色の決まり」を入れる。
使い方: python3 embed.py 元のindex.html 新しいファイル.html  （元のファイルは変えない。もう入っているファイルには入れ直す）"""
import sys, re, os
here = os.path.dirname(os.path.abspath(__file__)); rd = lambda n: open(os.path.join(here, n), encoding="utf-8").read()
src, dst = sys.argv[1], sys.argv[2]; s = open(src, encoding="utf-8", newline="").read(); assert os.path.abspath(src) != os.path.abspath(dst)
core, ui, css = rd("seatcolor.js"), rd("color_ui.js"), rd("color_ui.css"); assert "</script" not in core + ui
B = lambda n, x: "/* SC:%s:START */\n%s\n/* SC:%s:END */" % (n, x.rstrip("\n"), n)
if "SC:CORE:START" in s:   # 入れ直し
    for n, x in (("CORE", core), ("UI", ui), ("CSS", css)):
        s, k = re.subn(r"/\* SC:%s:START \*/.*?/\* SC:%s:END \*/" % (n, n), lambda m: B(n, x), s, flags=re.S); assert k == 1, n
else:
    def rep(a, b, n=1):
        global s
        assert s.count(a) == n, (s.count(a), a[:80]); s = s.replace(a, b)
    i = s.index("</style>"); j = s.index("</head>"); i = s.rindex("</style>", 0, j); s = s[:i] + B("CSS", css) + "\n" + s[i:]
    i = s.index("    <script>\n", s.index("<body>")); s = s[:i] + "    <script>\n" + B("CORE", core) + "\n    </script>\n" + s[i:]
    i = s.rindex("  </body>"); s = s[:i] + "    <script>\n" + B("UI", ui) + "\n    </script>\n" + s[i:]
    K = '"bikoHtmlCheck"]'; KN = '"bikoHtmlCheck", "seatColorCheck"]'
    rep('"btn-seatmaster-check": ["colorView", "gateView", "parkingCheck", "singleDayCheck", "boxCheck", "kanaCheck", ' + K, '"btn-seatmaster-check": ["colorView", "gateView", "parkingCheck", "singleDayCheck", "boxCheck", "kanaCheck", ' + KN)
    rep('toggleInspectGroup(["colorView", "gateView", "parkingCheck", "singleDayCheck", "boxCheck", "kanaCheck", ' + K, 'toggleInspectGroup(["colorView", "gateView", "parkingCheck", "singleDayCheck", "boxCheck", "kanaCheck", ' + KN)
    rep('"bikoHtmlCheck", "sejWordLenCheck", "ikkatsuCheck"]', '"bikoHtmlCheck", "seatColorCheck", "sejWordLenCheck", "ikkatsuCheck"]', 2)
    rep('bikoHtmlCheck: "備考HTML変換",', 'bikoHtmlCheck: "備考HTML変換", seatColorCheck: "席種カラー照合",')
    rep('<label><input type="checkbox" data-flag="bikoHtmlCheck"> 備考HTML変換</label>', '<label><input type="checkbox" data-flag="bikoHtmlCheck"> 備考HTML変換</label>\n                <label><input type="checkbox" data-flag="seatColorCheck"> 席種カラー照合</label>')
    rep("・カナ検査・備考HTML変換&#10;", "・カナ検査・備考HTML変換・席種カラー照合&#10;")
    rep('        singleDayCheck: false,', '        seatColorCheck: false, // 表示カラーコードを席種ごとの色の表と照らす（判定は seatcolor.js）\n        singleDayCheck: false,')
    rep("           state.kanaCheck, state.bikoHtmlCheck,", "           state.kanaCheck, state.bikoHtmlCheck, state.seatColorCheck,")
    rep('        if (key === "bikoHtmlCheck") {\n', '        if (key === "seatColorCheck") {\n          const why = window.SeatColorUI && window.SeatColorUI.reason();\n          if (why) return why;\n        }\n        if (key === "bikoHtmlCheck") {\n')
    rep('if (k !== "colorView" && k !== "bikoHtmlCheck" && k !== "sejWordLenCheck") needAutoFit = true;', 'if (k !== "colorView" && k !== "bikoHtmlCheck" && k !== "seatColorCheck" && k !== "sejWordLenCheck") needAutoFit = true;')
    rep('if (on && key !== "colorView" && key !== "bikoHtmlCheck" && key !== "sejWordLenCheck")', 'if (on && key !== "colorView" && key !== "bikoHtmlCheck" && key !== "seatColorCheck" && key !== "sejWordLenCheck")')
    rep('        if (skipped.length) msg += `（スキップ: ${skipped.join("・")}）`;\n        setStatus(msg);', '        if (skipped.length) msg += `（スキップ: ${skipped.join("・")}）`;\n        if (keys.includes("seatColorCheck") && state.seatColorCheck) msg += ` / ${window.SeatColorUI.summary()}`;\n        setStatus(msg);')
    rep('        setStatus(`${INSPECT_FLAG_LABELS[key] || key}: ${on ? "ON" : "OFF"}`);', '        setStatus(key === "seatColorCheck" && on ? window.SeatColorUI.summary() : `${INSPECT_FLAG_LABELS[key] || key}: ${on ? "ON" : "OFF"}`);')
    rep('        const colorColIdx = state.colorView ?', '        const _sc = state.seatColorCheck && window.SeatColorUI ? window.SeatColorUI.prepare() : null; // 席種カラー照合\n        const colorColIdx = state.colorView ?')
    rep('            // ゲート名表示: gate_stage_typ1 の番号にゲート名を併記', '            // 席種カラー照合: 表の色と違う（✗）／決まりがまだ無い（未反映）\n            if (_sc && j === _sc.col && _sc.map.has(i)) displayVal = window.SeatColorUI.note(cls, displayVal, _sc.map.get(i));\n            // ゲート名表示: gate_stage_typ1 の番号にゲート名を併記')
    a = '            <button class="rb-btn" id="btn-ikkatsu-check"'
    rep(a, '            <button class="rb-btn" id="btn-seat-color" title="席種ごとの表示カラーコードの表と照らします&#10;合わない行の一覧・色の決まりの追加や変更・書き出しと読み込み" aria-label="席種カラーの照合と色の決まり">\n              <span class="rb-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3.5" y="4" width="5" height="4.5" fill="#ff6600" stroke="none"></rect><rect x="3.5" y="10" width="5" height="4.5" fill="#32CD32" stroke="none"></rect><rect x="3.5" y="16" width="5" height="4.5" fill="#0088a2" stroke="none"></rect><path d="M11.5 6.2h9M11.5 12.2h9M11.5 18.2h9"></path></svg></span>\n              <span>席種カラー&#10;照合・設定</span>\n            </button>\n' + a)
open(dst, "w", encoding="utf-8", newline="").write(s); print(dst, len(s.encode()))

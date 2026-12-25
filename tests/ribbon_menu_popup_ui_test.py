"""上の帯の▾メニューが全部見えて押せること、別タブが開けたときに「ブロックされました」と出ないこと（架空データ）。
実行: python tests/ribbon_menu_popup_ui_test.py"""
from pathlib import Path
from playwright.sync_api import sync_playwright

INDEX = Path(__file__).resolve().parents[1] / "index.html"
SEEN = """() => { const d = document.querySelector('.rb-dropdown.open');
  return [...d.querySelectorAll('label')].map(x => { const q = x.getBoundingClientRect();
    return x.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)); }); }"""


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        errors = []
        for width in (1366, 1024, 390):
            page = b.new_page(viewport={"width": width, "height": 768})
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(INDEX.as_uri())
            page.wait_for_load_state("networkidle")
            pane = page.evaluate("() => { const e = document.getElementById('rb-pane-ticket'); return [e.scrollHeight, e.clientHeight]; }")
            assert pane[0] <= pane[1] + 1, f"{width}px: 上の帯に縦のスクロールが出ます {pane}"
            carets = page.locator("#rb-pane-ticket .rb-caret")
            for i in range(carets.count()):
                carets.nth(i).click()
                page.wait_for_timeout(250)
                seen = page.evaluate(SEEN)
                assert seen and all(seen), f"{width}px: ▾{i + 1}つ目のメニューに隠れた項目があります {seen}"
                box = page.locator(".rb-dropdown.open input[data-flag]").last
                box.evaluate("e => e.addEventListener('change', () => { window.__got = (window.__got || 0) + 1; })")
                box.click()
                assert page.evaluate("() => window.__got") == i + 1, f"{width}px: メニューの項目が押せません"
                page.mouse.click(width - 5, 700)
                assert page.locator(".rb-dropdown.open").count() == 0, "外を押しても閉じません"
            print(f"[OK] {width}px: ▾メニューが全部見えて押せる")
            page.close()

        for blocked in (False, True):
            page = b.new_page(viewport={"width": 1366, "height": 768})
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(INDEX.as_uri())
            page.wait_for_load_state("networkidle")
            page.locator("#file-input").set_input_files({"name": "ikkatsu_test.tsv", "mimeType": "text/tab-separated-values",
                "buffer": "試合コード\t席種エリアコード\t席種エリア管理名\t座席指定不可フラグ\nKAKU26\tS00001S1\t架空席\t指定可\n".encode()})
            page.wait_for_function("() => (state.data || []).length === 1")
            if blocked:
                page.evaluate("() => { window.open = () => null; }")
            for call in ("exportIkkatsuCheckHtml([0], false)", "exportSejHtml([0], false)"):
                page.evaluate("() => { state.sejMaster = state.sejMaster || { byCode: {}, byName: {} }; }")
                if blocked:
                    page.evaluate("() => { " + call + " }")
                else:
                    with page.expect_popup() as pop:
                        page.evaluate("() => { " + call + " }")
                    assert pop.value.evaluate("() => window.opener") is None, "開いたタブから元の画面を触れます"
                said = page.evaluate("() => document.body.innerText.includes('ポップアップがブロックされました')")
                assert said == blocked, f"{call}: ブロック={blocked} なのに表示が合いません"
            print(f"[OK] 別タブを{'止められた' if blocked else '開けた'}ときの表示が合っている")
            page.close()
        assert errors == [], errors
        b.close()


if __name__ == "__main__":
    main()

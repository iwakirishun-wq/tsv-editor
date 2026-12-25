"""「料金表から作る」「料金表に反映」が前に出ていないタブを読んでも、開いている表の中身が入れ替わらない（架空データ）。
実行: python tests/other_tab_read_ui_test.py"""
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from ug_matrix_excel_like_e2e import INDEX, build_tsv, wait

ROUTE = "販売経路マスタID\t選択カテゴリ\t販売価格区分\t会員ランク区分\t法人ランク区分\t販売経路区分\n1\t一般\t一般\t\t\t自社WEB"
NOW = "() => JSON.stringify([state.activeTab, state.fileName, state.headers, state.data])"
OTHER = "() => [state.tabs[0].fileName, state.tabs[0]._rawText]"


def main():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        route, price = Path(tmp) / "route_test.tsv", Path(tmp) / "price_test.tsv"
        route.write_bytes(ROUTE.encode("utf-8"))
        price.write_bytes(build_tsv().encode("utf-8"))
        b = p.chromium.launch(headless=True)
        page = b.new_page(viewport={"width": 1366, "height": 768})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(INDEX.as_uri())
        page.wait_for_load_state("networkidle")
        for f, n in ((route, 1), (price, 7)):
            page.locator("#file-input").set_input_files(str(f))
            wait(f"() => (state.data || []).length === {n}", page)
        before, other = page.evaluate(NOW), page.evaluate(OTHER)

        page.evaluate("() => window.ChecksUI.act('make')")
        page.wait_for_selector(".rk-dlg", state="visible")
        page.evaluate("() => [...document.querySelectorAll('.rk-dlg button')].find(b => /貼|コピー/.test(b.textContent)).click()")
        wait("() => document.querySelector('.rk-dlg').innerText.includes('販売経路マスタ 1行')", page, what="別のタブの販売経路マスタを読む")
        assert page.evaluate(NOW) == before, "「料金表から作る」で、開いている表が入れ替わりました"
        assert page.evaluate(OTHER) == other, "読んだだけのタブの中身が変わりました"
        print("[OK] 「料金表から作る」が別のタブを読んでも、開いている表はそのまま")

        got = page.evaluate("() => { const x = peekTab(state.tabs[0]); return [x.headers.length, x.data] }")
        assert got == [6, [["1", "一般", "一般", "", "", "自社WEB"]]], got
        assert page.evaluate(NOW) == before
        page.evaluate("() => { switchTab(0); }")
        wait("() => state.data.length === 1", page)
        got = page.evaluate("() => { const x = peekTab(state.tabs[1]); return x.data.length }")
        assert got == 7 and page.evaluate("() => state.data.length") == 1
        page.evaluate("() => { switchTab(1); }")
        wait("() => state.data.length === 7", page)
        assert page.evaluate(NOW) == before, "タブを行き来すると中身が変わりました"
        print("[OK] タブを行き来しても、どちらの中身もそのまま")

        assert not errors, errors
        b.close()
        print("[SUCCESS] ほかのタブの読み取りテスト合格")


if __name__ == "__main__":
    main()

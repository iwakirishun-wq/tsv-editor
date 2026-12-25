"""価格チェック表はいつも別タブに出て、別タブの編集が元のエディタに入る。「機能」と上のボタンに同じものを2つ出さない（架空データ）。
実行: python tests/price_check_tab_ui_test.py"""
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from ug_matrix_excel_like_e2e import INDEX, build_tsv, wait

MASTER = """() => { state.sejMaster = { fileName: "dummy.tsv", byCode: {
  "TEST27011": { rsve_unrsve_kbn: "1", seattype_stock_control_typ: "1", box_seat_flg: "0", disp_abb: "A1", seat_type_area_disp_nm: "TEST_A1観戦券" },
  "TEST27012": { rsve_unrsve_kbn: "1", seattype_stock_control_typ: "1", box_seat_flg: "0", disp_abb: "A2", seat_type_area_disp_nm: "TEST_A2観戦券" },
  "TEST27021": { rsve_unrsve_kbn: "1", seattype_stock_control_typ: "1", box_seat_flg: "0", disp_abb: "B1", seat_type_area_disp_nm: "TEST_B1観戦券" } } }; }"""
OUT = """() => _buildPriceCheckHtml(state.data.map((_, i) => i), false, { normal: false, seatmx: false, matrix: true, ug: false }, null)"""


def main():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        f = Path(tmp) / "tab_test.tsv"
        f.write_bytes(build_tsv().encode("utf-8"))
        b = p.chromium.launch(headless=True)
        page = b.new_page(viewport={"width": 1366, "height": 768})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(INDEX.as_uri())
        page.wait_for_load_state("networkidle")
        page.locator("#file-input").set_input_files(str(f))
        wait("() => (state.data || []).length === 7", page)
        page.evaluate(MASTER)

        with page.expect_popup() as pop:
            page.evaluate(OUT)
        w = pop.value
        w.on("pageerror", lambda e: errors.append(str(e)))
        assert page.locator("#pc-inapp").count() == 0, "アプリ内の枠が出ています"
        w.locator("label.mxe-toggle").click()
        w.wait_for_function("() => document.body.classList.contains('mx-editing')")
        print("[OK] 別タブに出て、編集モードに入れる")

        w.locator("table.mx td.mxc").first.dblclick()
        inp = w.locator(".mxe-panel .mxe-row input[name='adv']").first
        inp.fill("4321")
        w.keyboard.press("Enter")
        wait("() => state.data.some(r => r[21] === '4321')", page, what="別タブの編集が元の表に入る")
        assert page.evaluate("() => state.tabs[state.activeTab].isDirty !== false")
        print("[OK] 別タブで直した値が、元のエディタの表に入る")
        w.keyboard.press("Escape")
        w.keyboard.press("Control+z")
        wait("() => !state.data.some(r => r[21] === '4321')", page, what="別タブの元に戻す")
        print("[OK] 別タブの「元に戻す」も効く")

        # 未反映のまま閉じようとすると確認が出る
        w.locator("table.mx td.mxc").first.dblclick()
        w.locator(".mxe-panel .mxe-row input[name='adv']").first.fill("4600")
        seen = []
        w.on("dialog", lambda d: (seen.append(d.type), d.accept()))
        w.close(run_before_unload=True)
        for _ in range(50):
            if w.is_closed():
                break
            page.wait_for_timeout(100)
        assert seen == ["beforeunload"], f"未反映の確認が出ていません: {seen}"
        assert not page.evaluate("() => state.data.some(r => r[21] === '4600')")
        print("[OK] 未反映の入力があるまま閉じると、確認が出る")

        # 2回続けて出しても、どちらも別タブ。別タブを止められたときは、この画面に出る
        with page.expect_popup() as pop:
            page.evaluate(OUT)
        assert page.evaluate("() => { const o = window.open; window.open = () => null; try { (" + OUT + ")(); } finally { window.open = o; } return !!document.querySelector('#pc-inapp iframe'); }")
        page.evaluate("() => document.getElementById('pc-inapp').remove()")
        print("[OK] 別タブを開けないときは、画面の中に出る")

        # 「機能」: 料金表から作る・TSV差分比較はここだけ。上のボタンにあるものは出さない
        page.click("#btn-apps")
        acts = page.evaluate("() => [...document.querySelectorAll('.app[data-sact]')].map(x => x.dataset.sact.slice(4))")
        for k in ("diff", "make", "fill", "ug", "gate"):
            assert k in acts, (k, acts)
        for k in ("master", "sej", "ikkatsu", "colors", "bk", "about"):
            assert k not in acts, (k, acts)
        assert page.locator("#btn-compare, #btn-ryokin").count() == 0
        for i in ("btn-seatmaster-check", "btn-sej-check", "btn-ikkatsu-check", "btn-seat-color", "btn-tempsave", "btn-manual"):
            assert page.locator("#" + i).count() == 1, i
        page.click('[data-sact="act:make"]')
        page.locator(".rk-dlg").wait_for(state="visible")
        print("[OK] 「機能」の中身と、料金表から作るの入口")
        assert not errors, errors
        b.close()
    print("すべて合格")


if __name__ == "__main__":
    main()

// ===== 席種カラー照合と「色の決まり」（配布HTML版の画面） =====
// 判定と元の表は seatcolor.js。ここは画面と、表への注記だけ。
// 外とは通信しない。残すのは色の決まりだけで、このブラウザの localStorage に置く（開いたファイルの中身は入れない）。
(function () {
  "use strict";
  var SC = window.SeatColor, KEY = "tsvEditor.seatColorRules", rules = null, rv = 0, memo = null, V = null, prev = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function load() { if (rules) return rules; var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { d = null; } return (rules = SC.clean(d)); }
  function copy() { return JSON.parse(JSON.stringify(load())); }
  function save(d, msg) {
    rules = SC.clean(d); rv++; var ok = false; try { localStorage.setItem(KEY, JSON.stringify(rules)); ok = localStorage.getItem(KEY) === JSON.stringify(rules); } catch (e) { ok = false; }
    if (state.seatColorCheck) redraw(); say(ok ? msg : msg + "（このブラウザでは残せません。「書き出す」でファイルに残してください）");
  }
  function can() { return !!(state.headers && state.headers.length && SC.canCheck(state.headers)); }
  function run() {   // 同じ中身なら使い回す
    if (!can()) return null;
    if (memo && memo.v === _dataVersion && memo.r === rv && memo.d === state.data && memo.h === state.headers && memo.n === state.data.length) return memo.o;
    var o = SC.run(state.headers, state.data, load()), m = new Map(); o.items.forEach(function (x) { m.set(x.ri, x); }); o.map = m;
    memo = { v: _dataVersion, r: rv, d: state.data, h: state.headers, n: state.data.length, o: o }; return o;
  }
  function redraw() { if (typeof resetRowHeights === "function") resetRowHeights(); state.forceRender = true; renderBody(); }
  function summary() { var o = run(); return o ? "席種カラー: ✕ " + o.ng + "・未反映 " + o.un + "・✓ " + o.ok + (o.old ? "（前の年の公演 " + o.old + "行は見ていません）" : "") : "席種カラー: この表では照らせません"; }

  // ---- 表への注記（本体の描画から呼ばれる） ----
  window.SeatColorUI = {
    prepare: function () { var o = state.seatColorCheck ? run() : null; return o ? { col: o.C.color, map: o.map } : null; },
    note: function (cls, html, x) {
      if (x.kind === "ng") { cls.push("cell-ng"); return html + '<br><span class="sc-note ng" title="' + esc(x.why) + '">✗ ' + esc(x.want) + "</span>"; }
      return html + '<br><span class="sc-note" title="' + esc(x.why) + '">？ 未反映</span>';
    },
    reason: function () { return can() ? null : "対象列(席種エリアコード/席種エリア管理名/表示カラーコード)がありません"; },
    summary: summary, open: open
  };

  // ---- 画面 ----
  var ov = document.createElement("div"); ov.id = "sc-overlay"; ov.className = "modal-overlay sc-overlay"; ov.hidden = true;
  ov.innerHTML = '<div class="modal-dialog sc-dlg" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sc-ttl"><div class="sc-head"><button type="button" class="ic" data-sc="back" aria-label="戻る" hidden>←</button><h2 id="sc-ttl">席種カラー</h2><button type="button" class="ic" data-sc="help" aria-label="使い方" title="使い方">?</button><button type="button" class="ic" data-sc="close" aria-label="閉じる">✕</button></div><div class="sc-tabs" role="group" aria-label="切り替え"></div><div class="sc-body"></div></div>';
  document.body.appendChild(ov);
  var ttl = ov.querySelector("h2"), tabs = ov.querySelector(".sc-tabs"), body = ov.querySelector(".sc-body"), back = ov.querySelector("[data-sc=back]");
  function q(s) { return ov.querySelector(s); }
  function say(m) { var e = q(".sc-msg"); if (e && !ov.hidden) e.textContent = m; setStatus(m); }
  function open(tab) { prev = document.activeElement; var o = run(); V = { tab: tab || (o ? "res" : "m"), form: null, n: 200 }; ov.hidden = false; draw(); q("[data-sc=close]").focus(); }
  function close() { ov.hidden = true; V = null; if (prev && prev.focus) try { prev.focus(); } catch (e) {} }
  function sw(c) { return '<i class="sc-sw" style="background:' + (SC.okColor(c) ? c : "repeating-linear-gradient(45deg,#fff 0 4px,#ccc 4px 6px)") + '"></i>'; }
  function draw() {
    var f = V.form; back.hidden = !f; tabs.hidden = !!f; tabs.style.display = f ? "none" : "";
    tabs.innerHTML = [["res", "照合結果"]].concat(SC.SETS.map(function (s) { return [s.id, s.name]; })).map(function (x) { return '<button type="button" data-sc="tab" data-v="' + x[0] + '" class="' + (V.tab === x[0] ? "on" : "") + '" aria-pressed="' + (V.tab === x[0]) + '">' + esc(x[1]) + "</button>"; }).join("");
    ttl.textContent = f ? (f.kind === "in" ? "色の決まりを読み込む" : f.kind === "reset" ? "元の表に戻す" : f.kind === "help" ? "使い方" : f.cur ? "色の決まりを直す" : "色の決まりを足す") : "席種カラー";
    if (f) { drawForm(f); keepFocus(); return; } if (V.tab === "res") drawRes(); else drawList(); body.scrollTop = V.top || 0; V.top = 0; keepFocus();
  }
  function keepFocus() { if (!ov.contains(document.activeElement)) q(".sc-dlg").focus({ preventScroll: true }); }   // 描き直しで押したボタンが消えても Esc が効くように
  var MSG = '<div class="sc-msg" role="status"></div>';
  function drawRes() {
    var o = run(); if (!o) { body.innerHTML = MSG + "<p>席種エリアマスタを開くと、表示カラーコードを照らします。</p>"; return; }
    var ng = o.items.filter(function (x) { return x.kind === "ng"; }), un = new Map(); o.items.forEach(function (x) { if (x.kind !== "un") return; var k = x.up ? "up" : x.set + "|" + x.seat + "|" + String(x.color).toLowerCase(), g = un.get(k); if (!g) un.set(k, g = { x: x, n: 0 }); g.n++; });
    V.un = Array.from(un.values());
    body.innerHTML = '<div class="sc-row"><span class="sc-tag rd">✕ 直す所 ' + o.ng + '</span><span class="sc-tag gy">？ 未反映 ' + o.un + '</span><span class="sc-tag">✓ 合っている ' + o.ok + "</span>" + (o.old ? '<span class="sc-dim">前の年の公演 ' + o.old + "行は見ていません</span>" : "") + "</div>" +
      '<div class="sc-row"><label><input type="checkbox" id="sc-on"' + (state.seatColorCheck ? " checked" : "") + "> 表に印を出す</label></div>" + MSG +
      (ng.length ? "<b>✕ 直す所</b>" + '<div class="sc-list">' + ng.slice(0, V.n).map(function (x) { return '<div class="sc-un"><button type="button" class="sc-it" data-sc="jump" data-ri="' + x.ri + '"><span class="nm">' + (x.ri + 1) + "行目 " + esc(x.seat) + "<small>" + esc(x.why) + '</small></span><span class="cc">' + esc(x.color || "空欄") + " → " + esc(x.want) + "</span>" + sw(x.want) + '</button><button type="button" data-sc="fix" data-ri="' + x.ri + '">直す</button></div>'; }).join("") + "</div>" + (ng.length > V.n ? '<div class="sc-row"><button type="button" data-sc="more">残り ' + (ng.length - V.n) + "件を表示</button></div>" : "") : "<p>✓ 直す所はありません</p>") +
      (V.un.length ? '<div style="margin-top:14px"><b>？ 未反映</b> <span class="sc-dim">色の決まりがまだ無い席種</span></div><div class="sc-list">' + V.un.slice(0, 300).map(function (g, i) { var x = g.x; return '<div class="sc-un"><button type="button" class="sc-it" data-sc="jump" data-ri="' + x.ri + '">' + sw(SC.normColor(x.color)) + '<span class="nm">' + esc(x.up ? "アップグレード券" : x.seat) + "<small>" + (x.up ? "" : esc(x.color || "空欄") + "・") + g.n + "行</small></span></button>" + (x.up ? "" : '<button type="button" data-sc="add" data-i="' + i + '" aria-label="' + esc(x.seat) + 'の色の決まりを足す">＋</button>') + "</div>"; }).join("") + "</div>" : "");
    q("#sc-on").addEventListener("change", function () { setInspectFlag("seatColorCheck", this.checked); });
  }
  function drawList() {
    var d = load(), s = SC.SETS.filter(function (x) { return x.id === V.tab; })[0], L = SC.list(d, true).filter(function (r) { return r.set === s.id; }), ch = d.add.length + Object.keys(d.edit).length + d.del.length + Object.keys(d.yr).length;
    body.innerHTML = '<div class="sc-row"><button type="button" class="pri" data-sc="new">＋ 足す</button><label class="sc-yr" title="席種エリアコードの年。前の年の公演は照らしません">20<input id="sc-yr" inputmode="numeric" maxlength="2" value="' + SC.yrOf(d, s.id) + '" aria-label="何年の公演から照らすか（下2けた）">年の公演から</label><span class="sc-dim">元の表 ' + esc(s.since) + "</span></div>" + MSG +
      '<div class="sc-list">' + L.map(function (r) { return '<button type="button" class="sc-it' + (r.off ? " off" : "") + '" data-sc="edit" data-id="' + esc(r.id) + '">' + sw(r.color) + '<span class="nm">' + esc(r.name) + (r.memo ? "<small>" + esc(r.memo) + "</small>" : "") + "</span>" + (r.off ? '<span class="sc-tag gy">使わない</span>' : r.mine ? '<span class="sc-tag">' + (r.mine === "add" ? "足した" : "直した") + "</span>" : "") + '<span class="cc">' + esc(r.color) + "<small>" + esc(r.cname) + "</small></span></button>"; }).join("") + "</div>" +
      '<div class="sc-row"><button type="button" data-sc="out">書き出す</button><button type="button" data-sc="in">読み込む</button>' + (ch ? '<button type="button" data-sc="reset">元の表に戻す</button>' : "") + "</div>";
    q("#sc-yr").addEventListener("change", function () { var y = +this.value.normalize("NFKC"), d2 = copy(); if (!(y >= 20 && y <= 99)) { this.value = SC.yrOf(d2, s.id); say("年は下2けたで入れてください（例 27）"); return; } if (y === s.yr) delete d2.yr[s.id]; else d2.yr[s.id] = y; save(d2, "20" + y + "年の公演から照らします"); });
  }
  function drawForm(f) {
    if (f.kind === "help") { body.innerHTML = "<p>席種エリアマスタの「表示カラーコード」を、席種ごとの色の表と照らします。</p><ul><li>✕：表の色と違う</li><li>？ 未反映：色の決まりがまだ無い席種（間違いとは数えません）</li></ul><p>席種の名前に「言葉」が入っている行に当てはめ、いちばん長く合う決まりを使います。足した・直した決まりはこのブラウザに残ります。ほかの人やほかの端末へは「書き出す」「読み込む」で渡せます。</p>"; return; }
    if (f.kind === "reset") { body.innerHTML = '<p>足した・直した決まりを消して、最初の表に戻します。</p><div class="sc-row"><button type="button" class="pri" data-sc="reset2">戻す</button><button type="button" data-sc="back">やめる</button></div>'; return; }
    if (f.kind === "in") {
      body.innerHTML = '<textarea id="sc-t" rows="8" placeholder="Excelの表を貼り付け（席種・カラーコード・色の名前・メモ）"></textarea><p class="sc-dim">「' + esc(SC.SETS.filter(function (s) { return s.id === V.tab; })[0].name) + "」に入ります。書き出したファイルは種類ごとに入ります</p>" + MSG + '<div class="sc-row"><button type="button" class="pri" data-sc="in2">読み込む</button><button type="button" data-sc="file">ファイルを選ぶ</button><input type="file" id="sc-f" accept=".tsv,.txt,.csv,text/plain" hidden></div>';
      q("#sc-f").addEventListener("change", function () { var x = this.files[0]; this.value = ""; if (!x) return; if (x.size > 500000) { say("大きすぎます"); return; } x.arrayBuffer().then(function (b) { var u = new Uint8Array(b), t; if (u[0] === 0xff && u[1] === 0xfe) t = new TextDecoder("utf-16le").decode(u); else try { t = new TextDecoder("utf-8", { fatal: true }).decode(u); } catch (e) { t = new TextDecoder("shift_jis").decode(u); } if (q("#sc-t")) { q("#sc-t").value = t.replace(/^\uFEFF/, ""); act.in2(); } }); });
      q("#sc-t").focus(); return;
    }
    var v = f.v, cur = f.cur;
    body.innerHTML = '<label class="f"><span>種類</span><select id="sc-s"' + (cur ? " disabled" : "") + ">" + SC.SETS.map(function (s) { return '<option value="' + s.id + '"' + (s.id === v.set ? " selected" : "") + ">" + esc(s.name) + "</option>"; }).join("") + '</select></label><label class="f"><span>席種</span><input id="sc-n" value="' + esc(v.name) + '" placeholder="例 V2席" autocomplete="off"></label><div class="sc-two"><label class="f"><span>カラーコード</span><input id="sc-c" value="' + esc(v.color) + '" placeholder="#FFFF00" autocomplete="off" spellcheck="false"></label><input type="color" id="sc-p" aria-label="色を選ぶ" value="' + (SC.okColor(v.color) ? v.color.toLowerCase() : "#ffffff") + '"><label class="f"><span>色の名前</span><input id="sc-m" value="' + esc(v.cname) + '" placeholder="きいろ" autocomplete="off"></label></div><label class="f"><span>メモ</span><input id="sc-o" value="' + esc(v.memo) + '" autocomplete="off"></label><details' + (cur && cur.words ? " open" : "") + '><summary>名前にある言葉</summary><label class="f"><input id="sc-w" value="' + esc(v.words) + '" autocomplete="off" aria-label="名前にある言葉"></label><p class="sc-dim">空なら席種の名前で探します。「/」でどれか、「+」で両方。例 V2+車いす</p></details>' + MSG +
      '<div class="sc-row"><button type="button" class="pri" data-sc="ok">決定</button>' + (cur ? cur.mine === "add" ? '<button type="button" data-sc="del">消す</button>' : '<button type="button" data-sc="off">' + (cur.off ? "使う" : "使わない") + "</button>" + (cur.mine === "edit" ? '<button type="button" data-sc="orig">元に戻す</button>' : "") : "") + "</div>";
    q("#sc-p").addEventListener("input", function () { q("#sc-c").value = this.value.toUpperCase(); hit(); }); ["n", "c", "w", "s"].forEach(function (k) { q("#sc-" + k).addEventListener("input", hit); }); hit(); (cur ? q("#sc-c") : v.name ? q("#sc-m") : q("#sc-n")).focus();
  }
  function val() { return { set: q("#sc-s").value, name: q("#sc-n").value, color: q("#sc-c").value, cname: q("#sc-m").value, words: q("#sc-w").value, memo: q("#sc-o").value }; }
  function make() { var r = SC.cleanRule(val()), d = copy(), cur = V.form.cur; if (!r) return null; if (cur) SC.setRule(d, cur.id, r); else { r.id = "u" + Date.now().toString(36); d.add.unshift(r); } return { d: d, id: cur ? cur.id : r.id, r: r }; }
  function hit() {   // いま開いている表のどの行に当てはまるか
    var c = SC.normColor(q("#sc-c").value), m = q(".sc-msg"); if (SC.okColor(c)) q("#sc-p").value = c.toLowerCase(); m.textContent = ""; var x = make(); if (!x || !can()) return;
    var ci = SC.colsOf(state.headers).color, n = 0, names = {}; SC.run(state.headers, state.data.map(function (r) { r = r.slice(); r[ci] = "#fefefe"; return r; }), x.d).items.forEach(function (i) { if (i.rule && i.rule.id === x.id) { n++; names[i.seat] = 1; } });
    var k = Object.keys(names); m.textContent = n ? "開いている表の " + n + "行に当てはまる: " + k.slice(0, 3).join("、") + (k.length > 3 ? " ほか" : "") : "開いている表に当てはまる行はありません";
  }
  function toList(set, d, msg) { V.form = null; if (set && V.tab !== "res") V.tab = set; save(d, msg); draw(); say(msg); }
  var act = {
    close: close,
    back: function () { V.form = null; draw(); },
    help: function () { V.form = { kind: "help" }; draw(); },
    tab: function (b) { V.tab = b.getAttribute("data-v"); V.n = 200; draw(); },
    more: function () { V.n += 300; V.top = body.scrollTop; draw(); },
    jump: function (b) { var ri = +b.getAttribute("data-ri"), c = SC.colsOf(state.headers).color, vr = getVisibleRows(); if (!vr._direct && vr._indices.indexOf(ri) < 0) { say((ri + 1) + "行目は絞り込みで隠れています"); return; } close(); moveTo(ri, c); state.forceRender = true; renderBody(); scrollToCell(ri, c); setStatus((ri + 1) + "行目へ移動しました"); },
    fix: function (b) { var ri = +b.getAttribute("data-ri"), o = run(), x = o && o.map.get(ri); if (!x || x.kind !== "ng") return; saveUndo(); state.data[ri][o.C.color] = x.want; markDirty(); if (typeof resetRowHeights === "function") resetRowHeights(); state.forceRender = true; renderBody(); V.top = body.scrollTop; draw(); say((ri + 1) + "行目を " + x.want + " に直しました（Ctrl+Z で戻せます）"); },
    add: function (b) { var x = V.un[+b.getAttribute("data-i")].x; V.form = { v: { set: x.set, name: x.seat.replace(/\s*(観戦券|観覧券|駐車場|駐車券|利用券).*$/, ""), color: SC.normColor(x.color), cname: "", words: "", memo: "" } }; draw(); },
    "new": function () { V.form = { v: { set: V.tab, name: "", color: "", cname: "", words: "", memo: "" } }; draw(); },
    edit: function (b) { var id = b.getAttribute("data-id"), r = SC.list(load(), true).filter(function (x) { return x.id === id; })[0]; if (r) { V.form = { cur: r, v: r }; draw(); } },
    ok: function () { var v = val(), x = make(); if (!x) { say(!v.name.trim() ? "席種を入れてください" : "カラーコードは #と6けたで入れてください（例 #FFFF00）"); q(v.name.trim() ? "#sc-c" : "#sc-n").focus(); return; } if (!V.form.cur && SC.list(load()).some(function (r) { return r.set === x.r.set && SC.nk(r.name) === SC.nk(x.r.name); })) { say("同じ名前の席種がもうあります。一覧から直してください"); return; } toList(x.r.set, x.d, V.form.cur ? "色の決まりを直しました" : "色の決まりを足しました"); },
    del: function () { var d = copy(), id = V.form.cur.id; d.add = d.add.filter(function (r) { return r.id !== id; }); toList("", d, "消しました"); },
    off: function () { var d = copy(), c = V.form.cur, i = d.del.indexOf(c.id); if (i < 0) d.del.push(c.id); else d.del.splice(i, 1); toList("", d, "「" + c.name + "」を" + (i < 0 ? "使わないようにしました" : "使います")); },
    orig: function () { var d = copy(); delete d.edit[V.form.cur.id]; toList("", d, "元に戻しました"); },
    reset: function () { V.form = { kind: "reset" }; draw(); },
    reset2: function () { toList("", null, "最初の表に戻しました"); },
    out: function () { var t = new Date(), n = function (x) { return String(x).padStart(2, "0"); }; _downloadBlob("\uFEFF" + SC.toTsv(load()), "席種カラーの決まり_" + t.getFullYear() + n(t.getMonth() + 1) + n(t.getDate()) + ".tsv"); say("書き出しました"); },
    "in": function () { V.form = { kind: "in" }; draw(); },
    file: function () { q("#sc-f").click(); },
    in2: function () { var r = SC.fromText(q("#sc-t").value, V.tab, load()), s = r.st; if (!s.add && !s.edit && !s.same) { say("読める行がありません。席種とカラーコードの列が要ります"); return; } toList("", r.d, "足した " + s.add + "・直した " + s.edit + "・同じ " + s.same + (s.bad.length ? "・読めない行 " + s.bad.slice(0, 5).join("、") : "")); }
  };
  ov.addEventListener("click", function (e) { if (e.target === ov) { if (V.form) act.back(); else close(); return; } var b = e.target.closest("[data-sc]"); if (b && act[b.getAttribute("data-sc")]) act[b.getAttribute("data-sc")](b); });
  ov.addEventListener("keydown", function (e) {
    e.stopPropagation(); if (e.isComposing) return;
    if (e.key === "Escape") { e.preventDefault(); if (V.form) act.back(); else close(); return; }
    if (e.key === "Enter" && e.target.tagName === "INPUT" && V.form && V.form.v) { e.preventDefault(); act.ok(); return; }
    if (e.key === "Tab") { var L = Array.prototype.filter.call(ov.querySelectorAll("button,input,select,textarea,summary"), function (x) { return !x.disabled && x.offsetParent !== null; }), a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  ["paste", "copy", "cut", "contextmenu"].forEach(function (n) { ov.addEventListener(n, function (e) { e.stopPropagation(); }); });
  document.getElementById("btn-seat-color").addEventListener("click", function () { open(); });
})();

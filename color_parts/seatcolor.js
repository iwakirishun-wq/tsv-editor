/* 席種カラー: 席種エリアマスタの「表示カラーコード」を、席種ごとの決まりの表と照らす。
   判定だけの部品（通信なし・画面の部品なし）。
   決まりの表: SHUN 2026-12-24（もてぎ 202512〜／鈴鹿 202610〜／鈴鹿の駐車券 202608〜）、2026-12-26（もてぎの駐車券。名前ではなくゲート用公演種別１の番号で決まる） */
(function (root) {
  "use strict";
  // 種類ごとの表。yr = 何年の公演から見るか（席種エリアコードの年。前の公演は色の決まりが違うので見ない）
  // by:"gate" の種類は、席種の名前ではなく「ゲート用公演種別１」の番号で当てる（「名前にある言葉」の所に番号を入れる）
  // 1行 = [id, 席種, カラーコード, 色の名前, 名前にある言葉, メモ]。言葉は / で「どれか」、+ で「両方」。空なら席種の名前から作る
  var SETS = [
    { id: "m", name: "もてぎ", since: "202512〜", yr: 26, rows: [
      ["m01", "16-23 ZERO円パス", "#165E83", "あいいろ", "16-23", ""],
      ["m02", "MRM観戦券(自由席)", "#000000", "くろ", "自由席", ""],
      ["m03", "MRM S席", "#FF0000", "あか", "", ""],
      ["m04", "MRM EX/PR/VIPスイート", "#008000", "みどり", "エグゼクティブスイート/EXスイート/プライベートスイート/PRスイート/Pスイート/VIPスイート", ""],
      ["m05", "MRM VIPテラスプレミアム", "#ADFF2F", "きみどり", "", ""],
      ["m06", "MRM グランデッキ", "#FF69B4", "ピンク", "", ""],
      ["m07", "T5（ターンファイブ）デッキ", "#84a2d4", "あおふじいろ", "T5/ターンファイブ", ""],
      ["m08", "MRM ビクトリーコーナーデッキ", "#8B4513", "こげちゃいろ", "ビクトリーコーナーデッキ/VCD", ""],
      ["m09", "MRM 1コーナーペアシート", "#8A2BE2", "うすむらさき", "", ""],
      ["m10", "MRM 1コーナーテラススカイデッキ", "#8A2BE2", "うすむらさき", "1コーナーテラススカイデッキ/1CTスカイデッキ", ""],
      ["m11", "MRM ビクトリーコーナーテラス/プレミアム", "#993366", "あかむらさき", "ビクトリーコーナーテラス/VCT", ""],
      ["m12", "MRM ビクトリーコーナーテラス(指定席券)", "#00A497", "あおみどり", "ビクトリーコーナーテラス+指定席/VCT+指定席", ""],
      ["m13", "MRM SORAサイト、わんちゃん", "#00BFFF", "みずいろ", "SORAサイト/わんちゃん", ""],
      ["m14", "パドックパス", "#808000", "オリーブ", "", ""],
      ["m15", "ピットウォーク", "#00FFFF", "シアン", "", ""],
      ["m16", "MRM V席/プレミアムA席", "#9400D3", "むらさき", "V/プレミアムA席", ""],
      ["m17", "MRM A席", "#ff6600", "オレンジ", "", ""],
      ["m18", "MRM B席", "#FFFF00", "きいろ", "", ""],
      ["m19", "MRM G席", "#000080", "こんいろ", "", ""],
      ["m20", "MRM Z席", "#FF00FF", "マゼンタ", "", ""],
      ["m21", "MRM V字コーナー席", "#D70035", "カーマイン", "V字コーナー/VC", ""],
      ["m22", "グリッドウォーク", "#165E83", "あいいろ", "", ""],
      ["m23", "激感エリア", "#0000FF", "あお", "", ""]
    ] },
    { id: "mp", name: "もてぎの駐車券", since: "202512〜", yr: 26, by: "gate", rows: [
      ["mp01", "北ゲート", "#32CD32", "ライム", "13", "ゲート用公演種別 13"],
      ["mp02", "南ゲート", "#FF6600", "オレンジ", "14", "ゲート用公演種別 14"],
      ["mp03", "南・北どちらも", "#E6E6E6", "国鉄白色", "6", "ゲート用公演種別 6"]
    ] },
    { id: "s", name: "鈴鹿", since: "202610〜", yr: 27, rows: [
      ["s01", "HCT観戦券(自由席)", "#000000", "くろ", "自由席", ""],
      ["s02", "HCT V2席", "#FFFF00", "きいろ", "", ""],
      ["s03", "HCT V2車いす", "#FFD700", "ゴールド", "V2+車いす", ""],
      ["s04", "HCT V1席", "#FF0000", "あか", "", ""],
      ["s05", "HCT Q2席", "#FF69B4", "ピンク", "", ""],
      ["s06", "HCT Q1席", "#808000", "オリーブ", "", ""],
      ["s07", "HCT A席", "#ff6600", "オレンジ", "", ""],
      ["s08", "HCT B席", "#008000", "みどり", "", ""],
      ["s09", "HCT R席", "#000080", "こんいろ", "", ""],
      ["s10", "HCT S席", "#ADFF2F", "きみどり", "", ""],
      ["s11", "HCT S-BOX", "#84a2d4", "あおふじいろ", "", ""],
      ["s12", "HCT R-BOX", "#00BFFF", "みずいろ", "", ""],
      ["s13", "HCT GRAN VIEW", "#00A497", "あおみどり", "GRAN VIEW/グランビュー", ""],
      ["s14", "HCT パノラマルーム", "#0000FF", "あお", "", ""],
      ["s15", "HCT パノラマテラス", "#a0d8ef", "そらいろ", "", ""],
      ["s16", "HCT ホスピタリティラウンジ・テラス", "#8A2BE2", "うすむらさき", "ホスピタリティラウンジ/ホスピタリティテラス", ""],
      ["s17", "HCT VIPスイート", "#9400D3", "むらさき", "", ""],
      ["s18", "パドックパス", "#A40298", "さつまいも", "", ""],
      ["s19", "ピットウォーク", "#00ff00", "ライムグリーン", "", ""],
      ["s20", "グリッドウォーク", "#B3424A", "えんじ", "", ""],
      ["s21", "HCT C席", "#f4a460", "サンディブラウン", "", "26/10/15 F1時に見づらいためベージュから変更"],
      ["s22", "HCT D席", "#98514B", "あずきいろ", "", ""],
      ["s23", "HCT E席", "#32CD32", "ライム", "", ""],
      ["s24", "HCT G席", "#F8B400", "やまぶきいろ", "", ""],
      ["s25", "HCT H席", "#F08080", "しゅいろ", "", ""],
      ["s26", "HCT I席", "#8B4513", "こげちゃいろ", "", ""],
      ["s27", "HCT M席", "#FF00FF", "マゼンタ", "", ""],
      ["s28", "HCT O席", "#00FFFF", "シアン", "", ""],
      ["s29", "HCT P席", "#D70035", "カーマイン", "", ""],
      ["s30", "HCT 西エリア", "#696969", "グレー", "", ""],
      ["s31", "HCT 金曜日券", "#A9A9A9", "はいいろ", "", ""],
      ["s32", "HCT 木曜日券", "#d3d3d3", "ライトグレー", "", ""],
      ["s33", "HCT パドッククラブ", "#0000FF", "あお", "パドッククラブ/Paddock Club", "2027F1 パノラマルーム未使用のため、同じ色を使用"],
      ["s34", "HCT Ferris Wheel Lounge", "#00A497", "あおみどり", "Ferris Wheel Lounge/FWラウンジ", "2027F1 グランビュー未使用のため、同じ色を使用"]
    ] },
    { id: "p", name: "鈴鹿の駐車券", since: "202608〜", yr: 27, rows: [
      ["p01", "正面駐車場 P1", "#E4780C", "みかん", "P1", ""],
      ["p02", "正面駐車場 P3", "#0088a2", "国鉄水色", "P3", ""],
      ["p03", "正面駐車場 P4", "#0088a2", "国鉄水色", "P4", ""],
      ["p04", "正面駐車場 P5", "#0088a2", "国鉄水色", "P5", ""],
      ["p05", "正面駐車場 P6(舗装・未舗装)", "#0088a2", "国鉄水色", "P6", ""],
      ["p06", "正面駐車場 P7(舗装・未舗装)", "#0088a2", "国鉄水色", "P7", ""],
      ["p07", "正面駐車場 P8", "#0088a2", "国鉄水色", "P8", ""],
      ["p08", "正面駐車場 P9", "#0088a2", "国鉄水色", "P9", ""],
      ["p09", "正面駐車場 P10", "#e6e6e6", "国鉄白色", "P10", "外部のため、色違う"],
      ["p10", "南コース(コース・ガレージ・ピットレーン)", "#e6e6e6", "国鉄白色", "南コース", ""],
      ["p11", "STEC", "#32CD32", "キウィ", "STEC/交通教育センター", ""],
      ["p12", "SpoonBASE", "#e5171f", "トマト", "", ""]
    ] }
  ];

  // ---------- 名前をそろえる ----------
  function nk(s) {
    return String(s == null ? "" : s).normalize("NFKC").toUpperCase()
      .replace(/[\u3041-\u3096]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0x60); })
      .replace(/車椅子|車イス/g, "車イス").replace(/[‐‑–—−]/g, "-").replace(/\s+/g, " ").trim();
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  // マスタの名前 → 照らすための形。「F1_V2-1観戦券[T0]」の前の大会名と [ ] を外し、（○○限定）は席種ではないので外す
  function nameForm(raw) {
    var s = nk(raw).replace(/【[^】]*】/g, "").replace(/\[[^\]]*\]/g, " "), m = s.match(/^[^_]{1,20}_(.+)$/); if (m) s = m[1];
    s = s.replace(/\([^()]*限定[^()]*\)/g, "").trim();
    var v = String(raw == null ? "" : raw).normalize("NFKC").replace(/【[^】]*】/g, "").replace(/\[[^\]]*\]/g, " ").trim(), m2 = v.match(/^[^_]{1,20}_(.+)$/); if (m2) v = m2[1];
    v = v.replace(/\([^()]*限定[^()]*\)/g, "").replace(/\s+/g, " ").trim();   // 画面に出す名前（ひらがななどは元のまま）
    return { up: /→/.test(s), show: v, full: s, out: s.replace(/\([^()]*\)/g, " ").trim(), tight: s.replace(/ /g, "") };
  }
  // 決まりの席種名 → 言葉（HCT・MRM と「席・観戦券」を外す。「A/B」「A、B」は どれか）
  function keysFrom(name) {
    return String(name || "").normalize("NFKC").replace(/^\s*(HCT|MRM)\s*/i, "").split(/[\/、]/).map(function (x) {
      return x.replace(/(指定席)?(観戦券|観覧券)$/, "").trim();
    }).filter(Boolean).join("/");
  }
  var CODE = /^[A-Z]{1,2}\d{0,2}$/;   // A・V2・VC・P10 のような席番号の形
  function compile(words) {
    return String(words || "").split("/").map(function (w) {
      return w.split("+").map(function (p) {
        var k = nk(p), c = k.replace(/(指定)?席$/, "");
        if (CODE.test(c)) return { n: c.length, re: new RegExp("(?:^|[^A-Z0-9・]|[^A-Z0-9]・)" + esc(c) + (/\d$/.test(c) ? "(?![0-9A-Z])" : "\\d{0,2}(?![0-9A-Z])") + "(?!-?BOX)(?!タイプ|プラン)(?!(?:-\\d+)?・[A-Z])") };
        k = k.replace(/ /g, ""); return k ? { n: k.length, w: k } : null;
      }).filter(Boolean);
    }).filter(function (a) { return a.length; });
  }
  function hitWord(tight, w) {   // 「ピットウォーク付」「〜なし」は、その席種ではない
    for (var i = tight.indexOf(w); i >= 0; i = tight.indexOf(w, i + 1)) if (!/^(付|ツキ|ナシ)/.test(tight.slice(i + w.length))) return true;
    return false;
  }
  function score(alts, f) {
    var best = 0, cheer = /応援席/.test(f.out);
    alts.forEach(function (ps) {
      var n = 0; for (var i = 0; i < ps.length; i++) { var p = ps[i]; if (p.re ? p.re.test(f.out) || (cheer && p.re.test(f.full)) : hitWord(f.tight, p.w)) n += p.n; else return; }
      if (n > best) best = n;
    });
    return best;
  }

  // 大会ごとに色が分かれることのある言葉。決まりの側にこの言葉が無いのに色が違うときは、間違いと言い切らず「未反映」にする
  var SPECIAL = ["16-23", "カメラマン", "指定区画"];
  function special(f, rule) { var w = nk(rule.words + "/" + rule.name).replace(/ /g, ""); return SPECIAL.filter(function (x) { return f.tight.indexOf(x) >= 0 && w.indexOf(x) < 0; })[0] || ""; }

  // ---------- 決まり（元の表＋本人が足した・直した分） ----------
  // 直した分だけを d に持つ: { v:1, add:[行], edit:{id:行}, del:[id], yr:{種類:年} }。元の表が新しくなっても、本人の分はそのまま重なる
  function empty() { return { v: 1, add: [], edit: {}, del: [], yr: {} }; }
  function okColor(c) { return /^#[0-9a-f]{6}$/i.test(c); }
  function normColor(c) { c = String(c == null ? "" : c).normalize("NFKC").trim(); if (/^[0-9a-f]{6}$/i.test(c)) c = "#" + c; return c; }
  function str(x, n) { return String(x == null ? "" : x).replace(/[\t\r\n]+/g, " ").trim().slice(0, n); }
  function cleanRule(r) {
    if (!r || typeof r !== "object") return null; var c = normColor(r.color), nm = str(r.name, 80);
    if (!nm || !okColor(c) || !SETS.some(function (s) { return s.id === r.set; })) return null;
    return { id: str(r.id, 40), set: r.set, name: nm, color: c, cname: str(r.cname, 30), words: str(r.words, 200), memo: str(r.memo, 120) };
  }
  function clean(d) {   // 保存・読み込みの中身を確かめてから使う
    var o = empty(); if (!d || typeof d !== "object") return o;
    (Array.isArray(d.add) ? d.add : []).slice(0, 500).forEach(function (r, i) { r = cleanRule(r); if (r) { if (!/^u/.test(r.id)) r.id = "u" + i + "_" + r.set; o.add.push(r); } });
    Object.keys(d.edit && typeof d.edit === "object" ? d.edit : {}).forEach(function (k) { var r = cleanRule(d.edit[k]); if (r && base(k)) { r.id = k; o.edit[k] = r; } });
    (Array.isArray(d.del) ? d.del : []).forEach(function (k) { if (base(k)) o.del.push(String(k)); });
    SETS.forEach(function (s) { var y = d.yr && Number(d.yr[s.id]); if (y >= 20 && y <= 99 && y !== s.yr) o.yr[s.id] = y; });
    return o;
  }
  function base(id) { var f = null; SETS.forEach(function (s) { s.rows.forEach(function (r) { if (r[0] === id) f = { id: r[0], set: s.id, name: r[1], color: r[2], cname: r[3], words: r[4], memo: r[5] }; }); }); return f; }
  function list(d, all) {   // いま使う決まり。all=true なら使わない（外した）行も off 付きで
    d = d || empty(); var o = [];
    SETS.forEach(function (s) {
      d.add.forEach(function (r) { if (r.set === s.id) o.push(Object.assign({}, r, { mine: "add" })); });
      s.rows.forEach(function (x) { var off = d.del.indexOf(x[0]) !== -1; if (off && !all) return; var b = d.edit[x[0]] || base(x[0]); o.push(Object.assign({}, b, { mine: d.edit[x[0]] ? "edit" : "", off: off })); });
    });
    return o;
  }
  function byGate(set) { return SETS.some(function (s) { return s.id === set && s.by === "gate"; }); }
  function gateNo(v) { var m = nk(v).match(/^\d+/); return m ? String(+m[0]) : ""; }   // 「14」「14：もてぎ駐車券(南)」→ 14
  function gatesOf(r) { return (nk(r.words || r.name).match(/\d+/g) || []).map(function (x) { return String(+x); }); }
  // 番号 → その番号の決まり（本人が足した・直した分が先）。番号で決まる種類だけ
  function gateRules(d, set) { var o = {}; list(d).forEach(function (r) { if (r.set === set) gatesOf(r).forEach(function (n) { if (!o[n]) o[n] = r; }); }); return o; }
  function yrOf(d, set) { var s = SETS.filter(function (x) { return x.id === set; })[0]; return (d && d.yr && d.yr[set]) || s.yr; }

  // ---------- 照らす ----------
  function colsOf(headers) {
    var h = headers.map(function (x) { return String(x == null ? "" : x).normalize("NFKC").trim(); }), ix = function () { for (var i = 0; i < arguments.length; i++) { var k = h.indexOf(arguments[i]); if (k >= 0) return k; } return -1; };
    return { code: ix("席種エリアコード", "seat_type_area_cd"), nm: ix("席種エリア管理名", "seat_type_area_control_nm"), nm2: ix("席種エリア表示名", "seat_type_area_disp_nm"), abb: ix("表示略称", "disp_abb"), grp: ix("グループ名", "grp_nm"), park: ix("駐車券フラグ"), color: ix("表示カラーコード", "disp_color_cd"), gate: ix("ゲート用公演種別1", "gate_stage_typ1"), valid: ix("有効無効フラグ", "valid_flg") };
  }
  function canCheck(headers) { var C = colsOf(headers); return C.color >= 0 && (C.nm >= 0 || C.nm2 >= 0) && C.code >= 0; }
  function cell(r, i) { return i < 0 || r[i] == null ? "" : String(r[i]).trim(); }
  function rowInfo(r, C) {
    var code = nk(cell(r, C.code)), grp = nk(cell(r, C.grp)), m = code.match(/^[A-Z0-9]{5}([EOPUD])(\d{2})\d{3,}$/), y = m ? +m[2] : 0;
    if (!y) { var g = grp.match(/(?:_|\()(2\d)(?=\D|$)/) || grp.match(/\D(2\d)$/); if (g) y = +g[1]; }
    var ven = /^鈴鹿/.test(grp) ? "s" : /^モテギ/.test(grp) ? "m" : /^S/.test(code) ? "s" : /^M/.test(code) ? "m" : "", park = /^(駐車券|1)$/.test(nk(cell(r, C.park))) || !!(m && m[1] === "P");
    return { ven: ven, park: park, yr: y, up: !!(m && m[1] === "U"), set: ven === "s" ? (park ? "p" : "s") : ven === "m" ? (park ? "mp" : "m") : "" };
  }
  function run(headers, rows, d, opt) {
    opt = opt || {}; d = d || empty(); var C = colsOf(headers), GR = gateRules(d, "mp"), rules = list(d).filter(function (r) { return !byGate(r.set); }).map(function (r) { return { r: r, alts: compile(r.words || keysFrom(r.name)) }; }), memo = {};
    var res = { C: C, items: [], seen: 0, ok: 0, ng: 0, un: 0, old: 0, inv: 0, out: 0 }, info = rows.map(function (r) { return rowInfo(r, C); }), anyYr = info.some(function (x) { return x.yr; });
    rows.forEach(function (r, ri) {
      if (!cell(r, C.code) && !cell(r, C.nm) && !cell(r, C.nm2)) return;
      if (!opt.inv && C.valid >= 0 && /^(無効|0)$/.test(cell(r, C.valid))) { res.inv++; return; }
      var x = info[ri], raw = cell(r, C.nm) || cell(r, C.nm2), col = cell(r, C.color);
      if (!x.ven || (x.set === "mp" && C.gate < 0)) { res.out++; return; }   // 会場が分からない行・種別の列が無い表のもてぎの駐車券
      if (!opt.old && anyYr && x.yr < yrOf(d, x.set)) { res.old++; return; }
      res.seen++;
      var gt = x.set === "mp" ? cell(r, C.gate) : "", k = x.set + "\u0001" + raw + "\u0001" + gt, hit = memo[k];
      if (!hit) {
        var f = nameForm(raw); hit = memo[k] = { f: f, rule: null, why: "決まりがまだ無い席種" };
        if (x.up || f.up) hit.why = "アップグレード券は色の表に無い";
        else if (x.set === "mp") {   // 番号で決まる
          var g = gateNo(gt); hit.rule = GR[g] || null; hit.gate = g;
          if (!hit.rule) hit.why = g ? "ゲート用公演種別 " + g + " の決まりがまだ無い" : "ゲート用公演種別１が" + (gt ? "番号ではない" : "空欄");
        } else {
          var best = 0, top = []; rules.forEach(function (q) { if (q.r.set !== x.set) return; var n = score(q.alts, f); if (n && n > best) { best = n; top = [q.r]; } else if (n && n === best) top.push(q.r); });
          var mine = top.filter(function (q) { return q.mine === "add"; }); if (mine.length) top = mine;   // 同じくらい合うときは、本人が足した決まりを使う
          if (top.length && top.every(function (q) { return q.color.toLowerCase() === top[0].color.toLowerCase(); })) hit.rule = top[0];
          else if (top.length) hit.why = "決まりが2つ当てはまる: " + top.slice(0, 2).map(function (q) { return q.name; }).join("、");
        }
      }
      var it = { ri: ri, set: x.set, nm: raw, seat: hit.f.show || hit.f.full, color: col, rule: hit.rule, up: x.up || hit.f.up };
      if (x.set === "mp") it.gate = hit.gate || "";
      if (!hit.rule) { it.kind = "un"; it.why = hit.why; res.un++; res.items.push(it); return; }
      if (normColor(col).toLowerCase() === hit.rule.color.toLowerCase()) { res.ok++; return; }
      // もてぎの2輪は、片方のゲートだけでも種別6のままでよい。色は6の色か、向き（13・14）の色（2026-12-23 SHUN）
      if (x.set === "mp" && hit.gate === "6" && /2輪/.test(nk(raw)) && ["13", "14"].some(function (n) { return GR[n] && GR[n].color.toLowerCase() === normColor(col).toLowerCase(); })) { res.ok++; return; }
      var sp = x.set === "mp" ? "" : special(hit.f, hit.rule); if (sp) { it.kind = "un"; it.rule = null; it.why = "「" + sp + "」の決まりがまだ無い（" + hit.rule.name + " なら " + hit.rule.color + "）"; res.un++; res.items.push(it); return; }
      it.kind = "ng"; it.want = hit.rule.color; it.why = (x.set === "mp" ? "種別 " + hit.gate + "（" + hit.rule.name + "）" : hit.rule.name) + " は " + hit.rule.color + (hit.rule.cname ? "（" + hit.rule.cname + "）" : ""); res.ng++; res.items.push(it);
    });
    return res;
  }

  // ---------- 書き出し・読み込み（TSV） ----------
  var HEAD = ["種類", "席種", "カラーコード", "色の名前", "名前にある言葉", "メモ", "年から", "使う"];
  function setByName(n) { n = nk(n).replace(/ /g, ""); return SETS.filter(function (s) { return nk(s.name) === n || nk(s.id) === n; })[0] || null; }
  function toTsv(d) {
    return [HEAD.join("\t")].concat(list(d, true).map(function (r) { var s = SETS.filter(function (x) { return x.id === r.set; })[0]; return [s.name, r.name, r.color, r.cname, r.words, r.memo, "20" + yrOf(d, r.set), r.off ? "使わない" : ""].join("\t"); })).join("\r\n") + "\r\n";
  }
  // 書き出したTSV、または「席種／カラーコード／色の名前／メモ」の貼り付け（set = その時に選んでいる種類）。今の決まり d に重ねた結果を返す
  function fromText(text, set, d) {
    d = clean(JSON.parse(JSON.stringify(d || empty()))); var L = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).map(function (l) { return l.split("\t"); }), full = L.length && nk(L[0][0]) === "種類", st = { add: 0, edit: 0, same: 0, bad: [] };
    L.forEach(function (c, i) {
      if (full && i === 0) return; if (c.every(function (x) { return !x.trim(); })) return;
      var s = full ? setByName(c[0]) : { id: set }, o = full ? c.slice(1) : c, col = normColor(o[1]);
      if (!full && !okColor(col)) { if (/#/.test(o.join("")) || (o[0] || "").trim() && !/^席種/.test(nk(o[0]))) st.bad.push(i + 1); return; }   // 見出し（席種 202512~）は飛ばす
      var r = cleanRule({ set: s && s.id, name: o[0], color: col, cname: o[2], words: full ? o[3] : "", memo: full ? o[4] : o[3] }); if (!r) { st.bad.push(i + 1); return; }
      if (full && /^(20)?\d{2}$/.test(nk(o[5]))) { var y = +nk(o[5]).slice(-2), b0 = SETS.filter(function (x) { return x.id === r.set; })[0]; if (y === b0.yr) delete d.yr[r.set]; else d.yr[r.set] = y; }
      var off = full && /使ワナイ/.test(nk(o[6])), key = nk(r.name).replace(/ /g, ""), cur = list(d, true).filter(function (x) { return x.set === r.set && nk(x.name).replace(/ /g, "") === key; })[0];
      if (!cur) { r.id = "u" + Date.now().toString(36) + i; d.add.unshift(r); st.add++; return; }
      if (!full) { r.words = cur.words; if (!r.memo) r.memo = cur.memo; if (!r.cname) r.cname = cur.cname; }
      var di = d.del.indexOf(cur.id), same = ["color", "cname", "words", "memo"].every(function (k) { return k === "color" ? cur[k].toLowerCase() === r[k].toLowerCase() : cur[k] === r[k]; }) && (!full || off === !!cur.off);
      if (same) { st.same++; return; } st.edit++; setRule(d, cur.id, r); if (full && cur.mine !== "add") { if (off && di < 0) d.del.push(cur.id); if (!off && di >= 0) d.del.splice(di, 1); }
    });
    return { d: d, st: st, full: !!full };
  }
  function setRule(d, id, r) {   // 1行を直す。元の表と同じに戻ったら、直した印を消す
    r = cleanRule(Object.assign({}, r, { id: id })); if (!r) return false; var b = base(id);
    if (!b) { d.add = d.add.map(function (x) { return x.id === id ? r : x; }); return true; }
    if (["name", "color", "cname", "words", "memo", "set"].every(function (k) { return b[k] === r[k]; })) delete d.edit[id]; else d.edit[id] = r;
    return true;
  }
  // 「未反映」から決まりを足すときの、はじめの中身
  function seed(x) {
    var o = { set: x.set, name: x.seat.replace(/\s*(観戦券|観覧券|駐車場|駐車券|利用券).*$/, ""), color: normColor(x.color), cname: "", words: "", memo: "" };
    if (byGate(x.set)) { o.name = x.gate ? "種別 " + x.gate : ""; o.words = x.gate || ""; } return o;
  }
  root.SeatColor = { SETS: SETS, byGate: byGate, gateRules: gateRules, seed: seed, empty: empty, clean: clean, cleanRule: cleanRule, list: list, base: base, yrOf: yrOf, keysFrom: keysFrom, nameForm: nameForm, normColor: normColor, okColor: okColor, colsOf: colsOf, canCheck: canCheck, run: run, toTsv: toTsv, fromText: fromText, setRule: setRule, nk: nk };
})(typeof window !== "undefined" ? window : globalThis);

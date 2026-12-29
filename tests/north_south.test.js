/**
 * 条件の色分け（もし〜なら、この色）の判定。架空の行だけで確かめる。
 * 実行: node tests/north_south.test.js
 */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").replace(/\r\n/g, "\n");
const w = {};
const gs = html.lastIndexOf("(function (root) {", html.indexOf("var GATE = {")), end = '})(typeof window !== "undefined" ? window : globalThis);';
new Function("window", html.slice(gs, html.indexOf(end, gs) + end.length))(w);
const GC = w.GateCheck;
const H = ["席種エリアコード", "席種エリア管理名", "席種エリア表示名", "グループ名", "駐車券フラグ", "表示カラーコード", "備考", "ゲート用公演種別１", "席種グループ名1"];
const row = (memo, gate, color, o = {}) => [o.code || "MTESTP26001", o.nm || "架空駐車券", o.nm || "架空駐車券", "", o.park === undefined ? "駐車券" : o.park, color, memo, gate, o.grp1 || ""];
// 列ごとの結果を { 列名: [✓ か ✗, 正しい値] } にする
const P = (r, rules, colors) => {
  const c = GC.paint(GC.prepare(H, rules, colors), r); if (!c) return null;
  const o = {}; for (const k of Object.keys(c)) o[H[k]] = [c[k].want.length ? (c[k].bad ? "✗" : "✓") : "塗", c[k].want[0] || c[k].color]; return o;
};
const issues = (r, rules) => { const x = GC.run({ headers: H, rows: [r] }, { rules }).items[0]; return x ? x.fields.map((f) => [H[f.c], f.val, f.why]) : []; };
let n = 0; const t = (name, f) => { f(); n++; };

t("南北のそろった行は一致", () => {
  const o = P(row("南ゲートよりご入場ください", "14", "#FF6600"));
  assert.deepStrictEqual(o["ゲート用公演種別１"], ["✓", "14"]); assert.deepStrictEqual(o["表示カラーコード"], ["✓", "#ff6600"]);
  assert.deepStrictEqual(issues(row("北ゲートよりご入場ください", "13", "#32CD32")), []);
});
t("違う所に正しい値と、今までの注意書き", () => {
  assert.deepStrictEqual(issues(row("南ゲートより", "13", "#32CD32")), [["ゲート用公演種別１", "14", "備考の方が違うかも"], ["表示カラーコード", "#ff6600", "備考の方が違うかも"]]);
  assert.deepStrictEqual(issues(row("南ゲートより", "6", "#FF6600")), [["ゲート用公演種別１", "14", "6（場内）のままかも"]]);
  assert.deepStrictEqual(issues(row("北ゲートより", "13", "#FF6600")), [["表示カラーコード", "#32cd32", ""]]);
});
t("2輪は種別6のままでもよい（最初の決まり）", () => {
  const nm = "架空2輪駐車券";
  assert.deepStrictEqual(issues(row("南ゲートより", "6", "#E6E6E6", { nm })), []);
  assert.deepStrictEqual(issues(row("南ゲートより", "6", "#FF6600", { nm })), []);
  assert.deepStrictEqual(issues(row("南ゲートより", "14", "#E6E6E6", { nm })).map((x) => x.slice(0, 2)), [["表示カラーコード", "#ff6600"]]);
});
t("決まりを足すと、そのとおりに判定する（2輪は備考がどちらでも南）", () => {
  const rules = [{ name: "2輪は南", color: "#ff6600", when: [{ col: "席種名", op: "has", val: "２輪" }, { col: "備考のゲート", op: "is", val: "南、北、南北" }], then: [{ col: "ゲート用公演種別1", val: "14" }, { col: "表示カラーコード", val: "#FF6600" }] }].concat(GC.defaultRules());
  assert.deepStrictEqual(issues(row("北ゲートより", "14", "#FF6600", { nm: "架空2輪駐車券" }), rules), []);
  assert.deepStrictEqual(issues(row("北ゲートより", "13", "#32CD32", { nm: "架空2輪駐車券" }), rules).map((x) => x.slice(0, 2)), [["ゲート用公演種別１", "14"], ["表示カラーコード", "#ff6600"]]);
});
t("鈴鹿など、どの列の条件でも色を付けられる", () => {
  const rules = [{ name: "西", color: "#ff00ff", when: [{ col: "会場", op: "is", val: "鈴鹿" }, { col: "席種グループ名1", op: "has", val: "西" }], then: [{ col: "席種グループ名1", val: "" }] },
    { name: "全部", color: "#ffff00", when: [{ col: "席種名", op: "has", val: "VIP" }], then: [{ col: "行全体", val: "" }] }];
  assert.deepStrictEqual(P(row("", "", "#000000", { code: "STESTP27001", grp1: "西エリア" }), rules), { "席種グループ名1": ["塗", "#ff00ff"] });
  assert.strictEqual(P(row("", "", "#000000", { code: "MTESTP27001", grp1: "西エリア" }), rules), null);
  const o = P(row("", "", "#000000", { code: "STESTP27001", grp1: "西", nm: "架空VIP" }), rules);
  assert.strictEqual(Object.keys(o).length, H.length); assert.deepStrictEqual(o["席種グループ名1"], ["塗", "#ff00ff"], "列の決まりが行全体より先");
});
t("切った決まり・条件が空の決まり・無い列は使わない", () => {
  const when = [{ col: "会場", op: "is", val: "もてぎ" }], then = [{ col: "備考", val: "" }];
  const r = row("", "", "#000000");
  assert.strictEqual(P(r, [{ on: false, when, then, color: "#000000" }]), null);
  assert.strictEqual(P(r, [{ when: [], then, color: "#000000" }]), null);
  assert.strictEqual(P(r, [{ when: [{ col: "会場", op: "is", val: "" }], then, color: "#000000" }]), null);
  assert.strictEqual(P(r, [{ when: [{ col: "無い列", op: "empty", val: "" }], then, color: "#000000" }]), null);
  assert.strictEqual(P(r, [{ when, then: [{ col: "無い列", val: "1" }], color: "#000000" }]), null);
});
t("色の決まりで番号の色を変えると、最初の決まりも変わる", () => {
  const colors = { 14: { color: "#123456" } };
  assert.deepStrictEqual(P(row("南ゲートより", "14", "#123456"), undefined, colors)["表示カラーコード"], ["✓", "#123456"]);
});
t("南北の無い行・鈴鹿は最初の決まりの対象外", () => {
  assert.strictEqual(P(row("", "", "#000000", { park: "駐車券以外" })), null);
  assert.strictEqual(P(row("南ゲートより", "14", "#FF6600", { code: "STESTP27001" })), null);
});
console.log("north_south: " + n + "件 全て合格");

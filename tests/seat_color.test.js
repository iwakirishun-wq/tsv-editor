/**
 * 席種カラー照合（もてぎの駐車券は、ゲート用公演種別１の番号で色が決まる）。架空の行だけで確かめる。
 * 実行: node tests/seat_color.test.js
 */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").replace(/\r\n/g, "\n");
const w = {}; global.window = w;
const core = html.match(/\/\* SC:CORE:START \*\/([\s\S]*?)\/\* SC:CORE:END \*\//)[1]; new Function("window", core)(w);
const gs = html.lastIndexOf("(function (root) {", html.indexOf("var GATE = {")), end = '})(typeof window !== "undefined" ? window : globalThis);';
new Function("window", html.slice(gs, html.indexOf(end, gs) + end.length))(w);
const SC = w.SeatColor, GC = w.GateCheck;
assert.strictEqual(core.trim(), fs.readFileSync(path.join(__dirname, "..", "color_parts", "seatcolor.js"), "utf8").replace(/\r\n/g, "\n").trim(), "部品と本体が同じ中身");

const H = ["席種エリアコード", "席種エリア管理名", "席種エリア表示名", "グループ名", "備考", "駐車券フラグ", "表示カラーコード", "ゲート用公演種別１"];
const R = (code, nm, memo, park, color, gate) => [code, nm, nm, "", memo, park, color, gate];
const one = (row, d, h) => SC.run(h || H, [row], d);
let n = 0; const t = (name, f) => { f(); n++; };

t("北13・南14・どちらも6", () => {
  [["13", "#32CD32"], ["14", "#ff6600"], ["6", "#E6E6E6"], ["14：もてぎ駐車券(南)", "#FF6600"]].forEach(([g, c]) => assert.strictEqual(one(R("MTESTP26011", "架空駐車券", "", "1", c, g)).ok, 1, g));
  const o = one(R("MTESTP26011", "架空駐車券", "", "1", "#000000", "13")); assert.strictEqual(o.ng, 1); assert.strictEqual(o.items[0].want, "#32CD32");
});
t("名前に南北や席種の言葉があっても、番号で決まる", () => {
  const o = one(R("MTESTP26011", "架空_S席 南駐車券", "", "駐車券", "#FF6600", "13")); assert.strictEqual(o.items[0].want, "#32CD32"); assert.strictEqual(o.items[0].set, "mp");
});
t("駐車券以外のもてぎは、今までどおり名前で決まる", () => {
  assert.strictEqual(one(R("MTESTE26011", "架空_S席", "", "0", "#FF0000", "")).ok, 1);
  assert.strictEqual(one(R("MTESTE26011", "架空_S席", "", "0", "#FF0000", "13")).ok, 1);
});
t("鈴鹿の駐車券は変わらない", () => { const o = one(R("STESTP27011", "架空_P3駐車券", "", "1", "#0088a2", "5")); assert.strictEqual(o.ok, 1); });
t("決まりの無い番号・空欄は未反映。足す時の中身は番号入り", () => {
  const a = one(R("MTESTP26011", "架空場外駐車券", "", "1", "#E6E6E6", "27")); assert.strictEqual(a.un, 1);
  const s = SC.seed(a.items[0]); assert.deepStrictEqual([s.set, s.words, s.color], ["mp", "27", "#E6E6E6"]);
  const d = SC.clean({ add: [Object.assign({ id: "u1" }, s)] }); assert.strictEqual(one(R("MTESTP26011", "架空場外駐車券", "", "1", "#E6E6E6", "27"), d).ok, 1);
  assert.strictEqual(one(R("MTESTP26011", "架空駐車券", "", "1", "#E6E6E6", "")).un, 1);
  const H2 = H.slice(0, 7); assert.strictEqual(one(R("MTESTP26011", "架空駐車券", "", "1", "#E6E6E6", "").slice(0, 7), null, H2).out, 1, "列が無い表は見ない");
});
t("前の年の公演は見ない", () => assert.strictEqual(one(R("MTESTP25011", "架空駐車券", "", "1", "#000000", "13")).old, 1));
t("2輪は6のまま、向きの色でもよい", () => {
  assert.strictEqual(one(R("MTESTP26011", "架空_2輪駐車券", "", "1", "#FF6600", "6")).ok, 1);
  assert.strictEqual(one(R("MTESTP26011", "架空_2輪駐車券", "", "1", "#000000", "6")).ng, 1);
  assert.strictEqual(one(R("MTESTP26011", "架空_4輪駐車券", "", "1", "#FF6600", "6")).ng, 1);
});
t("書き出し→読み込みで、直した色と番号が残る", () => {
  const d = SC.empty(), b = SC.base("mp01"); SC.setRule(d, "mp01", Object.assign({}, b, { color: "#123456" }));
  const r = SC.fromText(SC.toTsv(d), "m", null); assert.strictEqual(r.st.bad.length, 0); assert.strictEqual(SC.gateRules(r.d, "mp")["13"].color, "#123456");
});
t("ゲートの照合も、色の決まりで直した色に合わせる", () => {
  const row = R("MTESTP26011", "架空駐車券", "北ゲートよりご入場ください", "1", "#123456", "13"), run = (o) => GC.run({ headers: H, rows: [row] }, o).items;
  assert.strictEqual(run({}).length, 1); const d = SC.empty(); SC.setRule(d, "mp01", Object.assign({}, SC.base("mp01"), { color: "#123456" }));
  assert.strictEqual(run({ colors: SC.gateRules(d, "mp") }).length, 0); assert.strictEqual(GC.rulesFor(SC.gateRules(d, "mp"))[1][2], "#123456");
});
console.log(`seat_color: ${n}件 全て合格`);

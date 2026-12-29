/**
 * 南北の色分け（もてぎ）の判定。架空の行だけで確かめる。
 * 実行: node tests/north_south.test.js
 */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").replace(/\r\n/g, "\n");
const w = {};
const gs = html.lastIndexOf("(function (root) {", html.indexOf("var GATE = {")), end = '})(typeof window !== "undefined" ? window : globalThis);';
new Function("window", html.slice(gs, html.indexOf(end, gs) + end.length))(w);
const GC = w.GateCheck;
const R = (memo, gate, color, o) => GC.northSouth(Object.assign({ code: "MTESTP26001", nm: "架空駐車券", grp: "", park: "駐車券", color, memo, gate }, o));
let n = 0; const t = (name, f) => { f(); n++; };

t("そろっていれば一致", () => {
  assert.strictEqual(R("南ゲートよりご入場ください", "14", "#FF6600").ok, "一致");
  const x = R("北ゲートよりご入場ください", "13", "#32CD32"); assert.strictEqual(x.ok, "一致"); assert.strictEqual(x.gateColor, "#32cd32");
});
t("番号・色・備考の違いを分けて出す", () => {
  assert.strictEqual(R("南ゲートより", "13", "#FF6600").gateNote, "備考は南");
  assert.strictEqual(R("北ゲートより", "13", "#FF6600").colorNote, "色は#32cd32");
  assert.strictEqual(R("南ゲートより", "13", "#32CD32").memoNote, "備考は南・番号と色は北");
});
t("2輪は種別6でもよい", () => assert.strictEqual(R("南ゲートより", "6", "#E6E6E6", { nm: "架空2輪駐車券" }).ok, "2輪は6で可"));
t("南北の無い行・鈴鹿は対象外", () => {
  assert.strictEqual(R("北・南ゲートいずれか", "6", "#E6E6E6"), null);
  assert.strictEqual(R("", "", "#000000", { park: "駐車券以外" }), null);
  assert.strictEqual(R("南ゲートより", "14", "#FF6600", { code: "STESTP27001" }), null);
});
console.log("north_south: " + n + "件 全て合格");

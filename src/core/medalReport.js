// ── 成就試算報告（M2）：把計算結果整理成純文字，用來核對 ─────────────
const RARITIES = ["bronze", "silver", "gold", "platinum"];
const nameOf = (m) => (m.name && (m.name.zh || m.name.en)) || "（待命名）";

export const buildMedalReport = ({ results, issues, asOf, monthPolicy }, medals) => {
  const L = [];
  const add = (s = "") => L.push(s);
  const rows = medals.map((m) => ({ m, r: results[m.id] || { count: 0, acquisitions: [] } }));
  const got = rows.filter(({ r }) => r.count > 0);

  add("成就試算（M2）");
  add(`計算基準日 ${asOf}　月類成就政策：${monthPolicy}`);
  add(`成就定義 ${medals.length} 條，已取得 ${got.length} 種，合計取得 ${got.reduce((a, { r }) => a + r.count, 0)} 次`);
  if (issues.length) { add(); add("【定義問題】"); issues.forEach((s) => add(`・${s}`)); }
  add();
  add("【各稀有度】");
  for (const rar of RARITIES) {
    const inRar = rows.filter(({ m }) => m.rarity === rar);
    add(`${rar}：取得 ${inRar.filter(({ r }) => r.count > 0).length}／${inRar.length} 種，共 ${inRar.reduce((a, { r }) => a + r.count, 0)} 次`);
  }
  add();
  add("【明細】（次數；首次／最近一次取得日期）");
  for (const rar of RARITIES) {
    for (const { m, r } of rows.filter(({ m: x }) => x.rarity === rar)) {
      const ds = r.acquisitions.map((a) => a.date);
      const span = ds.length ? `${ds[0]}${ds.length > 1 ? ` ~ ${ds[ds.length - 1]}` : ""}` : "—";
      add(`[${rar}] ${m.id}　${nameOf(m)}　×${r.count}　${span}${r.locked ? "　🔒前置成就未取得" : ""}${r.issue ? `　⚠ ${r.issue}` : ""}`);
    }
  }
  return L.join("\n");
};

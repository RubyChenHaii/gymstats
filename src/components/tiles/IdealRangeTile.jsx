// IdealRangeTile.jsx：運動頁的「理想區間」Tile（PRD 3.1）
// 每個重量各有一組理想區間：總 reps「30 ± 3」、每組 reps「5 組內達成 30」，兩種都可以只填一種。
// 顯示：黃底橘框（IDEAL_STYLE）；小樣式（一欄寬）最多列 3 個重量、大樣式（兩欄寬）最多 6 個（兩欄各 3 個），
//       超過就在最後面顯示「…」。重量由重到輕。
// 長按跳出選單（IdealMenu）：切換小／大樣式（每個運動各自記住）、編輯、清除全部；
// 編輯卡片列出已設定的重量，可新增（從這個運動做過的重量挑）、移除。
// 只適用負重／自重（supportsIdeal）；其他類型這個 Tile 不出現。資料見 core/idealRange.js。
import { Fragment, useState } from "react";
import IdealMenu from "./IdealMenu.jsx";
import { smallBtnStyle, PAD_X } from "../../tabs/TabPage.jsx";
import { T, useLang } from "../../data/i18n.js";
import { IDEAL_STYLE as I } from "../graph/graphStyle.js";
import { fluidSize, fs } from "../shell/scale.js";
import Tile, { TileGrid, TILE_RADIUS, TILE_HEIGHT } from "./Tile.jsx";
import useLongPress from "./useLongPress.js";
import { useIdeal, setIdealWeights, setIdealSize, setIdealHidden, idealRows, supportsIdeal } from "../../core/idealRange.js";

const pad = fluidSize(10, 14);
const dim = { color: "var(--gs-fg-dim)" };
const str = (v) => (v === undefined ? "" : String(v));
const parse = (s) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
const tidy = (n) => String(Math.round(n * 1000) / 1000);

// 黃底橘框（Tile 與編輯卡片共用）
const idealBox = {
  boxSizing: "border-box",
  background: `color-mix(in srgb, ${I.fill} ${I.fillMix}%, var(--gs-bg))`,
  border: `${I.borderWidth}px solid ${I.border}`,
  color: "var(--gs-fg)",
};

// 重量的顯示名稱：優先用這個運動歷史裡的寫法（含 lb／kg），找不到就用 kg
const labelOf = (key, weights) => {
  const w = weights.find((x) => x.key === key);
  if (w) return w.noLoad ? "BW" : `${tidy(w.value)}${w.unit}`;
  return Number(key) === 0 ? "BW" : `${tidy(Number(key))}kg`;
};

const totalText = (r) => (r.total ? (r.total.tol > 0 ? `${tidy(r.total.center)}±${tidy(r.total.tol)}` : tidy(r.total.center)) : "–");
const perSetText = (r) => (r.perSet ? `${r.perSet.sets}→${tidy(r.perSet.target)}` : "–");

// 一欄：表頭＋各列（三格對齊：重量、總 reps、每組）＋「…」
function RowsBlock({ rows, weights, more, t }) {
  const head = { fontSize: fs(I.headSize), ...dim, whiteSpace: "nowrap" };
  const cell = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
  return (
    <div style={{ minWidth: 0, display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) minmax(0, 1fr)", columnGap: fluidSize(8, 10), rowGap: I.rowGap, alignContent: "start", alignItems: "baseline" }}>
      <span />
      <span style={head}>{t.idealColTotal}</span>
      <span style={head}>{t.idealColPerSet}</span>
      {rows.map((r) => (
        <Fragment key={r.key}>
          <span style={{ ...cell, fontWeight: 700, fontSize: fs(I.rowSize) }}>{labelOf(r.key, weights)}</span>
          <span style={{ ...cell, fontSize: fs(I.rowSize) }}>{totalText(r)}</span>
          <span style={{ ...cell, fontSize: fs(I.rowSize) }}>{perSetText(r)}</span>
        </Fragment>
      ))}
      {more && <span style={{ gridColumn: "1 / -1", fontSize: fs(I.rowSize), lineHeight: 1, ...dim }}>…</span>}
    </div>
  );
}

function Field({ label, value, onChange, width = "4.5em", inputMode = "decimal" }) {
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      {label && <span style={dim}>{label}</span>}
      <input
        type="text" inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value)}
        style={{
          width, padding: "6px 8px", borderRadius: 8, border: "1px solid var(--gs-line)", background: "var(--gs-bg)",
          color: "var(--gs-fg)", font: "inherit", fontSize: fs(16), // 16px 以上 iOS 才不會在聚焦時放大
          userSelect: "text", WebkitUserSelect: "text",
        }}
      />
    </label>
  );
}

function Editor({ libId, ideal, weights, onDone }) {
  const t = T[useLang()];
  const [rows, setRows] = useState(() =>
    idealRows(ideal).map((r) => ({
      key: r.key, center: str(r.total?.center), tol: str(r.total?.tol), sets: str(r.perSet?.sets), target: str(r.perSet?.target),
    }))
  );
  const [err, setErr] = useState("");
  const edit = (key, field) => (v) => setRows((p) => p.map((r) => (r.key === key ? { ...r, [field]: v } : r)));
  const remove = (key) => setRows((p) => p.filter((r) => r.key !== key));

  // 還沒設定的重量（這個運動做過的）
  const addable = weights.filter((w) => !rows.some((r) => r.key === w.key));
  const add = (key) => {
    if (!key) return;
    setRows((p) => [...p, { key, center: "", tol: "", sets: "", target: "" }].sort((a, b) => Number(b.key) - Number(a.key)));
  };

  const save = () => {
    const byWeight = {};
    for (const r of rows) {
      const c = parse(r.center); const tol = parse(r.tol);
      const sets = parse(r.sets); const target = parse(r.target);
      if (c === null && tol === null && sets === null && target === null) continue; // 整列留空＝不設定
      const entry = {};
      if (c !== null || tol !== null) {
        if (c > 0 && (tol === null || tol >= 0)) entry.total = { center: c, tol: tol ?? 0 };
        else { setErr(t.idealErr); return; }
      }
      if (sets !== null || target !== null) {
        if (sets >= 1 && target > 0) entry.perSet = { sets: Math.round(sets), target };
        else { setErr(t.idealErr); return; }
      }
      byWeight[r.key] = entry;
    }
    setIdealWeights(libId, byWeight);
    onDone();
  };

  const group = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginTop: fluidSize(6, 8) };
  return (
    <div style={{ ...idealBox, padding: fluidSize(12, 16), borderRadius: TILE_RADIUS, fontSize: fs(15) }}>
      <div style={{ fontWeight: 600 }}>{t.idealTitle}</div>
      {rows.length === 0 && <div style={{ ...dim, marginTop: fluidSize(8, 10), fontSize: fs(14) }}>{t.idealNone}</div>}
      {rows.map((r) => (
        <div key={r.key} style={{ marginTop: fluidSize(12, 14), paddingTop: fluidSize(10, 12), borderTop: "1px solid color-mix(in srgb, var(--gs-fg) 15%, transparent)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 700, fontSize: fs(16) }}>{labelOf(r.key, weights)}</span>
            <button
              type="button" aria-label={t.idealRemove} onClick={() => remove(r.key)}
              style={{ padding: "2px 8px", border: 0, background: "none", cursor: "pointer", font: "inherit", fontSize: fs(18), color: "var(--gs-fg-dim)" }}
            >
              ×
            </button>
          </div>
          <div style={{ ...dim, fontSize: fs(13), marginTop: 6 }}>{t.idealEditTotal}</div>
          <div style={group}>
            <Field value={r.center} onChange={edit(r.key, "center")} />
            <span>±</span>
            <Field value={r.tol} onChange={edit(r.key, "tol")} width="3.5em" />
          </div>
          <div style={{ ...dim, fontSize: fs(13), marginTop: fluidSize(10, 12) }}>{t.idealEditPerSet}</div>
          <div style={group}>
            <Field value={r.sets} onChange={edit(r.key, "sets")} width="3.5em" inputMode="numeric" />
            <span>{t.idealEditSetsWithin}</span>
            <Field value={r.target} onChange={edit(r.key, "target")} />
          </div>
        </div>
      ))}
      <div style={{ marginTop: fluidSize(12, 14) }}>
        <select
          value="" disabled={addable.length === 0} onChange={(e) => add(e.target.value)} aria-label={t.idealAddWeight}
          style={{
            padding: "8px 10px", borderRadius: 8, border: "1px solid var(--gs-line)", background: "var(--gs-bg)",
            color: addable.length ? "var(--gs-accent)" : "var(--gs-fg-dim)", font: "inherit", fontSize: fs(16),
          }}
        >
          <option value="">{addable.length ? t.idealAddWeight : t.idealNoMoreWeights}</option>
          {addable.map((w) => <option key={w.key} value={w.key}>{labelOf(w.key, weights)}</option>)}
        </select>
      </div>
      {err && <div style={{ marginTop: fluidSize(10, 12), color: "#FF3B30", fontSize: fs(13) }}>{err}</div>}
      <div style={{ display: "flex", gap: fluidSize(8, 10), marginTop: fluidSize(14, 16) }}>
        <button type="button" style={smallBtnStyle(true)} onClick={save}>{t.idealSave}</button>
        <button type="button" style={smallBtnStyle(false)} onClick={onDone}>{t.idealCancel}</button>
      </div>
    </div>
  );
}

// Tile 被移除後的空位：看不見，長按加回
function HiddenSlot({ label, onRestore }) {
  const press = useLongPress(onRestore);
  return (
    <div
      aria-label={label} {...press}
      style={{ height: TILE_HEIGHT, marginTop: fluidSize(8, 12), userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
    />
  );
}

// weights：這個運動做過的重量（series.weights：[{ key, value, unit, noLoad }]）
export default function IdealRangeTile({ libId, type, weights = [] }) {
  const t = T[useLang()];
  const ideal = useIdeal(libId);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  if (!supportsIdeal(type)) return null;
  if (ideal?.hidden) return <HiddenSlot label={t.idealTitle} onRestore={() => setIdealHidden(libId, false)} />;

  const size = ideal?.size || "small";
  const rows = idealRows(ideal);

  if (editing) {
    return (
      <div style={{ padding: `${fluidSize(8, 12)} ${PAD_X} 0` }}>
        <Editor key={libId} libId={libId} ideal={ideal} weights={weights} onDone={() => setEditing(false)} />
      </div>
    );
  }

  const cap = I.tileRows[size];
  const shown = rows.slice(0, cap);
  const more = rows.length > cap;
  const columns = size === "large" ? [shown.slice(0, cap / 2), shown.slice(cap / 2)] : [shown];

  return (
    <>
      <div style={{ paddingTop: fluidSize(8, 12) }}>
        <TileGrid>
          <Tile
            wide={size === "large"} label={t.idealTitle} onLongPress={() => setMenu(true)}
            style={{ ...idealBox, textAlign: "left" }}
          >
            <span style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: pad, gap: fluidSize(6, 8) }}>
              <span style={{ flex: "none", fontWeight: 600, fontSize: fs(I.titleSize) }}>{t.idealTitle}</span>
              {rows.length === 0 ? (
                <span style={{ ...dim, fontSize: fs(13) }}>
                  {t.idealNone}
                  <span style={{ display: "block", marginTop: 4, fontSize: fs(12) }}>{t.idealHint}</span>
                </span>
              ) : (
                <span style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: columns.map(() => "minmax(0, 1fr)").join(" "), columnGap: fluidSize(14, 20), alignContent: "start" }}>
                  {columns.map((col, i) => (
                    col.length > 0 && <RowsBlock key={i} rows={col} weights={weights} more={more && i === columns.length - 1} t={t} />
                  ))}
                </span>
              )}
            </span>
          </Tile>
        </TileGrid>
      </div>
      {menu && (
        <IdealMenu
          size={size} hasRows={rows.length > 0}
          onSize={(s) => { setIdealSize(libId, s); setMenu(false); }}
          onEdit={() => { setMenu(false); setEditing(true); }}
          onClear={() => { setIdealWeights(libId, {}); setMenu(false); }}
          onRemove={() => { setIdealHidden(libId, true); setMenu(false); }}
          onClose={() => setMenu(false)}
        />
      )}
    </>
  );
}

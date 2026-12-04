// MedalTab.jsx：成就清單（UI_draft_5）
// 上方一列：左＝排序方式（點開選擇）、右＝方向切換與篩選漏斗；下面是膠囊清單，點一下看詳細。
// 篩選用共用的 FilterSheet（scope "medals"），多一個「顯示未取得」開關。
import { useMemo, useState } from "react";
import TabPage, { Card, PAD_X } from "./TabPage.jsx";
import MedalCapsule from "../components/medals/MedalCapsule.jsx";
import MedalDetailSheet from "../components/medals/MedalDetailSheet.jsx";
import FilterSheet, { FilterButton } from "../components/filter/FilterSheet.jsx";
import { Row } from "../components/tiles/TileMenu.jsx";
import medals from "../data/medals.json";
import { evaluateMedals } from "../core/medals/engine.js";
import { buildRows, filterRows, sortRows, useMedalView, DEFAULT_DIR, SORT_KEYS } from "../core/medalList.js";
import { useFilter } from "../core/filterModel.js";
import { useData } from "../data/dataContext.js";
import { T, useLang } from "../data/i18n.js";
import { fluidSize, fs } from "../components/shell/scale.js";

// 視覺參數（自行調整）
const BAR_STYLE = {
  sortSize: 16,
  sortWeight: 600,
  dirSize: 15,
  dividerOpacity: 0.6,
};
const B = BAR_STYLE;

const textBtn = { display: "inline-flex", alignItems: "center", gap: "0.35em", padding: "6px 0", border: 0, background: "none", font: "inherit", cursor: "pointer" };

const Down = ({ up }) => (
  <svg viewBox="0 0 24 24" aria-hidden style={{ width: fs(18), height: fs(18), transform: up ? "rotate(180deg)" : "none" }}>
    <path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SORT_LABEL = { rarity: "medalSortRarity", color: "medalSortColor", group: "medalSortGroup" };

// 篩選彈窗最上面的排序方式選擇
function SortPicker({ value, onPick, t }) {
  return (
    <>
      <div style={{ marginBottom: fluidSize(6, 8), fontSize: fs(13), fontWeight: 600, color: "var(--gs-fg-dim)" }}>{t.medalSortTitle}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: fluidSize(14, 18) }}>
        {SORT_KEYS.map((key) => {
          const on = key === value;
          return (
            <button
              key={key} type="button" aria-pressed={on} onClick={() => onPick(key)}
              style={{
                padding: `${fluidSize(8, 10)} 4px`, borderRadius: 999, cursor: "pointer", font: "inherit", fontSize: fs(14),
                border: `1.5px solid ${on ? "var(--gs-accent)" : "var(--gs-line)"}`,
                background: on ? "color-mix(in srgb, var(--gs-accent) 14%, var(--gs-bg))" : "transparent",
                color: on ? "var(--gs-fg)" : "var(--gs-fg-dim)",
              }}
            >
              {t[SORT_LABEL[key]]}
            </button>
          );
        })}
      </div>
    </>
  );
}

export default function MedalTab() {
  const t = T[useLang()];
  const { data } = useData();
  const { filter, clear } = useFilter("medals");
  const [view, update] = useMedalView();
  const [sheet, setSheet] = useState(null); // null | "sort" | "filter" | { id }

  const records = data.status === "ready" ? data.records : null;
  const rows = useMemo(() => (records ? buildRows(medals, evaluateMedals(records, medals).results) : []), [records]);
  const byId = useMemo(() => new Map(rows.map((r) => [r.medal.id, r])), [rows]);
  const shown = useMemo(
    () => sortRows(filterRows(rows, filter, view.showLocked), view.key, view.dir),
    [rows, filter, view]
  );

  if (!records) {
    return (
      <TabPage title={t.navMedals}>
        <Card>{data.status === "invalid" ? t.dataInvalid : t.dataEmpty}</Card>
      </TabPage>
    );
  }

  const dirText = view.key === "rarity"
    ? (view.dir === "desc" ? t.medalDirDesc : t.medalDirAsc)
    : (view.dir === "desc" ? t.medalDirReverse : t.medalDirForward);
  const detail = sheet && sheet.id ? byId.get(sheet.id) : null;
  const close = () => setSheet(null);
  const showAll = () => { clear(); update({ showLocked: true }); };

  return (
    <TabPage title={t.navMedals}>
      <div style={{ height: 1, margin: `0 ${PAD_X}`, background: "var(--gs-line)", opacity: B.dividerOpacity }} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: `${fluidSize(6, 8)} ${PAD_X}` }}>
        <span style={{ fontSize: fs(B.sortSize), fontWeight: B.sortWeight }}>{t[SORT_LABEL[view.key]]}</span>
        <span style={{ display: "flex", alignItems: "center", gap: fluidSize(10, 14) }}>
          <button type="button" onClick={() => update({ dir: view.dir === "desc" ? "asc" : "desc" })} style={{ ...textBtn, fontSize: fs(B.dirSize), color: "var(--gs-fg-dim)" }}>
            {dirText}
            <Down up={view.dir === "asc"} />
          </button>
          <FilterButton scope="medals" onClick={() => setSheet("filter")} />
        </span>
      </div>

      {shown.length === 0 && (
        <Card onClick={showAll}>
          {t.medalEmpty}
          <span style={{ display: "block", marginTop: 6, fontSize: fs(14), color: "var(--gs-accent)" }}>{t.filterShowAll}</span>
        </Card>
      )}
      {shown.map((row) => <MedalCapsule key={row.medal.id} row={row} onClick={() => setSheet({ id: row.medal.id })} />)}

      {sheet === "filter" && (
        <FilterSheet
          scope="medals" onClose={close}
          top={<SortPicker value={view.key} t={t} onPick={(key) => { if (key !== view.key) update({ key, dir: DEFAULT_DIR[key] }); }} />}
        >
          <Row
            title={view.showLocked ? t.medalHideLocked : t.medalShowLocked}
            desc={t.medalHiddenNote}
            onClick={() => update({ showLocked: !view.showLocked })}
          />
        </FilterSheet>
      )}
      {detail && <MedalDetailSheet row={detail} byId={byId} onClose={close} />}
    </TabPage>
  );
}

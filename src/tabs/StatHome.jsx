// StatHome.jsx：Stat 入口頁（UI_draft_7）
// 上：日曆（StatCalendar）。下：運動清單，依肌群分組（組與組之間、組內都是最近訓練的在前），肌群標題可收合。
// 清單右上角的漏斗＝篩選（FilterSheet，scope "stats"）：只決定哪些肌群／顏色的運動要出現在清單，不影響日曆。
// 分組展開狀態存在 gs_stat_groups_open：沒動過的，預設展開最近的 LIST_STYLE.defaultOpenGroups 組。
import { useMemo, useState } from "react";
import { Card, PAD_X } from "./TabPage.jsx";
import StatCalendar from "../components/calendar/StatCalendar.jsx";
import FilterSheet, { FilterButton } from "../components/filter/FilterSheet.jsx";
import { T, MG_EN, useLang } from "../data/i18n.js";
import { variantsOf } from "../data/palette.js";
import { listExercises } from "../core/graph/series.js";
import { useFilter, isShown } from "../core/filterModel.js";
import { UNKNOWN_GROUP } from "../core/normalize.js";
import useOpenState from "../core/useOpenState.js";
import usePrefersDark from "../core/usePrefersDark.js";
import { pushRoute, exercisePath } from "../components/shell/router.js";
import { fluidSize, fs } from "../components/shell/scale.js";

// 視覺參數（自行調整）
const LIST_STYLE = {
  headingSize: 28, headingWeight: 700, // 「日曆」「運動」標題
  groupSize: 18,                       // 肌群標題字級
  rowSize: 18,                         // 運動名稱字級
  metaSize: 13,                        // 右邊「最近 11/19」字級
  rowPadding: [12, 14],                // 運動列內距（fluidSize）
  rowRadius: [12, 14],                 // 運動列圓角（fluidSize）
  rowGap: 8,                           // 運動列間距（px）
  dotSize: 14,                         // 顏色點直徑（px）
  chevronSize: 22,                     // 展開／收合箭頭大小
  darkBgMix: 30,                       // 深色模式列底色：主色佔幾 %（同首頁格子）
  dividerOpacity: 0.6,                 // 標題下方分隔線濃度
  defaultOpenGroups: 2,                // 沒動過時，預設展開最近幾組
};
const S = LIST_STYLE;

// 依肌群分組：list 已是最近訓練的在前，Map 依第一次出現排序，所以組序、組內序都是最近在前
const groupExercises = (list) => {
  const map = new Map();
  for (const ex of list) {
    if (!map.has(ex.group)) map.set(ex.group, []);
    map.get(ex.group).push(ex);
  }
  return [...map.entries()].map(([name, items]) => ({ name, items }));
};

// "2026-11-19" → "11/19"（不是今年才加年份）
const fmtDate = (date) => {
  const md = `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
  return date.slice(0, 4) === String(new Date().getFullYear()) ? md : `${date.slice(0, 4)}/${md}`;
};

const Chevron = ({ open }) => (
  <svg viewBox="0 0 24 24" aria-hidden style={{ flex: "none", width: fs(S.chevronSize), height: fs(S.chevronSize) }}>
    <path
      d={open ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"}
      fill="none" stroke="var(--gs-fg-dim)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
    />
  </svg>
);

const headingStyle = {
  margin: `${fluidSize(12, 16)} ${PAD_X} ${fluidSize(8, 12)}`,
  fontSize: fs(S.headingSize), fontWeight: S.headingWeight,
};

export default function StatHome({ records }) {
  const lang = useLang();
  const t = T[lang];
  const dark = usePrefersDark();
  const { filter, clear } = useFilter("stats");
  const { isOpen, toggle } = useOpenState("gs_stat_groups_open");
  const [filterOpen, setFilterOpen] = useState(false);

  const list = useMemo(() => listExercises(records), [records]);
  const groups = useMemo(
    () => groupExercises(list.filter((ex) => isShown(filter, ex.group, ex.color))),
    [list, filter]
  );
  const groupLabel = (g) => (g === UNKNOWN_GROUP ? t.filterUnknown : lang === "zh" ? g : MG_EN[g] || g);

  return (
    <>
      <h1 style={headingStyle}>{t.statCalendar}</h1>
      <StatCalendar records={records} />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingRight: PAD_X, marginTop: fluidSize(12, 18) }}>
        <h2 style={{ ...headingStyle, margin: `${fluidSize(8, 12)} ${PAD_X}` }}>{t.statWorkouts}</h2>
        <FilterButton scope="stats" onClick={() => setFilterOpen(true)} />
      </div>
      <div style={{ height: 1, margin: `0 ${PAD_X} ${fluidSize(4, 6)}`, background: "var(--gs-line)", opacity: S.dividerOpacity }} />

      {list.length === 0 && <Card>{t.graphNoData}</Card>}
      {list.length > 0 && groups.length === 0 && (
        <Card onClick={clear}>
          {t.statFilteredEmpty}
          <span style={{ display: "block", marginTop: 6, fontSize: fs(14), color: "var(--gs-accent)" }}>{t.filterShowAll}</span>
        </Card>
      )}

      {groups.map((group, gi) => {
        const defaultOpen = gi < S.defaultOpenGroups;
        const open = isOpen(group.name, defaultOpen);
        return (
          <section key={group.name}>
            <button
              type="button" aria-expanded={open} onClick={() => toggle(group.name, defaultOpen)}
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
                width: "100%", padding: `${fluidSize(8, 10)} ${PAD_X}`, background: "none", border: 0, cursor: "pointer",
                font: "inherit", fontSize: fs(S.groupSize), color: "var(--gs-fg)", textAlign: "left",
              }}
            >
              <span>{groupLabel(group.name)}</span>
              <Chevron open={open} />
            </button>
            {open && group.items.map((ex) => {
              const colors = variantsOf(ex.color);
              const background = dark ? `color-mix(in srgb, ${colors.main} ${S.darkBgMix}%, var(--gs-surface))` : colors.accent2;
              return (
                <button
                  key={ex.libId} type="button" onClick={() => pushRoute(exercisePath(ex.libId))}
                  style={{
                    display: "flex", alignItems: "center", gap: "0.6em",
                    width: `calc(100% - 2 * ${PAD_X})`, margin: `0 ${PAD_X} ${S.rowGap}px`,
                    padding: fluidSize(...S.rowPadding), border: 0, borderRadius: fluidSize(...S.rowRadius),
                    background, color: "var(--gs-fg)", font: "inherit", fontSize: fs(S.rowSize), textAlign: "left", cursor: "pointer",
                  }}
                >
                  <span style={{ flex: "none", width: S.dotSize, height: S.dotSize, borderRadius: "50%", background: colors.main }} />
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {ex.name || t.graphDeleted}
                  </span>
                  <span style={{ flex: "none", fontSize: fs(S.metaSize), color: "var(--gs-fg-dim)" }}>{t.statLatest(fmtDate(ex.lastDate))}</span>
                </button>
              );
            })}
          </section>
        );
      })}

      {filterOpen && <FilterSheet scope="stats" onClose={() => setFilterOpen(false)} />}
    </>
  );
}

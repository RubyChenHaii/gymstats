// DayPage.jsx：單日統計頁（#/stats/day/<YYYY-MM-DD>；UI_draft_4）
// 標題＝日期＋當天各運動的顏色點；圖表只有長條圖，一種資料類型一張圖，
// 同一天有不同類型（reps、趟數、距離）時，圖上方出現切換標籤，不混在同一張圖。
// 資料：core/graph/series.js 的 buildDaySeries；圖：components/graph/DayBarChart.jsx。
import { useMemo, useState } from "react";
import TabPage, { Card, PAD_X } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";
import { buildDaySeries } from "../core/graph/series.js";
import { variantsOf } from "../data/palette.js";
import { fluidSize, fs } from "../components/shell/scale.js";
import DayBarChart from "../components/graph/DayBarChart.jsx";
import { DayStatTiles } from "../components/tiles/StatTiles.jsx";
import SentenceLine from "../sentences/SentenceLine.jsx";

const TAB_KEY = { reps: "dayTabReps", laps: "dayTabLaps", distance: "dayTabDistance" };
const CAPTION_KEY = { reps: "graphRepsPerSet", laps: "graphLapDistance", distance: "graphTotalDistance" };

// "2026-11-19" → "11/19"（不是今年才加年份）
const dateTitle = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return y === new Date().getFullYear() ? `${m}/${d}` : `${y}/${m}/${d}`;
};

const Dot = ({ color }) => (
  <span style={{ flex: "none", width: "0.65em", height: "0.65em", borderRadius: "50%", background: variantsOf(color).main }} />
);

// 資料類型切換標籤（樣式同 StatTab 的 ViewToggle）
function KindTabs({ kinds, value, onChange, t }) {
  return (
    <span style={{ display: "inline-flex", border: "1.5px solid var(--gs-accent)", borderRadius: 999, overflow: "hidden" }}>
      {kinds.map((id) => {
        const on = value === id;
        return (
          <button
            key={id} type="button" aria-pressed={on} onClick={() => onChange(id)}
            style={{
              padding: `${fs(4)} ${fs(12)}`, cursor: "pointer", font: "inherit", fontSize: fs(13), fontWeight: 600,
              border: "none", borderRadius: 999,
              background: on ? "var(--gs-accent)" : "transparent",
              color: on ? "#FFFFFF" : "var(--gs-accent)",
            }}
          >
            {t[TAB_KEY[id]]}
          </button>
        );
      })}
    </span>
  );
}

export default function DayPage({ records, date }) {
  const t = T[useLang()];
  const series = useMemo(() => buildDaySeries(records, date), [records, date]);
  const upTo = useMemo(() => records.filter((r) => r.date <= date), [records, date]); // 短句、折線圖只算到這天
  const [kind, setKind] = useState(null);

  // 標題：日期＋當天出現過的顏色（同色只畫一個點）
  const colors = useMemo(() => {
    if (!series) return [];
    const all = series.groups.flatMap((g) => g.exercises.map((e) => variantsOf(e.color).main));
    return [...new Set(all)];
  }, [series]);
  const title = (
    <span style={{ display: "flex", alignItems: "center", gap: "0.45em" }}>
      <span>{dateTitle(date)}</span>
      {colors.map((c) => <Dot key={c} color={c} />)}
    </span>
  );

  if (!series) {
    return (
      <TabPage title={title} backTo="/history">
        <Card>{t.graphNoData}</Card>
      </TabPage>
    );
  }

  const kinds = series.groups.map((g) => g.kind);
  const group = series.groups.find((g) => g.kind === kind) || series.groups[0];

  return (
    <TabPage title={title} backTo="/history">
      <div style={{ display: "flex", justifyContent: kinds.length > 1 ? "space-between" : "flex-end", alignItems: "center", gap: 8, padding: `0 ${PAD_X}`, color: "var(--gs-fg-dim)", fontSize: fs(14) }}>
        {kinds.length > 1 && <KindTabs kinds={kinds} value={group.kind} onChange={setKind} t={t} />}
        <span>{t[CAPTION_KEY[group.kind]]}{group.valueUnit === "reps" ? "" : ` (${group.valueUnit})`}</span>
      </div>
      <div style={{ padding: `${fluidSize(4, 6)} ${PAD_X} 0` }}>
        <DayBarChart key={group.kind} group={group} />
      </div>
      <SentenceLine records={upTo} date={date} libIds={series.groups.flatMap((g) => g.exercises.map((e) => e.libId))} />
      <DayStatTiles records={upTo} series={series} />
    </TabPage>
  );
}

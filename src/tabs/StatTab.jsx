// StatTab.jsx：資訊圖表
//   #/stats                       入口頁（StatHome：日曆＋依肌群分組的運動清單＋篩選）
//   #/stats/exercise/<libId>      某個運動（詳細頁，有返回按鈕）；長條圖（每組 reps）／折線圖（總計）可切換
//   #/stats/day/<YYYY-MM-DD>      某一天（單日頁）
// 認不得的子路徑一律當成分頁首頁。
import { useMemo, useState } from "react";
import TabPage, { Card, PAD_X } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";
import { useData } from "../data/dataContext.js";
import { buildBarSeries, buildLineSeries } from "../core/graph/series.js";
import { variantsOf } from "../data/palette.js";
import { fluidSize, fs } from "../components/shell/scale.js";
import BarChart from "../components/graph/BarChart.jsx";
import LineChart from "../components/graph/LineChart.jsx";
import PaceChart from "../components/graph/PaceChart.jsx";
import { ExerciseStatTiles } from "../components/tiles/StatTiles.jsx";
import SentenceLine from "../sentences/SentenceLine.jsx";
import DayPage from "./DayPage.jsx";
import StatHome from "./StatHome.jsx";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// 各類型的圖表名稱與說明（i18n key）
const CAPTION_KEY = { weight: "graphRepsPerSet", bodyweight: "graphRepsPerSet", laps: "graphLapDistance", distance: "graphTotalDistance" };
const INFO_KEY = { weight: "graphInfoWeight", bodyweight: "graphInfoBodyweight", laps: "graphInfoLaps", distance: "graphInfoDistance" };
// 折線圖（總計）的圖表名稱與說明
const LINE_CAPTION_KEY = { weight: "graphTotalReps", bodyweight: "graphTotalReps", laps: "graphTotalDistance", distance: "graphPace" };
const LINE_INFO_KEY = { weight: "graphInfoLineReps", bodyweight: "graphInfoLineReps", laps: "graphInfoLineLaps", distance: "graphInfoLinePace" };

const Dot = ({ color }) => (
  <span style={{ flex: "none", width: "0.65em", height: "0.65em", borderRadius: "50%", background: variantsOf(color).main }} />
);

// 兩段切換鈕：每組（長條）／總計（折線）
function ViewToggle({ value, onChange, t }) {
  const item = (id, text) => {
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
        {text}
      </button>
    );
  };
  return (
    <span style={{ display: "inline-flex", border: "1.5px solid var(--gs-accent)", borderRadius: 999, overflow: "hidden" }}>
      {item("perSet", t.graphViewPerSet)}
      {item("total", t.graphViewTotal)}
    </span>
  );
}

function ExercisePage({ records, libId }) {
  const t = T[useLang()];
  const series = useMemo(() => buildBarSeries(records, libId), [records, libId]);
  const lineSeries = useMemo(() => buildLineSeries(records, libId), [records, libId]);
  const [showInfo, setShowInfo] = useState(false);
  const [view, setView] = useState("perSet"); // perSet＝長條圖、total＝折線圖

  if (!series) {
    return (
      <TabPage title={t.navStats} backTo="/stats">
        <Card>{t.graphNoData}</Card>
      </TabPage>
    );
  }

  const asLine = view === "total" && !!lineSeries;
  const caption = asLine ? t[LINE_CAPTION_KEY[series.type]] : t[CAPTION_KEY[series.type]];
  const info = asLine ? t[LINE_INFO_KEY[series.type]] : t[INFO_KEY[series.type]];
  const unit = asLine && lineSeries.isPace ? lineSeries.paceLabel : series.valueUnit;

  const title = (
    <span style={{ display: "flex", alignItems: "center", gap: "0.45em" }}>
      <Dot color={series.color} />
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{series.name || t.graphDeleted}</span>
    </span>
  );

  return (
    <TabPage title={title} backTo="/stats">
      <div style={{ display: "flex", justifyContent: lineSeries ? "space-between" : "flex-end", alignItems: "center", gap: 8, padding: `0 ${PAD_X}`, color: "var(--gs-fg-dim)", fontSize: fs(14) }}>
        {lineSeries && <ViewToggle value={view} onChange={setView} t={t} />}
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span>{caption}{unit === "reps" ? "" : ` (${unit})`}</span>
          <button
            type="button"
            aria-label={t.graphInfoLabel}
            aria-expanded={showInfo}
            onClick={() => setShowInfo((v) => !v)}
            style={{
              width: fs(24), height: fs(24), padding: 0, borderRadius: "50%", cursor: "pointer",
              border: "1.5px solid var(--gs-accent)",
              background: showInfo ? "var(--gs-accent)" : "transparent",
              color: showInfo ? "#FFFFFF" : "var(--gs-accent)",
              font: "inherit", fontSize: fs(14), fontStyle: "italic", fontWeight: 700, lineHeight: 1,
            }}
          >
            i
          </button>
        </span>
      </div>
      {showInfo && (
        <Card>
          {info.map((line) => <p key={line} style={{ margin: "4px 0" }}>{line}</p>)}
        </Card>
      )}
      <div style={{ padding: `${fluidSize(4, 6)} ${PAD_X} 0` }}>
          {!asLine ? <BarChart series={series} />
          : lineSeries.isPace ? <PaceChart series={lineSeries} />
          : <LineChart series={lineSeries} />}
      </div>
      <SentenceLine records={records} libIds={[series.libId]} />
      <ExerciseStatTiles libId={series.libId} type={series.type} weights={series.weights} lastDate={series.lastDate} />
    </TabPage>
  );
}

export default function StatTab({ params }) {
  const t = T[useLang()];
  const { data } = useData();
  const [kind, value] = params;
  const ready = data.status === "ready";
  const notReady = <Card>{data.status === "invalid" ? t.dataInvalid : t.dataEmpty}</Card>;

  if (kind === "exercise" && value) {
    if (!ready) return <TabPage title={t.navStats} backTo="/stats">{notReady}</TabPage>;
    return <ExercisePage key={value} records={data.records} libId={value} />;
  }
  if (kind === "day" && DATE_RE.test(value || "")) {
    if (!ready) return <TabPage title={value} backTo="/history">{notReady}</TabPage>;
    return <DayPage key={value} records={data.records} date={value} />;
  }
  return (
    <TabPage tab="stats" header={t.statCalendar}>
      {ready ? <StatHome records={data.records} /> : notReady}
    </TabPage>
  );
}

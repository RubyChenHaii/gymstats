// StatTab.jsx：資訊圖表
//   #/stats                       運動清單（暫用版，入口草稿完成後替換）
//   #/stats/exercise/<libId>      某個運動（詳細頁，有返回按鈕）
//   #/stats/day/<YYYY-MM-DD>      某一天（G4 之後製作）
// 認不得的子路徑一律當成分頁首頁。
import { useMemo, useState } from "react";
import TabPage, { Card, PAD_X } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";
import { useData } from "../data/dataContext.js";
import { listExercises, buildBarSeries } from "../core/graph/series.js";
import { variantsOf } from "../data/palette.js";
import { pushRoute, exercisePath } from "../components/shell/router.js";
import { fluidSize, fs } from "../components/shell/scale.js";
import BarChart from "../components/graph/BarChart.jsx";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// 各類型的圖表名稱與說明（i18n key）
const CAPTION_KEY = { weight: "graphRepsPerSet", bodyweight: "graphRepsPerSet", laps: "graphLapDistance", distance: "graphTotalDistance" };
const INFO_KEY = { weight: "graphInfoWeight", bodyweight: "graphInfoBodyweight", laps: "graphInfoLaps", distance: "graphInfoDistance" };
const TYPE_KEY = { weight: "graphTypeWeight", bodyweight: "graphTypeBodyweight", laps: "graphTypeLaps", distance: "graphTypeDistance" };

const Dot = ({ color }) => (
  <span style={{ flex: "none", width: "0.65em", height: "0.65em", borderRadius: "50%", background: variantsOf(color).main }} />
);

function ExerciseList({ records }) {
  const t = T[useLang()];
  const list = useMemo(() => listExercises(records), [records]);
  if (list.length === 0) return <Card>{t.graphNoData}</Card>;
  return list.map((ex) => (
    <Card key={ex.libId} onClick={() => pushRoute(exercisePath(ex.libId))}>
      <span style={{ display: "flex", alignItems: "center", gap: "0.5em", fontSize: fs(17) }}>
        <Dot color={ex.color} />
        {ex.name || t.graphDeleted}
      </span>
      <span style={{ display: "block", marginTop: 4, fontSize: fs(12), color: "var(--gs-fg-dim)" }}>
        {t[TYPE_KEY[ex.type]]} · {t.graphListMeta(ex.dayCount, ex.lastDate)}
      </span>
    </Card>
  ));
}

function ExercisePage({ records, libId }) {
  const t = T[useLang()];
  const series = useMemo(() => buildBarSeries(records, libId), [records, libId]);
  const [showInfo, setShowInfo] = useState(false);

  if (!series) {
    return (
      <TabPage title={t.navStats} backTo="/stats">
        <Card>{t.graphNoData}</Card>
      </TabPage>
    );
  }

  const title = (
    <span style={{ display: "flex", alignItems: "center", gap: "0.45em" }}>
      <Dot color={series.color} />
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{series.name || t.graphDeleted}</span>
    </span>
  );

  return (
    <TabPage title={title} backTo="/stats">
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, padding: `0 ${PAD_X}`, color: "var(--gs-fg-dim)", fontSize: fs(14) }}>
        <span>{t[CAPTION_KEY[series.type]]}{series.valueUnit === "reps" ? "" : ` (${series.valueUnit})`}</span>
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
      </div>
      {showInfo && (
        <Card>
          {t[INFO_KEY[series.type]].map((line) => <p key={line} style={{ margin: "4px 0" }}>{line}</p>)}
        </Card>
      )}
      <div style={{ padding: `${fluidSize(4, 6)} ${PAD_X} 0` }}>
        <BarChart series={series} />
      </div>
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
    return (
      <TabPage title={t.navStats} backTo="/history">
        <Card>{t.statDay(value)}</Card>
        <Card>{t.phSoon}</Card>
      </TabPage>
    );
  }
  return (
    <TabPage title={t.navStats}>
      {ready ? <ExerciseList records={data.records} /> : notReady}
    </TabPage>
  );
}

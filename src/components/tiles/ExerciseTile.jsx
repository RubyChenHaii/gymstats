// ExerciseTile.jsx：首頁「運動統計」格
// libId 為 null＝自動顯示最近做過的運動；有值＝固定顯示那個運動。
// chart："bar"＝精簡長條圖（每組）、"line"＝精簡折線圖（總計）。距離類沒有折線圖（配速尚未做），一律畫長條。
// 內容：左上主色圓點＋運動名、圖表、下方一行圖表名稱小字。
// 點下去進該運動的 Stat 頁。視覺參數在 graphStyle.js 的 MINI_BAR_STYLE（外框、文字共用）與 MINI_LINE_STYLE。
import { useMemo } from "react";
import Tile from "./Tile.jsx";
import MiniBarChart from "../graph/MiniBarChart.jsx";
import MiniLineChart from "../graph/MiniLineChart.jsx";
import { MINI_BAR_STYLE as S, MINI_LINE_STYLE as ML } from "../graph/graphStyle.js";
import { useData } from "../../data/dataContext.js";
import { T, useLang } from "../../data/i18n.js";
import { listExercises, buildBarSeries, buildLineSeries } from "../../core/graph/series.js";
import { variantsOf } from "../../data/palette.js";
import usePrefersDark from "../../core/usePrefersDark.js";
import { pushRoute, exercisePath } from "../shell/router.js";
import { fluidSize, fs } from "../shell/scale.js";
import { useIdeal, supportsIdeal } from "../../core/idealRange.js";

const BAR_CAPTION = { weight: "graphRepsPerSet", bodyweight: "graphRepsPerSet", laps: "graphLapDistance", distance: "graphTotalDistance" };
const LINE_CAPTION = { weight: "graphTotalReps", bodyweight: "graphTotalReps", laps: "graphTotalDistance", distance: "graphPace" };

// records：有給就用這批紀錄（單日頁只算到那天為止）
export default function ExerciseTile({ libId = null, chart = "line", wide = false, onLongPress, records: only = null }) {
  const t = T[useLang()];
  const { data } = useData();
  const dark = usePrefersDark();
  const records = only || (data.status === "ready" ? data.records : null);

  const targetId = useMemo(() => {
    if (!records) return null;
    return libId || listExercises(records)[0]?.libId || null;
  }, [records, libId]);
  // buildLineSeries 對不支援折線的類型回傳 null，這時退回長條圖
  const line = useMemo(() => (records && targetId && chart === "line" ? buildLineSeries(records, targetId) : null), [records, targetId, chart]);
  const bar = useMemo(() => (records && targetId && !line ? buildBarSeries(records, targetId) : null), [records, targetId, line]);
  const series = line || bar;
  const stored = useIdeal(series ? series.libId : null);
  const ideal = series && supportsIdeal(series.type) ? stored : null;

  if (!series) {
    return (
      <Tile wide={wide} onLongPress={onLongPress} label={t.tileKindExercise}>
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 8, textAlign: "center", fontSize: fs(S.captionSize + 2), color: "var(--gs-fg-dim)" }}>
          {t.tileNoData}
        </span>
      </Tile>
    );
  }

  const colors = variantsOf(series.color);
  const name = series.name || t.graphDeleted;
  const captionKey = (line ? LINE_CAPTION : BAR_CAPTION)[series.type];
  const unit = line?.isPace ? line.paceLabel : series.valueUnit;
  const caption = `${t[captionKey]}${unit === "reps" ? "" : ` (${unit})`}`;
  const background = dark ? `color-mix(in srgb, ${colors.main} ${S.darkBgMix}%, var(--gs-surface))` : colors.accent2;

  return (
    <Tile wide={wide} label={name} onClick={() => pushRoute(exercisePath(series.libId))} onLongPress={onLongPress} style={{ background }}>
      <span
        style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column", textAlign: "left",
          padding: fluidSize(...S.padding), gap: fluidSize(...S.gap),
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: "0.45em", flex: "none", minWidth: 0 }}>
          <span style={{ flex: "none", width: S.dotSize, height: S.dotSize, borderRadius: "50%", background: colors.main }} />
          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: fs(S.titleSize), fontWeight: S.titleWeight }}>
            {name}
          </span>
        </span>
        <span style={{ flex: 1, minHeight: 0, position: "relative", display: "block" }}>
          {line
            ? <MiniLineChart series={line} maxDays={wide ? ML.maxDaysLarge : ML.maxDays} ideal={ideal} />
            : <MiniBarChart series={bar} maxBars={wide ? S.maxBarsLarge : S.maxBars} ideal={ideal} />}
        </span>
        <span
          style={{
            flex: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            fontSize: fs(S.captionSize), color: `color-mix(in srgb, var(--gs-fg) ${S.captionOpacity}%, transparent)`,
          }}
        >
          {caption}
        </span>
      </span>
    </Tile>
  );
}

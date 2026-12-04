// ExerciseTile.jsx：首頁「運動統計」格（G3）
// libId 為 null＝自動顯示最近做過的運動；有值＝固定顯示那個運動。
// 內容：左上主色圓點＋運動名、精簡長條圖（最近 5 根）、下方一行圖表名稱小字（和 Stat 頁同一句）。
// 點下去進該運動的 Stat 頁；長按由外面傳進來的 onLongPress 處理。
// 理想區間色帶之後從 Graph 拿資料再加。視覺參數在 graphStyle.js 的 MINI_BAR_STYLE。
import { useEffect, useMemo, useState } from "react";
import Tile from "./Tile.jsx";
import MiniBarChart from "../graph/MiniBarChart.jsx";
import { MINI_BAR_STYLE as S } from "../graph/graphStyle.js";
import { useData } from "../../data/dataContext.js";
import { T, useLang } from "../../data/i18n.js";
import { listExercises, buildBarSeries } from "../../core/graph/series.js";
import { variantsOf } from "../../data/palette.js";
import { pushRoute, exercisePath } from "../shell/router.js";
import { fluidSize, fs } from "../shell/scale.js";
import { useIdeal, supportsIdeal } from "../../core/idealRange.js";

const CAPTION_KEY = { weight: "graphRepsPerSet", bodyweight: "graphRepsPerSet", laps: "graphLapDistance", distance: "graphTotalDistance" };

const DARK_QUERY = "(prefers-color-scheme: dark)";
function usePrefersDark() {
  const [dark, setDark] = useState(() => typeof matchMedia === "function" && matchMedia(DARK_QUERY).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return undefined;
    const mq = matchMedia(DARK_QUERY);
    const on = (e) => setDark(e.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return dark;
}

export default function ExerciseTile({ libId = null, wide = false, onLongPress }) {
  const t = T[useLang()];
  const { data } = useData();
  const dark = usePrefersDark();
  const records = data.status === "ready" ? data.records : null;

  const targetId = useMemo(() => {
    if (!records) return null;
    return libId || listExercises(records)[0]?.libId || null;
  }, [records, libId]);
  const series = useMemo(() => (records && targetId ? buildBarSeries(records, targetId) : null), [records, targetId]);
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
  const caption = `${t[CAPTION_KEY[series.type]]}${series.valueUnit === "reps" ? "" : ` (${series.valueUnit})`}`;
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
          <MiniBarChart series={series} maxBars={wide ? S.maxBarsLarge : S.maxBars} ideal={ideal} />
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

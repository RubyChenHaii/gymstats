// DayIdealTile.jsx：單日頁小 Tile「當日每個動作的理想區間」（文字）
// 只列負重／自重動作；每個動作只顯示當天做過、而且有設定的重量。放不下以「…」表示。
import Tile from "./Tile.jsx";
import { IDEAL_STYLE as I } from "../graph/graphStyle.js";
import { useIdealMap } from "../../core/idealRange.js";
import { variantsOf } from "../../data/palette.js";
import { T, useLang } from "../../data/i18n.js";
import { fluidSize, fs } from "../shell/scale.js";

const DAY_IDEAL_STYLE = {
  padding: [10, 14],   // tile 內距（fluidSize）
  gap: [5, 7],         // 標題與各動作的間距（fluidSize）
  maxRows: 2,          // 最多列出幾個動作
  nameSize: 13, textSize: 12, dotSize: 8,
};
const S = DAY_IDEAL_STYLE;

const tidy = (n) => String(Math.round(n * 1000) / 1000);
const weightText = (w) => (w.noLoad ? "BW" : `${tidy(w.value)}${w.unit}`);
const oneLine = { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

export default function DayIdealTile({ series }) {
  const t = T[useLang()];
  const map = useIdealMap();
  const exercises = series.groups.find((g) => g.kind === "reps")?.exercises || [];

  const textOf = (ex) => {
    const seen = new Map(ex.bars.map((b) => [b.weight.key, b.weight]));
    const parts = [];
    for (const [key, w] of seen) {
      const r = map[ex.libId]?.byWeight[key];
      if (!r) continue;
      const bits = [];
      if (r.total) bits.push(r.total.tol > 0 ? `${tidy(r.total.center)}±${tidy(r.total.tol)}` : tidy(r.total.center));
      if (r.perSet) bits.push(t.idealPerSetShort(r.perSet.sets, tidy(r.perSet.target)));
      parts.push(`${weightText(w)} ${bits.join("、")}`);
    }
    return parts.join(" / ") || t.idealNone;
  };

  const shown = exercises.slice(0, S.maxRows);
  return (
    <Tile
      label={t.statTileDayIdeal}
      style={{
        boxSizing: "border-box", textAlign: "left",
        background: `color-mix(in srgb, ${I.fill} ${I.fillMix}%, var(--gs-bg))`,
        border: `${I.borderWidth}px solid ${I.border}`,
      }}
    >
      <span style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: fluidSize(...S.padding), gap: fluidSize(...S.gap) }}>
        <span style={{ flex: "none", fontWeight: 600, fontSize: fs(I.titleSize) }}>{t.idealTitle}</span>
        {exercises.length === 0 && <span style={{ fontSize: fs(S.nameSize), color: "var(--gs-fg-dim)" }}>{t.statTileNoReps}</span>}
        {shown.map((ex) => (
          <span key={ex.libId} style={{ display: "block", minWidth: 0 }}>
            <span style={{ display: "flex", alignItems: "center", gap: "0.45em", fontSize: fs(S.nameSize), fontWeight: 600 }}>
              <span style={{ flex: "none", width: S.dotSize, height: S.dotSize, borderRadius: "50%", background: variantsOf(ex.color).main }} />
              <span style={{ ...oneLine, minWidth: 0 }}>{ex.name || t.graphDeleted}</span>
            </span>
            <span style={{ ...oneLine, fontSize: fs(S.textSize), color: "var(--gs-fg-dim)" }}>{textOf(ex)}</span>
          </span>
        ))}
        {exercises.length > shown.length && <span style={{ fontSize: fs(S.textSize), lineHeight: 1, color: "var(--gs-fg-dim)" }}>…</span>}
      </span>
    </Tile>
  );
}

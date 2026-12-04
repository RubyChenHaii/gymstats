// LastDayTile.jsx：首頁「上次運動日」格
// 顯示上一個有訓練的日子：「N 天前」、月/日，以及那天做過的運動（主色圓點＋名稱）。
// 放不下時最後一列改成「+N」；大樣式分兩欄、多列幾個。點下去進那天的單日 Stat。
// includeToday 預設 false：一律顯示「今天以前」最近的一天（今天的由日期格負責）。
import { useMemo } from "react";
import Tile from "./Tile.jsx";
import { useData } from "../../data/dataContext.js";
import { T, useLang } from "../../data/i18n.js";
import { variantsOf } from "../../data/palette.js";
import { todayStr, localDate } from "../../utils/date.js";
import { pushRoute, dayPath } from "../shell/router.js";
import { fluidSize, fs } from "../shell/scale.js";

const LAST_DAY_STYLE = {
  includeToday: true,  // true＝今天有訓練就顯示今天
  padding: [12, 14],    // tile 內距（fluidSize）
  gap: [6, 16],          // 標題列與清單的間距（fluidSize）
  headSize: 20, headWeight: 600,
  dateSize: 15,         // 月/日字級
  rowSize: 14,          // 運動名稱字級
  rowGap: 8,            // 列與列的間距（px）
  dotSize: 9,           // 圓點大小（px）
  maxRows: 3,           // 小樣式最多列出幾個（超過時最後一列改成 +N）
  maxRowsLarge: 6,      // 大樣式最多列出幾個（分兩欄）
};
const S = LAST_DAY_STYLE;

const dim = { color: "var(--gs-fg-dim)" };

export default function LastDayTile({ wide = false, onLongPress }) {
  const t = T[useLang()];
  const { data } = useData();
  const records = data.status === "ready" ? data.records : null;
  const today = todayStr();

  const last = useMemo(() => {
    if (!records) return null;
    let date = null;
    for (const r of records) {
      const ok = S.includeToday ? r.date <= today : r.date < today;
      if (ok && (!date || r.date > date)) date = r.date;
    }
    if (!date) return null;
    const seen = new Map();
    for (const r of records) {
      if (r.date === date && !seen.has(r.libId)) seen.set(r.libId, { libId: r.libId, name: r.libName, color: r.color });
    }
    return { date, exercises: [...seen.values()] };
  }, [records, today]);

  if (!last) {
    return (
      <Tile wide={wide} onLongPress={onLongPress} label={t.tileKindLastDay}>
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 8, textAlign: "center", fontSize: fs(S.rowSize), ...dim }}>
          {t.tileNoData}
        </span>
      </Tile>
    );
  }

  const d = localDate(last.date);
  const daysAgo = Math.max(0, Math.round((localDate(today) - d) / 86400000));
  const head = daysAgo === 0 ? t.tileToday : t.tileDaysAgo(daysAgo);
  const monthDay = `${d.getMonth() + 1}/${d.getDate()}`;

  const max = wide ? S.maxRowsLarge : S.maxRows;
  const over = last.exercises.length > max;
  const shown = over ? last.exercises.slice(0, max - 1) : last.exercises;
  const more = over ? last.exercises.length - (max - 1) : 0;

  return (
    <Tile wide={wide} label={`${t.tileKindLastDay} ${monthDay}`} onClick={() => pushRoute(dayPath(last.date))} onLongPress={onLongPress}>
      <span
        style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column", textAlign: "left",
          padding: fluidSize(...S.padding), gap: fluidSize(...S.gap),
        }}
      >
        <span style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flex: "none" }}>
          <span style={{ fontSize: fs(S.headSize), fontWeight: S.headWeight }}>{head}</span>
          <span style={{ fontSize: fs(S.dateSize), ...dim }}>{monthDay}</span>
        </span>
        <span
          style={{
            flex: 1, minHeight: 0, overflow: "hidden", display: "grid", alignContent: "start",
            gridTemplateColumns: wide ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)",
            columnGap: 12, rowGap: S.rowGap, fontSize: fs(S.rowSize),
          }}
        >
          {shown.map((ex) => (
            <span key={ex.libId} style={{ display: "flex", alignItems: "center", gap: "0.45em", minWidth: 0 }}>
              <span style={{ flex: "none", width: S.dotSize, height: S.dotSize, borderRadius: "50%", background: variantsOf(ex.color).main }} />
              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ex.name || t.graphDeleted}</span>
            </span>
          ))}
          {more > 0 && <span style={dim}>+{more}</span>}
        </span>
      </span>
    </Tile>
  );
}

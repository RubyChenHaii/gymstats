// LastDayTile.jsx：首頁「上次運動日」格
// 顯示上一個有訓練的日子：「N 天前」、月/日，以及那天做過的運動（主色圓點＋名稱）。
// 小樣式 2 欄 × 3 列（最多 6 個）、大樣式 3 欄 × 3 列（最多 9 個），由上到下、再換下一欄；
// 超過時在最後一欄下方多一列「+N」。名稱太長以「...」截短（nameMax）；
// 字級會依 tile 寬度自動縮小，確保 nameMax 個中文字放得下。點下去進那天的單日 Stat。
// includeToday：true＝今天有訓練就顯示今天；false＝只看今天以前。
import { useMemo } from "react";
import Tile from "./Tile.jsx";
import { useData } from "../../data/dataContext.js";
import { T, useLang } from "../../data/i18n.js";
import { variantsOf } from "../../data/palette.js";
import { todayStr, localDate } from "../../utils/date.js";
import { pushRoute, dayPath } from "../shell/router.js";
import { fluidSize, fs } from "../shell/scale.js";

const LAST_DAY_STYLE = {
  includeToday: true,
  paddingY: [12, 14],   // tile 上下內距（fluidSize）
  paddingX: [10, 14],   // tile 左右內距（fluidSize）；越小，名稱字級可以越大
  gap: [14, 14],         // 標題列與清單的間距（fluidSize）
  headSize: 22, headWeight: 600,
  dateSize: 16,         // 月/日字級
  rowGap: 10,            // 列與列的間距（px）
  rows: 3,              // 每欄幾列
  rowWeight: 300,       // 運動名稱字重
  emptySize: 14,        // 「沒有紀錄」字級
  // 依大小分開：欄數、名稱最多幾個中文字、字級上限、欄距、圓點大小、圓點與名稱間距（px）
  small: { cols: 2, nameMax: 6, maxSize: 14, columnGap: 4, dot: 8, dotGap: 5 },
  large: { cols: 3, nameMax: 7, maxSize: 15, columnGap: 8, dot: 10, dotGap: 7 },
};
const S = LAST_DAY_STYLE;

const dim = { color: "var(--gs-fg-dim)" };

// 估計字寬（單位：一個中文字）
const charWidth = (c) => (c === " " ? 0.3 : c.codePointAt(0) > 0x2e7f ? 1 : /[A-Z]/.test(c) ? 0.65 : 0.5);

// 超過 max 個中文字寬時，保留 max-1 的寬度再接「...」
const clipName = (name, max) => {
  const chars = [...name];
  if (chars.reduce((sum, c) => sum + charWidth(c), 0) <= max) return name;
  let width = 0;
  let out = "";
  for (const c of chars) {
    width += charWidth(c);
    if (width > max - 1) break;
    out += c;
  }
  return `${out.trimEnd()}...`;
};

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
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 8, textAlign: "center", fontSize: fs(S.emptySize), ...dim }}>
          {t.tileNoData}
        </span>
      </Tile>
    );
  }

  const d = localDate(last.date);
  const daysAgo = Math.max(0, Math.round((localDate(today) - d) / 86400000));
  const head = daysAgo === 0 ? t.tileToday : t.tileDaysAgo(daysAgo);
  const monthDay = `${d.getMonth() + 1}/${d.getDate()}`;

  const L = wide ? S.large : S.small;
  const max = L.cols * S.rows;
  const shown = last.exercises.slice(0, max);
  const more = last.exercises.length - shown.length;
  // 一欄可用的文字寬度 ÷ 要容納的字數（多留 0.05 字的餘裕）；100cqw＝清單寬度
  const fitSize = `calc(((100cqw - ${(L.cols - 1) * L.columnGap}px) / ${L.cols} - ${L.dot + L.dotGap}px) / ${L.nameMax + 0.05})`;
  const nameSize = `min(${fs(L.maxSize)}, ${fitSize})`;

  return (
    <Tile wide={wide} label={`${t.tileKindLastDay} ${monthDay}`} onClick={() => pushRoute(dayPath(last.date))} onLongPress={onLongPress}>
      <span
        style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column", textAlign: "left",
          padding: `${fluidSize(...S.paddingY)} ${fluidSize(...S.paddingX)}`, gap: fluidSize(...S.gap),
        }}
      >
        <span style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flex: "none", padding: "0 2px" }}>
          <span style={{ fontSize: fs(S.headSize), fontWeight: S.headWeight }}>{head}</span>
          <span style={{ fontSize: fs(S.dateSize), ...dim }}>{monthDay}</span>
        </span>
        <span style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "block", containerType: "inline-size" }}>
          <span
            style={{
              display: "grid", gridAutoFlow: "column",
              gridTemplateColumns: `repeat(${L.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${S.rows}, auto)`,
              columnGap: L.columnGap, rowGap: S.rowGap, fontSize: nameSize, fontWeight: S.rowWeight, lineHeight: 1.4,
            }}
          >
            {shown.map((ex) => (
              <span key={ex.libId} style={{ display: "flex", alignItems: "center", gap: L.dotGap, minWidth: 0 }}>
                <span style={{ flex: "none", width: L.dot, height: L.dot, borderRadius: "50%", background: variantsOf(ex.color).main }} />
                <span style={{ minWidth: 0, overflow: "hidden", whiteSpace: "nowrap" }}>{clipName(ex.name || t.graphDeleted, L.nameMax)}</span>
              </span>
            ))}
            {more > 0 && <span style={{ gridRow: S.rows + 1, gridColumn: L.cols, paddingLeft: L.dot + L.dotGap, ...dim }}>+{more}</span>}
          </span>
        </span>
      </span>
    </Tile>
  );
}

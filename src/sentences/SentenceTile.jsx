// SentenceTile.jsx：首頁「簡述短句」格（c3）。每天輪換一句，點下去進那個運動的 Stat 頁。
// 沒有符合的分析短句時顯示時段問候（不可點）；資料來源完全沒有內容時才顯示「尚無資料」。
// 樣式由每條短句的 look 決定（sentenceRules.js）：
//   quote  A 底色引言：運動色底、大字
//   number B 重點數字：大數字＋短句
//   icon   C 狀態圖示：圖示＋短句
//   chart  D 迷你圖：小 Tile 只有文字，大 Tile 右側畫句子講的那個重量（含理想區間色帶）
// A、B、C 的大 Tile 是同樣版型放大。
import { useMemo } from "react";
import Tile from "../components/tiles/Tile.jsx";
import MiniLineChart from "../components/graph/MiniLineChart.jsx";
import { MINI_LINE_STYLE as ML, MINI_BAR_STYLE as MB } from "../components/graph/graphStyle.js";
import { useData } from "../data/dataContext.js";
import { T, useLang } from "../data/i18n.js";
import { buildSentences, pickOfDay, sentenceText, greetingText, hasSourceContent } from "./sentenceEngine.js";
import { useIdealMap } from "../core/idealRange.js";
import usePrefersDark from "../core/usePrefersDark.js";
import { variantsOf } from "../data/palette.js";
import { todayStr } from "../utils/date.js";
import { pushRoute, exercisePath } from "../components/shell/router.js";
import { fluidSize, fs } from "../components/shell/scale.js";

// [小 Tile, 大 Tile]
const SENTENCE_STYLE = {
  padding: [15, 16],                        // 通用：tile 內距（fluidSize）
  gap: [5, 8],                              // 通用：各區塊間距（fluidSize）
  headSize: [14, 16], dotSize: 9,           // 通用：運動名稱字級、圓點大小
  textWeight: 600, lineHeight: 1.5,         // 通用：字重、行高
  quoteSize: [17, 22], quoteLines: [4, 3],  // A 底色引言：字級、最多行數
  statSize: [32, 40], unitSize: [13, 16], numberTextSize: [13, 16], numberLines: [3, 2],  // B 重點數字：大數字、單位、說明字級、最多行數
  numberGap: [6, 8],                        // B 重點數字：大數字和說明之間額外的間距（px）
  iconSize: [26, 36], iconTextSize: [15, 19], iconLines: [3, 2],  // C 狀態圖示：圖示大小、說明字級、最多行數
  chartTextSize: [15, 16], chartLines: [4, 4],  // D 迷你圖：說明字級、最多行數
  chartShare: 55,                           // D 迷你圖：大 Tile 中圖表佔寬度 %
  greetingSize: [19, 26], greetingLines: [4, 3],  // 預設問候：字級、最多行數
};
const S = SENTENCE_STYLE;

const ICON_PATHS = {
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 20h8M9 20a3 3 0 0 1 6 0",
  heavier: "M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10",
  up: "M3 17l6-6 4 4 8-8M15 7h6v6",
  down: "M3 7l6 6 4-4 8 8M15 17h6v-6",
  stable: "M5 9h14M5 15h14",
  target: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
  check: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M8 12l3 3 5-6",
};

const Icon = ({ name, color, size }) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", width: size, height: size }}>
    <path d={ICON_PATHS[name] || ICON_PATHS.stable} />
  </svg>
);

const Head = ({ color, name, size }) => (
  <span style={{ display: "flex", alignItems: "center", gap: "0.45em", flex: "none", minWidth: 0, fontSize: fs(size), color: "var(--gs-fg-dim)" }}>
    <span style={{ flex: "none", width: S.dotSize, height: S.dotSize, borderRadius: "50%", background: color }} />
    <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
  </span>
);

const Text = ({ size, lines, children }) => (
  <span style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines, overflow: "hidden", fontSize: fs(size), fontWeight: S.textWeight, lineHeight: S.lineHeight }}>
    {children}
  </span>
);

const Middle = ({ children }) => (
  <span style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</span>
);

const Centered = ({ children }) => (
  <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: fluidSize(...S.padding), textAlign: "center" }}>
    {children}
  </span>
);

// 把句子附的走勢包成 MiniLineChart 看得懂的單線資料
function SentenceChart({ item }) {
  const series = useMemo(() => ({
    color: item.color,
    days: item.points.map((_, i) => i),
    lines: [{ weight: { key: "s", tone: 0 }, points: item.points.map((value, di) => ({ di, value })) }],
  }), [item]);
  const ideal = item.band ? { byWeight: { s: { total: item.band } } } : null;
  return <MiniLineChart series={series} maxDays={ML.maxDaysLarge} ideal={ideal} />;
}

export default function SentenceTile({ wide = false }) {
  const lang = useLang();
  const t = T[lang];
  const { data } = useData();
  const dark = usePrefersDark();
  const idealMap = useIdealMap();
  const records = data.status === "ready" ? data.records : null;
  const today = todayStr();
  const item = useMemo(
    () => (records ? pickOfDay(buildSentences(records, idealMap, today), today) : null),
    [records, idealMap, today]
  );
  const z = wide ? 1 : 0;

  if (!item) {
    const greeting = hasSourceContent(data) ? greetingText(lang, today, new Date().getHours()) : "";
    return (
      <Tile wide={wide} label={greeting || t.tileKindSentence}>
        <Centered>
          {greeting
            ? <Text size={S.greetingSize[z]} lines={S.greetingLines[z]}>{greeting}</Text>
            : <span style={{ fontSize: fs(S.headSize[0] + 1), color: "var(--gs-fg-dim)" }}>{t.tileNoData}</span>}
        </Centered>
      </Tile>
    );
  }

  const name = item.name || t.graphDeleted;
  const text = sentenceText(item, lang, { today, fallbackName: t.graphDeleted });
  const colors = variantsOf(item.color);
  const { look, icon: [icon, iconColor] } = item.rule;
  const head = <Head color={colors.main} name={name} size={S.headSize[z]} />;
  const frame = {
    position: "absolute", inset: 0, display: "flex", flexDirection: "column", textAlign: "left",
    padding: fluidSize(...S.padding), gap: fluidSize(...S.gap),
  };

  let body;
  let tint;
  if (look === "quote") {
    tint = { background: dark ? `color-mix(in srgb, ${colors.main} ${MB.darkBgMix}%, var(--gs-surface))` : colors.accent2 };
    body = (
      <span style={frame}>
        <Middle><Text size={S.quoteSize[z]} lines={S.quoteLines[z]}>{text}</Text></Middle>
        {head}
      </span>
    );
  } else if (look === "number") {
    body = (
      <span style={frame}>
        {head}
        <Middle>
          <span style={{ display: "flex", alignItems: "baseline", gap: "0.3em", whiteSpace: "nowrap" }}>
            <span style={{ fontSize: fs(S.statSize[z]), fontWeight: 700, lineHeight: 1.15 }}>{item.stat}</span>
            {item.unit && <span style={{ fontSize: fs(S.unitSize[z]), color: "var(--gs-fg-dim)" }}>{item.unit}</span>}
          </span>
          <span style={{ display: "block", marginTop: S.numberGap[z] }}>
            <Text size={S.numberTextSize[z]} lines={S.numberLines[z]}>{text}</Text>
          </span>
        </Middle>
      </span>
    );
  } else if (look === "icon") {
    body = (
      <span style={frame}>
        <Icon name={icon} color={iconColor} size={fs(S.iconSize[z])} />
        <Middle><Text size={S.iconTextSize[z]} lines={S.iconLines[z]}>{text}</Text></Middle>
        {head}
      </span>
    );
  } else {
    const textColumn = (
      <>
        {head}
        <Middle><Text size={S.chartTextSize[z]} lines={S.chartLines[z]}>{text}</Text></Middle>
      </>
    );
    body = wide && item.points.length > 0 ? (
      <span style={{ ...frame, flexDirection: "row", gap: fluidSize(12, 16) }}>
        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: fluidSize(...S.gap) }}>{textColumn}</span>
        <span style={{ flex: `0 0 ${S.chartShare}%`, position: "relative", display: "block", margin: "4px 0" }}>
          <SentenceChart item={item} />
        </span>
      </span>
    ) : <span style={frame}>{textColumn}</span>;
  }

  return (
    <Tile wide={wide} label={text} onClick={() => pushRoute(exercisePath(item.libId))} style={tint}>
      {body}
    </Tile>
  );
}

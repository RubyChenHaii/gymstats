// DateTile.jsx：首頁「今日日期」格，底色是本月運動漸層（放射狀旋轉／線性流動）（M4c-c1）
// 今天有訓練紀錄時可以點，跳到今天的單日統計；沒有就不能點。
// 旋轉靠 MonthGradient.jsx 的 GRADIENT_CSS（@property 角度變數，iOS 16.4+；較舊版本靜止顯示，PRD A6）。
import { useEffect, useMemo, useState } from "react";
import Tile from "./Tile.jsx";
import { useDateTileSettings } from "./dateTileSettings.js";
import { GRADIENT_CSS, buildGradientImage } from "../MonthGradient.jsx";
import { monthColorStats } from "../../core/monthColors.js";
import { todayStr, localDate } from "../../utils/date.js";
import { useData } from "../../data/dataContext.js";
import { useLang } from "../../data/i18n.js";
import { pushRoute, dayPath } from "../shell/router.js";
import { fs } from "../shell/scale.js";

const TILE_GRADIENT_ALPHA = "B3"; // 約 70%（GymReco 月曆是 "47"，約 28%）
const ANIMATION = {
  conic: "gs-grad-conic-spin 18s linear infinite, gs-grad-fadein 0.6s ease", // 放射狀：旋轉
  linear: "gs-grad-flow 12s ease infinite, gs-grad-fadein 0.6s ease",        // 線性：流動
};

// 今天的 "YYYY-MM-DD"；App 回到前景時更新（跨日後不用重開）
function useToday() {
  const [today, setToday] = useState(todayStr);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") setToday(todayStr()); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);
  return today;
}

export default function DateTile() {
  const lang = useLang();
  const { data } = useData();
  const today = useToday();
  const records = data.records;
  const { gradientStyle, look } = useDateTileSettings(); // look＝目前字體的整組樣式

  const gradient = useMemo(() => {
    const { topColors, colorTotal } = monthColorStats(records, today.slice(0, 7));
    return buildGradientImage(topColors, colorTotal, gradientStyle, TILE_GRADIENT_ALPHA);
  }, [records, today, gradientStyle]);
  const trainedToday = !!records?.some((r) => r.date === today);

  const d = localDate(today);
  const weekday = d.toLocaleDateString(lang === "zh" ? "zh-TW" : "en-US", { weekday: "short" });
  const monthDay = `${d.getMonth() + 1}/${d.getDate()}`;

  return (
    <Tile
      label={`${weekday} ${monthDay}`}
      onClick={trainedToday ? () => pushRoute(dayPath(today)) : undefined}
    >
      <style>{GRADIENT_CSS}</style>
      {gradient && (
        <span
          key={gradientStyle}
          style={{
            position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: gradient,
            backgroundSize: gradientStyle === "linear" ? "200% 200%" : "100% 100%",
            animation: ANIMATION[gradientStyle],
          }}
        />
      )}
      {/* ═══════════ 字體樣式：數值在 dateTileSettings.js 的 DATE_FONTS，每個字體各一組 ═══════════ */}
      {/* 外層：兩行共用的字體、排列、行距 */}
      <span
        style={{
          position: "relative", zIndex: 1, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", height: "100%",
          fontFamily: look.family,
          fontSynthesis: "none",  // 字體沒有的字重不做假粗體
          lineHeight: look.lineHeight,
        }}
      >
        {/* 第一行：星期 */}
        {/* 本月還沒有顏色時底色是灰的，白字會看不清楚，改用一般文字色 */}
        <span
          style={{
            fontSize: fs(look.weekdaySize),
            fontWeight: look.weekdayWeight,
            color: gradient ? "#FFFFFF" : "var(--gs-fg)",
          }}
        >
          {weekday}
        </span>
        {/* 第二行：月/日 */}
        <span
          style={{
            marginTop: look.gap,
            fontSize: `min(${fs(look.dateSize)}, ${look.dateMax}cqw)`,
            fontWeight: look.dateWeight,
            whiteSpace: "nowrap",
            color: "#000000",                  // 文字顏色
            WebkitTextStroke: `${look.stroke}px #FFFFFF`,
            paintOrder: "stroke fill",         // 保留：讓文字蓋在邊框上
          }}
        >
          {monthDay}
        </span>
      </span>
    </Tile>
  );
}

// StatCalendar.jsx：Stat 入口頁的日曆。以 WorkoutCalendar（GymReco 日曆元件，原樣使用）為基礎：
//   - 資料：正規化紀錄 → 每天一筆的簡易 workouts（只含 libId 與顏色），WorkoutCalendar 用它畫顏色點
//   - 只有當天有運動紀錄的日期可以點，跳到那一天的單日 Stat
//   - 底色漸層、漸層樣式、動畫都和首頁日期格同步（dateTileSettings.js），統計的是目前看的那個月份
// 假設 WorkoutCalendar.jsx 放在同一個資料夾（src/components/calendar/）；放在別處的話改下面第一個 import。
import { useMemo, useState } from "react";
import { WorkoutCalendar } from "./WorkoutCalendar.jsx";
import { GRADIENT_CSS, buildGradientImage } from "../MonthGradient.jsx";
import { useDateTileSettings, TILE_GRADIENT_ALPHA, GRADIENT_ANIMATION } from "../tiles/dateTileSettings.js";
import { monthColorStats } from "../../core/monthColors.js";
import usePrefersDark from "../../core/usePrefersDark.js";
import { useLang } from "../../data/i18n.js";
import { pushRoute, dayPath } from "../shell/router.js";
import { fluidSize } from "../shell/scale.js";
import { PAD_X } from "../../tabs/TabPage.jsx";

const pad2 = (n) => String(n).padStart(2, "0");

// 視覺參數（自行調整）：漸層樣式（放射／線性）、動畫沿用首頁日期格；這裡只調「日曆上」的顯示效果
const CALENDAR_STYLE = {
  gradientAlpha: "80", // 漸層透明度（十六進位字尾，如 "80"）；null＝和日期格相同（TILE_GRADIENT_ALPHA）
  overlayLight: 20,    // 淺色模式：蓋在漸層與日曆內容之間的半透明層，底色佔幾 %（0＝不蓋；越大漸層越淡、內容越清楚）
  overlayDark: 20,     // 深色模式：同上
};

export default function StatCalendar({ records }) {
  const lang = useLang();
  const dark = usePrefersDark();
  const { gradientStyle } = useDateTileSettings();
  const [viewDate, setViewDate] = useState(() => new Date());

  // 每天一筆；exercises 依紀錄順序（存檔順序），WorkoutCalendar 依序取前 3 種顏色
  const workouts = useMemo(() => {
    const byDate = new Map();
    for (const r of records) {
      if (!byDate.has(r.date)) byDate.set(r.date, []);
      byDate.get(r.date).push({ libId: r.libId, color: r.color });
    }
    return [...byDate.entries()].map(([date, exercises]) => ({ date, exercises }));
  }, [records]);

  const monthPrefix = `${viewDate.getFullYear()}-${pad2(viewDate.getMonth() + 1)}`;
  const gradient = useMemo(() => {
    const { topColors, colorTotal } = monthColorStats(records, monthPrefix);
    return buildGradientImage(topColors, colorTotal, gradientStyle, CALENDAR_STYLE.gradientAlpha ?? TILE_GRADIENT_ALPHA);
  }, [records, monthPrefix, gradientStyle]);
  const overlay = dark ? CALENDAR_STYLE.overlayDark : CALENDAR_STYLE.overlayLight;

  const background = gradient ? (
    <>
      <style>{GRADIENT_CSS}</style>
      <span
        key={`${gradientStyle}-${monthPrefix}`} // 換月份或換樣式時重新掛載，淡入動畫才會重播
        style={{
          position: "absolute", inset: 0, backgroundImage: gradient,
          backgroundSize: gradientStyle === "linear" ? "200% 200%" : "100% 100%",
          animation: GRADIENT_ANIMATION[gradientStyle],
        }}
      />
      {/* 半透明層：疊在漸層上、日曆內容下，顏色多時內容也看得清楚；顏色跟著淺／深色模式的卡片底色 */}
      {overlay > 0 && (
        <span
          aria-hidden
          style={{ position: "absolute", inset: 0, background: `color-mix(in srgb, var(--gs-surface) ${overlay}%, transparent)` }}
        />
      )}
    </>
  ) : null;

  return (
    <div
      style={{
        position: "relative", overflow: "hidden", margin: `0 ${PAD_X}`, borderRadius: fluidSize(14, 18),
        background: "var(--gs-surface)",
        "--fs-scale": "var(--gs-fs-scale, 1)", // WorkoutCalendar 的字級倍率變數，接到 GymStats 的字級設定
      }}
    >
      <WorkoutCalendar
        workouts={workouts} library={[]} lang={lang} dark={dark}
        viewDate={viewDate} onViewDateChange={setViewDate}
        onDayClick={(date) => pushRoute(dayPath(date))}
        background={background}
      />
    </div>
  );
}

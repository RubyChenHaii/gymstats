// WorkoutCalendar.jsx：GymReco 首頁月曆（月份切換列、星期列、日期格、每日顏色點），抽成獨立元件給 GymStats 使用。
// - 不依賴任何其他檔案（只用 React），可原樣複製到 GymStats。
// - 不處理背景漸層：漸層由使用端自己畫，透過 background 參數放進月曆後方。
// - 不包外框卡片：外層請用 GymStats 自己的 Card。
//
// 用法：
//   const [viewDate, setViewDate] = useState(new Date());
//   <Card style={{ position:"relative" }}>
//     <WorkoutCalendar
//       workouts={workouts} library={library} lang="zh" dark={darkMode}
//       viewDate={viewDate} onViewDateChange={setViewDate}       // 受控：讓漸層與月曆看同一個月份（可省略，省略時自己管理）
//       onDayClick={(dateStr) => ...}                             // 只有當天有訓練才會觸發；可省略
//       background={<YourGradient viewDate={viewDate} />}         // 選填：放在月曆後方的圖層
//     />
//   </Card>
import { useMemo, useState } from "react";

// ── 主題色：與 GymReco theme.js 的 LIGHT / DARK 相同 ──────────────────
const LIGHT = { text:"#474754", label:"#8E8E93", blue:"#007AFF", red:"#FF3B30" };
const DARK  = { text:"#F2F2F7", label:"#8E8E93", blue:"#0A84FF", red:"#FF453A" };

// ── 字級：與 GymReco 的 fs() 相同；外層有設定 CSS 變數 --fs-scale 就會跟著縮放，沒有就是 1 ──
const fs = (px) => `calc(${px}px * var(--fs-scale, 1))`;

const WEEKDAY_LABELS = {
  zh: ["日","一","二","三","四","五","六"],
  en: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],
};
const MONTHS_EN = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MAX_DOTS = 3; // 每天最多顯示幾個顏色點（同色只算一次）

const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;   // m 為 0-based
const todayYmd = () => { const t = new Date(); return ymd(t.getFullYear(), t.getMonth(), t.getDate()); };

/**
 * 顏色點要用哪一個顏色：
 * - "snapshot"（預設）：照 GymReco 資料契約 §9，先讀 exercise 上的 color 快照，沒有才退回動作庫現值；
 *   動作已被刪除但有快照的紀錄也會顯示點。
 * - "library"：和 GymReco 首頁完全一樣，只讀動作庫現值；找不到動作就不顯示點。
 * 兩者只在「之後改過動作顏色」或「動作被刪除」時才看得出差別。背景漸層請用同一種來源，點和漸層才會一致。
 */
const exerciseColor = (ex, libById, colorSource) => {
  const libColor = libById.get(String(ex.libId))?.color;
  return colorSource === "library" ? libColor : (ex.color || libColor);
};

export function WorkoutCalendar({
  workouts = [],
  library = [],
  lang = "zh",
  dark = false,
  colors,                    // 選填：覆寫部分主題色，例如 { blue:"#..." }
  viewDate: viewDateProp,    // 選填：受控模式的目前月份（Date，任一天皆可）
  onViewDateChange,          // 選填：受控模式的月份切換回呼
  onDayClick,                // 選填：(dateStr: "YYYY-MM-DD") => void
  colorSource = "snapshot",  // "snapshot" | "library"，見上方說明
  background = null,         // 選填：放在月曆後方的圖層（例如 GymStats 的漸層）
  style,                     // 選填：最外層 style
}) {
  const C = { ...(dark ? DARK : LIGHT), ...colors };
  const isZh = lang === "zh";

  // 月份：有傳 viewDate 就是受控，沒傳就自己管理
  const [innerViewDate, setInnerViewDate] = useState(() => new Date());
  const viewDate = viewDateProp ?? innerViewDate;
  const setViewDate = (d) => { if (viewDateProp === undefined) setInnerViewDate(d); onViewDateChange?.(d); };

  const yr = viewDate.getFullYear(), mo = viewDate.getMonth();
  const firstDay = new Date(yr, mo, 1).getDay();
  const dim = new Date(yr, mo + 1, 0).getDate();
  const todStr = todayYmd();

  // 每天的顏色點：依存檔順序（workouts 陣列是新→舊，反轉後才是存檔順序），同色只算一次，最多 MAX_DOTS 個
  const dotsByDate = useMemo(() => {
    const libById = new Map(library.map(l => [String(l.id), l]));
    const map = {};
    [...workouts].reverse().forEach(w => {
      if (!map[w.date]) map[w.date] = [];
      const dots = map[w.date];
      for (const ex of w.exercises || []) {
        if (dots.length >= MAX_DOTS) break;
        const color = exerciseColor(ex, libById, colorSource);
        if (color && !dots.includes(color)) dots.push(color);
      }
    });
    return map;
  }, [workouts, library, colorSource]);

  // 有訓練的日子（即使一個點都顯示不出來，例如動作已刪除又沒快照，仍然可以點）
  const workoutDates = useMemo(() => new Set(workouts.map(w => w.date)), [workouts]);

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= dim; d++) cells.push(d);

  const navBtn = { background:"none", border:"none", cursor:"pointer", fontSize:fs(20), color:C.blue, padding:"0 4px", lineHeight:1 };
  const dowColor = (dow) => dow === 0 ? C.red : dow === 6 ? `${C.blue}99` : null;

  return (
    <div style={{ position:"relative", ...style }}>
      {/* 背景圖層：必須是 positioned 元素才能壓在下方；內容另外包一層 zIndex:1，否則會被背景蓋過 */}
      {background && (
        <div style={{ position:"absolute", inset:0, zIndex:0, pointerEvents:"none", borderRadius:"inherit", overflow:"hidden" }}>
          {background}
        </div>
      )}
      <div style={{ position:"relative", zIndex:1 }}>
        {/* 月份切換列 */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"14px 16px 10px" }}>
          <button type="button" aria-label={isZh ? "上個月" : "Previous month"} onClick={() => setViewDate(new Date(yr, mo - 1, 1))} style={navBtn}>‹</button>
          <span style={{ fontSize:fs(15), fontWeight:700, color:C.text }}>
            {isZh ? `${yr} 年 ${mo + 1} 月` : `${MONTHS_EN[mo]} ${yr}`}
          </span>
          <button type="button" aria-label={isZh ? "下個月" : "Next month"} onClick={() => setViewDate(new Date(yr, mo + 1, 1))} style={navBtn}>›</button>
        </div>

        {/* 星期列 */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", padding:"0 10px 6px" }}>
          {(WEEKDAY_LABELS[lang] || WEEKDAY_LABELS.en).map((d, i) => (
            <div key={d} style={{ textAlign:"center", fontSize:fs(11), fontWeight:600, color:dowColor(i) || C.label, padding:"2px 0" }}>{d}</div>
          ))}
        </div>

        {/* 日期格 */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", padding:"0 10px 14px", gap:"2px 0" }}>
          {cells.map((day, idx) => {
            if (!day) return <div key={`_${idx}`} />;
            const ds = ymd(yr, mo, day);
            const hasWorkout = workoutDates.has(ds);
            const dots = dotsByDate[ds] || [];
            const isToday = ds === todStr;
            const dow = (firstDay + day - 1) % 7;
            const clickable = hasWorkout && !!onDayClick;
            return (
              <div key={day} onClick={() => clickable && onDayClick(ds)}
                style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3, padding:"4px 2px", cursor:clickable ? "pointer" : "default", borderRadius:10 }}>
                <span style={{ fontSize:fs(13), fontWeight:isToday ? 700 : 400, width:26, height:26, display:"flex", alignItems:"center", justifyContent:"center", borderRadius:"50%",
                  background:isToday ? C.blue : "transparent",
                  color:isToday ? "#fff" : (dowColor(dow) || C.text) }}>
                  {day}
                </span>
                {hasWorkout && (
                  <div style={{ display:"flex", gap:2, justifyContent:"center", flexWrap:"wrap", maxWidth:28 }}>
                    {dots.map(color => (
                      <div key={color} style={{ width:5, height:5, borderRadius:"50%", background:color }} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

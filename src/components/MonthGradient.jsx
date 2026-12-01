// ── MonthGradient.jsx ─────────────────────────────────────────────
// 從 GymReco 首頁月曆抽出的「本月運動漸層底色」，整合在單一檔案，供 GymStats 的 Graph 元件使用。
//
// 內容：
//   1. calcMonthColorStats   本月「顏色 → 出現天數」統計（對應 GymReco App.jsx 的 monthColorStats）
//   2. buildGradientImage    依統計結果組出 linear / conic 的 CSS 漸層字串（對應 HomeTab.jsx Calendar 內的組裝邏輯）
//   3. useGradientSettings   漸層模式 / 形狀設定，含 localStorage 持久化
//   4. GradientToggle        調整漸層樣式的開關（動態 / 簡約 / 關閉；線性 / 放射狀）
//   5. MonthGradientCard     套用漸層底色的卡片，上方顯示「本日日期」，內容放在 children
//
// 用法範例：
//   const { mode, setMode, style, setStyle } = useGradientSettings();
//   <MonthGradientCard workouts={workouts} library={library} gradientMode={mode} gradientStyle={style}>
//     <YourGraph />
//   </MonthGradientCard>
//   <GradientToggle mode={mode} onModeChange={setMode} style={style} onStyleChange={setStyle} />
//
// 資料需求（依 GymReco 資料契約 schemaVersion 1）：
//   workouts[].date："YYYY-MM-DD"；workouts[].exercises[].color（紀錄當下的快照，hex）；
//   快照缺少時退回 library[].color；兩者都沒有或不是 6 碼 hex 的就略過。

import { useState, useMemo, useCallback } from "react";

// ── 常數 ──────────────────────────────────────────────────────────
export const GRADIENT_MODES  = ["animated", "static", "off"];
export const GRADIENT_STYLES = ["linear", "conic"];

const GRADIENT_ALPHA = "47";   // 十六進位透明度後綴，約 28%（與 GymReco 的 CALENDAR_GRADIENT_ALPHA 相同）
const TOP_COLORS     = 4;      // 最多取前 4 種顏色
const HEX6           = /^#[0-9a-fA-F]{6}$/;   // 透明度是直接接在 6 碼 hex 後面，其他格式會失效，所以先過濾

const KEY_MODE  = "gs_gradientMode";    // 刻意不用 GymReco 的 wt_ 開頭：兩個 App 若同網域，localStorage 是共用的
const KEY_STYLE = "gs_gradientStyle";

const pad2 = (n) => String(n).padStart(2, "0");

// ── 1. 本月顏色統計 ───────────────────────────────────────────────
// 規則同 GymReco：同一天內同一種顏色只算 1 天；依出現天數排序，取前 4 種
// 回傳 { topColors: [[color, days], ...], colorTotal }
// 顏色來源：exercise 上的快照優先（GymStats 資料契約），缺少才退回動作庫現值
// ※ GymReco 本身讀的是動作庫「現值」。若想與 GymReco 首頁完全一致，把下面的 ex.color ?? 拿掉即可
export const calcMonthColorStats = (workouts, library, viewDate = new Date()) => {
  const prefix = `${viewDate.getFullYear()}-${pad2(viewDate.getMonth() + 1)}`;
  const libColor = new Map((library || []).map((l) => [String(l.id), l.color]));

  // 依日期分組；workouts 是「新存的在前」，reverse 後同日內由舊到新，與 GymReco 的顏色排序一致
  const byDate = new Map();
  [...(workouts || [])].reverse().forEach((w) => {
    if (typeof w.date !== "string" || !w.date.startsWith(prefix)) return;
    if (!byDate.has(w.date)) byDate.set(w.date, new Set());
    const seen = byDate.get(w.date);
    (w.exercises || []).forEach((ex) => {
      const c = ex.color ?? libColor.get(String(ex.libId));
      if (c && HEX6.test(c)) seen.add(c);
    });
  });

  const dayCount = {};
  [...byDate.keys()].sort().forEach((date) => {
    byDate.get(date).forEach((c) => { dayCount[c] = (dayCount[c] || 0) + 1; });
  });

  const topColors = Object.entries(dayCount).sort((a, b) => b[1] - a[1]).slice(0, TOP_COLORS);
  const colorTotal = topColors.reduce((sum, [, count]) => sum + count, 0);
  return { topColors, colorTotal };
};

// ── 2. 組出 CSS 漸層字串 ──────────────────────────────────────────
// 每種顏色的色標位置 = 它在總天數中所佔區間的「中點」
// linear：135 度斜向；conic：從 --gs-grad-angle 起算（動態模式下由 CSS 動畫旋轉），最後補一個回到第一色的 360deg 色標讓首尾相接
export const buildGradientImage = (topColors, colorTotal, gradientStyle = "linear", alpha = GRADIENT_ALPHA) => {
  if (!topColors || topColors.length === 0 || colorTotal <= 0) return null;
  let cum = 0;
  if (gradientStyle === "conic") {
    const stops = topColors.map(([color, count]) => {
      const frac = count / colorTotal;
      const posDeg = ((cum + frac / 2) * 360).toFixed(1);
      cum += frac;
      return `${color}${alpha} ${posDeg}deg`;
    });
    stops.push(`${topColors[0][0]}${alpha} 360deg`);
    return `conic-gradient(from var(--gs-grad-angle, 0deg), ${stops.join(", ")})`;
  }
  const stops = topColors.map(([color, count]) => {
    const frac = count / colorTotal;
    const pos = ((cum + frac / 2) * 100).toFixed(1);
    cum += frac;
    return `${color}${alpha} ${pos}%`;
  });
  return `linear-gradient(135deg, ${stops.join(", ")})`;
};

// ── 3. 設定（含持久化）────────────────────────────────────────────
// 儲存格式與 GymReco 相同（JSON 字串）；讀到不認得的值就退回預設
const readSetting = (key, allowed, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return allowed.includes(v) ? v : fallback;
  } catch (e) {
    return fallback;
  }
};
const writeSetting = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch (e) { console.warn("localStorage write failed:", e); }
};

export function useGradientSettings({ defaultMode = "animated", defaultStyle = "linear" } = {}) {
  const [mode,  setModeState]  = useState(() => readSetting(KEY_MODE,  GRADIENT_MODES,  defaultMode));
  const [style, setStyleState] = useState(() => readSetting(KEY_STYLE, GRADIENT_STYLES, defaultStyle));
  const setMode  = useCallback((v) => { setModeState(v);  writeSetting(KEY_MODE,  v); }, []);
  const setStyle = useCallback((v) => { setStyleState(v); writeSetting(KEY_STYLE, v); }, []);
  return { mode, setMode, style, setStyle };
}

// ── 4. 樣式開關 ───────────────────────────────────────────────────
const LABELS = {
  zh: { animated:"動態漸層", static:"簡約漸層", off:"關閉", linear:"線性", conic:"放射狀" },
  en: { animated:"Animated", static:"Simple",   off:"Off",  linear:"Linear", conic:"Radial" },
};
const DEFAULT_THEME = { blue:"#007AFF", text:"#474754", sep:"#E5E5EA" };

function Segmented({ options, value, onChange, disabled, theme }) {
  return (
    <div style={{ display:"flex", gap:8, opacity: disabled ? 0.4 : 1, transition:"opacity 0.2s" }}>
      {options.map(({ value: v, label }) => {
        const active = value === v;
        return (
          <button key={v} disabled={disabled} onClick={() => onChange(v)}
            style={{ flex:1, padding:"9px 10px", borderRadius:10, fontSize:13, fontWeight:600, boxSizing:"border-box",
              cursor: disabled ? "not-allowed" : "pointer", fontFamily:"inherit",
              background: active ? theme.blue : "none", color: active ? "#fff" : theme.text,
              border: active ? "none" : `1px solid ${theme.sep}` }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

// 兩排分段選擇器：上排選模式（動態 / 簡約 / 關閉），下排選形狀（線性 / 放射狀，模式為「關閉」時停用）
// theme 可傳入 { blue, text, sep }，沒傳就用 GymReco 淺色主題的色值
export function GradientToggle({ mode, onModeChange, style, onStyleChange, lang = "zh", theme = DEFAULT_THEME }) {
  const L = LABELS[lang] || LABELS.zh;
  const th = { ...DEFAULT_THEME, ...theme };
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
      <Segmented theme={th} value={mode} onChange={onModeChange}
        options={GRADIENT_MODES.map((v) => ({ value:v, label:L[v] }))} />
      <Segmented theme={th} value={style} onChange={onStyleChange} disabled={mode === "off"}
        options={GRADIENT_STYLES.map((v) => ({ value:v, label:L[v] }))} />
    </div>
  );
}

// ── 5. 漸層卡片 ───────────────────────────────────────────────────
// 動畫所需的 keyframes。conic 的旋轉靠 @property 註冊 --gs-grad-angle 讓角度可以被動畫化
// （需要 Safari 16.4+ / Chrome 85+；不支援時 conic 仍會顯示，只是不旋轉）
export const GRADIENT_CSS = `
@property --gs-grad-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
@keyframes gs-grad-flow { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
@keyframes gs-grad-fadein { from { opacity: 0; } to { opacity: 1; } }
@keyframes gs-grad-conic-spin { to { --gs-grad-angle: 360deg; } }
`;

const WEEKDAY_CN = ["週日","週一","週二","週三","週四","週五","週六"];
const WEEKDAY_EN = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS_EN  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const fmtToday = (d, lang) => lang === "en"
  ? `${WEEKDAY_EN[d.getDay()]}, ${MONTHS_EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
  : `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日　${WEEKDAY_CN[d.getDay()]}`;

// viewDate：漸層統計的月份，預設為本月
// today：上方顯示的日期，預設為今天（與 viewDate 無關）
// background：卡片底色（漸層疊在它上面），GymReco 用 theme.card
// showDate=false 可隱藏上方日期列
export function MonthGradientCard({
  workouts, library, viewDate, today,
  gradientMode = "animated", gradientStyle = "linear",
  showDate = true, lang = "zh",
  background = "#FFFFFF", dateColor = "#474754",
  style = {}, children,
}) {
  const view = viewDate || new Date();
  const yr = view.getFullYear(), mo = view.getMonth();

  const { topColors, colorTotal } = useMemo(
    () => calcMonthColorStats(workouts, library, new Date(yr, mo, 1)),
    [workouts, library, yr, mo]
  );

  const gradientImage = gradientMode === "off" ? null : buildGradientImage(topColors, colorTotal, gradientStyle);
  const animated = gradientMode === "animated";
  const isLinear = gradientStyle !== "conic";

  const animation = animated
    ? (isLinear
        ? "gs-grad-flow 12s ease infinite, gs-grad-fadein 0.6s ease"
        : "gs-grad-conic-spin 18s linear infinite, gs-grad-fadein 0.6s ease")
    : "gs-grad-fadein 0.6s ease";

  return (
    <div style={{ position:"relative", overflow:"hidden", borderRadius:16, background, ...style }}>
      <style>{GRADIENT_CSS}</style>
      {gradientImage && (
        <div
          key={`${yr}-${mo}-${gradientStyle}`}   // 換月份或換形狀時重新掛載，淡入動畫才會重播
          style={{
            position:"absolute", inset:0, zIndex:0, pointerEvents:"none",
            backgroundImage: gradientImage,
            backgroundSize: isLinear && animated ? "200% 200%" : "100% 100%",
            animation,
          }}
        />
      )}
      <div style={{ position:"relative", zIndex:1 }}>
        {showDate && (
          <div style={{ textAlign:"center", padding:"14px 16px 10px", fontSize:15, fontWeight:700, color:dateColor }}>
            {fmtToday(today || new Date(), lang)}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

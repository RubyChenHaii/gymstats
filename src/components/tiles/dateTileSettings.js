// dateTileSettings.js：首頁日期格的設定（漸層樣式、字體）。About 分頁改、DateTile 讀。
// 儲存：漸層樣式沿用 MonthGradient 的 gs_gradientStyle；字體存 gs_date_font。
// 字體是 font-family 清單，各系統用第一個找得到的：第一個給 iOS，第二個給 Android，最後是備援。
// 清單裡的字體沒有中文字，中文星期會用系統的中文字體。
import { useState } from "react";
import { useGradientSettings } from "../MonthGradient.jsx";
import { readJSON, writeJSON } from "../../core/storage.js";

// 每個字體一組樣式，調一個不會影響其他的：
//   weekdaySize／weekdayWeight  星期的字級與粗細
//   dateSize／dateMax           日期的字級（px）與上限（外殼寬度的百分比），實際取兩者較小的
//   dateWeight                  日期粗細
//   lineHeight／gap             行高；兩行間距（px，負值拉近）
//   stroke                      日期白框（px，看得到的約一半）
export const DATE_FONTS = [
  {
    id: "default", labelKey: "dateFontDefault", family: "Futura, 'Gill Sans', sans-serif",
    weekdaySize: 24, weekdayWeight: 400,
    dateSize: 50, dateMax: 12.6, dateWeight: 400,
    lineHeight: 1.5, gap: 0, stroke: 2,
  },
  {
    id: "typewriter", labelKey: "dateFontTypewriter", family: "'American Typewriter', serif-monospace, serif",
    weekdaySize: 24, weekdayWeight: 400,
    dateSize: 50, dateMax: 12.6, dateWeight: 600,
    lineHeight: 1.5, gap: 2, stroke: 2,
  },
  {
    id: "artistic", labelKey: "dateFontArtistic", family: "Didot, serif",
    weekdaySize: 24, weekdayWeight: 400,
    dateSize: 55, dateMax: 12.6, dateWeight: 700,
    lineHeight: 1.5, gap: 2, stroke: 1.5,
  },
];

const FONT_KEY = "gs_date_font";
const findFont = (id) => DATE_FONTS.find((f) => f.id === id) || DATE_FONTS[0];

export function useDateTileSettings() {
  const { style: gradientStyle, setStyle: setGradientStyle } = useGradientSettings({ defaultStyle: "conic" });
  const [fontId, setFontState] = useState(() => findFont(readJSON(FONT_KEY, "default")).id);
  const setFontId = (id) => { writeJSON(FONT_KEY, id); setFontState(id); };
  return { gradientStyle, setGradientStyle, fontId, setFontId, look: findFont(fontId) };
}

export const TILE_GRADIENT_ALPHA = "B3"; // 約 70%
export const GRADIENT_ANIMATION = {
  conic: "gs-grad-conic-spin 18s linear infinite, gs-grad-fadein 0.6s ease",
  linear: "gs-grad-flow 12s ease infinite, gs-grad-fadein 0.6s ease",
};

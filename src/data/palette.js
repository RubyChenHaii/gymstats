// palette.js：色盤三種變化（PRD 4.1.1 Color Palette v1）。色碼尚未鎖定，可在這裡調整。
// 只用於顯示；成就等邏輯判斷仍然只看主色（constants.js 的 COLOR_OPTS）。
//   accent1：圖表中區分第二組資料   accent2：Tile 底色
const PALETTE = {
  "#FF6B6B": { accent1: "#FF9999", accent2: "#F5DADA" },
  "#EA0000": { accent1: "#EA6565", accent2: "#EAD2D2" },
  "#FF9500": { accent1: "#FFB347", accent2: "#F5E1CC" },
  "#FFCC00": { accent1: "#E6B800", accent2: "#F5EBCB" },
  "#34C759": { accent1: "#69D982", accent2: "#D7EEDC" },
  "#5AC8FA": { accent1: "#83D7FB", accent2: "#D8EDF5" },
  "#007AFF": { accent1: "#4D9BFF", accent2: "#D4E4F5" },
  "#5856D6": { accent1: "#8583E5", accent2: "#DEDEF2" },
  "#AF52DE": { accent1: "#C17BE5", accent2: "#EBDCF2" },
  "#8E8E93": { accent1: "#B0B0B5", accent2: "#E3E3E5" },
};
const GREY = "#8E8E93";

// color 為 null（顏色未知）時用灰色
export const variantsOf = (color) => {
  const main = PALETTE[color] ? color : GREY;
  return { main, ...PALETTE[main] };
};

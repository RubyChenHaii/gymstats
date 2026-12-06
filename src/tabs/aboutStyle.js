// aboutStyle.js：About 分頁的外觀參數（UI_draft_8）。要調顏色、尺寸改這裡就好。
// 尺寸 [最小, 最大] 會經過 fluidSize（外殼寬 375～440px）；字級是 px，會乘上使用者的字級倍率。
import usePrefersDark from "../core/usePrefersDark.js";

const LIGHT = {
  card: "#F2F2F2",          // 卡片底色
  button: "#CCCCCC",        // 未選取的按鈕、回到 GymSuite
  buttonText: "#000000",
  selected: "#A4B7E1",      // 選取中的按鈕
  selectedText: "#000000",
  primary: "#A4B7E1",       // 選擇備份檔案
  primaryText: "#FFFFFF",
  outlineBg: "#E8E8E8",     // 外框按鈕底色
  outline: "#999999",       // 灰色外框按鈕的框線與文字
  danger: "#FF5C6C",        // 清除、重設
  link: "#007AFF",          // 回到 GymSuite 的文字與箭頭
  title: "#808080",         // 區段標題
  dim: "#808080",           // 次要文字
  line: "#999999",          // 分隔線
  iconShadow: "0 0 10px rgba(0,0,0,0.45)",
};

const DARK = {
  card: "#2C2C2E",
  button: "#48484A",
  buttonText: "#F2F2F7",
  selected: "#4A5F8F",
  selectedText: "#FFFFFF",
  primary: "#4A5F8F",
  primaryText: "#FFFFFF",
  outlineBg: "#3A3A3C",
  outline: "#8E8E93",
  danger: "#FF6B78",
  link: "#0A84FF",
  title: "#8E8E93",
  dim: "#A1A1A8",
  line: "#5A5A5E",
  iconShadow: "0 0 10px rgba(0,0,0,0.8)",
};

export const useAboutColors = () => (usePrefersDark() ? DARK : LIGHT);

export const ABOUT_STYLE = {
  sectionTitleSize: 15,
  sectionGap: [18, 22],      // 區段標題上方
  titleGap: [6, 8],          // 區段標題下方
  cardRadius: [15, 25],       // 卡片圓角
  cardPad: [10, 12],         // 卡片內距
  cardGap: [10, 12],         // 資料管理兩張卡之間
  buttonRadius: [12, 14],
  buttonHeight: [30, 40],    // 語言與顯示設定的按鈕
  buttonGap: [8, 10],
  buttonTextSize: 14,
  // 簡介卡
  introIcon: [60, 70],
  introIconRadius: [14, 18],
  introTitleSize: 20,
  introTextSize: 12,
  introLineHeight: 1.8,
  // 連結
  linkIcon: [35, 38],
  linkIconRadius: [10, 12],
  linkTitleSize: 14,
  linkUrlSize: 12,
  // 資料管理
  dataTitleSize: 14,
  dataTextSize: 11,
  dataButtonWidth: [124, 142],
  dataButtonHeight: [38, 42],
  dataButtonTextSize: 13,
};

// confettiStyle.js：取得成就時的彩花樣式（四種稀有度各一組，數值自行調整）
// 彩花從畫面左下角與右下角往內上方噴出。

export const CONFETTI_COMMON = {
  zIndex: 300,                  // 要高於 BottomSheet（200）
  respectReducedMotion: true,   // 系統開啟「減少動態效果」時不播放
};

// count        每一波、每一側的片數
// waves        噴幾波
// waveGapMs    每波間隔
// speed        初速範圍（px/s，以 800px 高的畫面為基準，依實際高度縮放）
// angle        噴射仰角範圍（度；0＝水平往內、90＝正上方）
// gravity      重力（px/s²）
// drag         空氣阻力（越大停得越快、飄落越慢）
// size         紙片大小範圍（px）
// spin         旋轉速度上限（弧度/s）
// durationMs   一波從噴出到完全消失的時間
// fadeMs       最後淡出的時間
// shapes       "rect"｜"circle"｜"strip"｜"star"（同一個名稱寫多次＝提高比例）
// colors       顏色清單
export const CONFETTI_STYLE = {
  bronze: {
    count: 30, waves: 1, waveGapMs: 0,
    speed: [1300, 2000], angle: [50, 80], gravity: 900, drag: 2.5,
    size: [6, 10], spin: 8, durationMs: 2400, fadeMs: 500,
    shapes: ["rect", "rect", "circle"],
    colors: ["#A65332", "#D98E5F", "#F2C6A0", "#FF9500"],
  },
  silver: {
    count: 50, waves: 1, waveGapMs: 0,
    speed: [1500, 2300], angle: [48, 82], gravity: 900, drag: 2.5,
    size: [6, 11], spin: 9, durationMs: 2800, fadeMs: 500,
    shapes: ["rect", "circle", "strip"],
    colors: ["#8D99A8", "#C9D2DD", "#FFFFFF", "#5AC8FA"],
  },
  gold: {
    count: 60, waves: 2, waveGapMs: 280,
    speed: [1700, 2700], angle: [48, 84], gravity: 900, drag: 2.5,
    size: [7, 12], spin: 10, durationMs: 3000, fadeMs: 500,
    shapes: ["rect", "strip", "circle", "star"],
    colors: ["#FFCC00", "#B8860B", "#FFE680", "#FF9500", "#FFFFFF"],
  },
  platinum: {
    count: 60, waves: 3, waveGapMs: 280,
    speed: [1700, 2800], angle: [45, 86], gravity: 850, drag: 2.5,
    size: [7, 13], spin: 11, durationMs: 3400, fadeMs: 500,
    shapes: ["rect", "strip", "star", "star", "circle"],
    colors: ["#4F9691", "#8FE3DA", "#FFFFFF", "#AF52DE", "#5AC8FA", "#FFCC00"],
  },
};

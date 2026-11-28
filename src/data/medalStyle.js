// ── 成就的視覺設定：稀有度顏色、icon 路徑 ─────────────────────────
// icon 放在 public/medal-icons/（64×64 方形 PNG，圓形裁切由 MedalIcon 用 CSS 處理）：
//   <成就 id>.png        該成就專屬的 icon
//   _default-bronze.png、_default-silver.png、_default-gold.png、_default-platinum.png   各稀有度的預設獎牌
// 底線開頭是為了不跟成就 id 撞名。找不到專屬 icon 就用預設圖；預設圖也沒有時，MedalIcon 顯示稀有度色塊。

export const RARITY_COLOR = { bronze: "#A65332", silver: "#8D99A8", gold: "#B8860B", platinum: "#4F9691" };

const BASE = `${process.env.PUBLIC_URL || ""}/medal-icons`;
export const customIconUrl = (id) => `${BASE}/${encodeURIComponent(id)}.png`;
export const defaultIconUrl = (rarity) => `${BASE}/_default-${rarity}.png`;

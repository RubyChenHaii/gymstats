import { useEffect, useState } from "react";
import { RARITY_COLOR, customIconUrl, defaultIconUrl } from "../data/medalStyle.js";

// 成就 icon（圓形）：依序嘗試 專屬 icon → 稀有度預設圖 → 稀有度色塊。
// size 建議用 32、64、96（64 的整數倍或因數），pixel art 縮放才不會邊緣不均。
// onStatus（選填，請傳穩定的函式，例如 setState）會收到 "custom"｜"default"｜"placeholder"，成就工具用它顯示目前用的是哪一種。
const STAGES = ["custom", "default", "placeholder"];

function IconInner({ id, rarity, size, alt, onStatus }) {
  const [stage, setStage] = useState(0);
  const status = STAGES[stage];
  useEffect(() => { if (onStatus) onStatus(status); }, [status, onStatus]);

  const box = { width: size, height: size, borderRadius: "50%", flex: "0 0 auto", display: "inline-block", overflow: "hidden", verticalAlign: "middle" };
  if (stage >= 2) {
    return <span role="img" aria-label={alt} data-icon="placeholder" style={{ ...box, background: RARITY_COLOR[rarity] || "#8E8E93" }} />;
  }
  return (
    <img
      src={stage === 0 ? customIconUrl(id) : defaultIconUrl(rarity)}
      width={size} height={size} alt={alt} draggable={false} data-icon={status}
      onError={() => setStage((s) => s + 1)}
      style={{ ...box, imageRendering: "pixelated", objectFit: "cover" }}
    />
  );
}

// id 或稀有度改變時整個重來（重新從專屬 icon 開始找）
export default function MedalIcon({ id, rarity, size = 32, alt = "", onStatus }) {
  return <IconInner key={`${id}|${rarity}`} id={id} rarity={rarity} size={size} alt={alt} onStatus={onStatus} />;
}

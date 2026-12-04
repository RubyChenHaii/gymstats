// IdealMenu.jsx：理想區間 Tile 長按後跳出的選單（底部彈窗）
// 內容：小／大樣式（圖像化，和首頁 Tile 選單同一組元件）、編輯理想區間、清除全部、取消。
// 彈窗做法和 TileMenu 相同：portal 放進外殼根節點、開啟後 guardMs 內不接受點擊（避免長按放開的 click 落在彈窗上）。
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { T, useLang } from "../../data/i18n.js";
import { fluidSize, fs } from "../shell/scale.js";
import { Row, SizePicker, SHEET } from "./TileMenu.jsx";

const CSS = `
@keyframes gs-sheet-up { from { transform: translateY(100%); } to { transform: none; } }
@keyframes gs-sheet-fade { from { opacity: 0; } to { opacity: 1; } }
`;

// size：目前樣式；hasRows：有沒有設定（沒有就不顯示「清除全部」）
export default function IdealMenu({ size, hasRows, onSize, onEdit, onClear, onRemove, onClose }) {
  const t = T[useLang()];
  const [live, setLive] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setLive(true), SHEET.guardMs);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const target = document.querySelector("[data-gs-shell-root]") || document.body;
  return createPortal(
    <div
      role="presentation"
      onClick={() => { if (live) onClose(); }}
      style={{
        position: "absolute", inset: 0, zIndex: 3, display: "flex", flexDirection: "column", justifyContent: "flex-end",
        background: SHEET.backdrop, pointerEvents: live ? "auto" : "none",
        animation: `gs-sheet-fade ${SHEET.slideMs}ms ease`,
      }}
    >
      <style>{CSS}</style>
      <div
        role="dialog" aria-modal="true" aria-label={t.idealTitle}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxHeight: SHEET.maxHeight, overflowY: "auto", overscrollBehavior: "contain",
          padding: `${fluidSize(...SHEET.padding)} ${fluidSize(...SHEET.padding)} calc(${fluidSize(...SHEET.padding)} + env(safe-area-inset-bottom))`,
          background: "var(--gs-bg)", color: "var(--gs-fg)",
          borderTopLeftRadius: fluidSize(...SHEET.radius), borderTopRightRadius: fluidSize(...SHEET.radius),
          animation: `gs-sheet-up ${SHEET.slideMs}ms ease`,
        }}
      >
        <div style={{ marginBottom: fluidSize(10, 12), fontSize: fs(15), fontWeight: 600, color: "var(--gs-fg-dim)" }}>{t.idealTitle}</div>
        <SizePicker value={size} onChange={onSize} t={t} />
        <Row title={`${t.idealMenuEdit} ›`} onClick={onEdit} />
        {hasRows && <Row title={t.idealMenuClear} danger onClick={onClear} />}
        <Row title={t.tileMenuRemove} danger onClick={onRemove} />
        <Row title={t.tileMenuCancel} onClick={onClose} />
      </div>
    </div>,
    target
  );
}

// ShellSheet.jsx：把共用的 BottomSheet 接到 GymStats 外殼上。BottomSheet 本身不改。
// - portal 放進外殼根節點（蓋過導覽列、吃得到字級設定）
// - Esc 關閉
// - guard：長按開啟的選單用。剛開啟時不接受點擊，避免手指放開的 click 把彈窗關掉
// - 內容區：內距、捲動、底部安全區
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BottomSheet } from "./BottomSheet.jsx";
import { fluidSize } from "./shell/scale.js";

const GUARD_MS = 350;
const PAD = [14, 18]; // 內容區內距（fluidSize）

export default function ShellSheet({ title, onClose, guard = false, children }) {
  const [live, setLive] = useState(!guard);

  useEffect(() => {
    if (!guard) return undefined;
    const id = setTimeout(() => setLive(true), GUARD_MS);
    return () => clearTimeout(id);
  }, [guard]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pad = fluidSize(...PAD);
  const target = document.querySelector("[data-gs-shell-root]") || document.body;
  return createPortal(
    <div style={{ pointerEvents: live ? "auto" : "none" }} onClick={(e) => e.stopPropagation()}>
      <BottomSheet open title={title} onClose={onClose}>
        <div
          style={{
            flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain",
            padding: `${pad} ${pad} calc(${pad} + env(safe-area-inset-bottom))`, color: "var(--gs-fg)",
          }}
        >
          {children}
        </div>
      </BottomSheet>
    </div>,
    target
  );
}

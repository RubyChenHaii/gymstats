// useLongPress.js：Tile 的長按手勢（G3）
// 手指／滑鼠按住 holdMs 不動就觸發；按住期間移動超過 moveTolerance（在捲動）或被瀏覽器接手（pointercancel）就取消。
// 觸發後放開手指產生的 click 會被擋掉（否則會同時進入該 Tile 的詳細頁）。
// 桌機另外支援右鍵：開發時方便測試。
// 用法：const press = useLongPress(onLongPress); <div {...press} />；onLongPress 沒給就回傳空物件。
import { useEffect, useRef } from "react";

export const LONG_PRESS = {
  holdMs: 450,        // 按住多久觸發
  moveTolerance: 8,   // 按住期間移動超過幾 px 視為在捲動
};

export default function useLongPress(onLongPress) {
  const timer = useRef(null);
  const origin = useRef(null);
  const fired = useRef(false);
  const pointerType = useRef("touch");
  const callback = useRef(onLongPress);
  callback.current = onLongPress;

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = null;
    origin.current = null;
  };
  useEffect(() => cancel, []);

  if (!onLongPress) return {};

  const fire = () => {
    try { navigator.vibrate?.(10); } catch { /* 略過 */ }
    callback.current();
  };

  return {
    onPointerDown: (e) => {
      pointerType.current = e.pointerType;
      if (e.pointerType === "mouse" && e.button !== 0) return; // 右鍵由 contextmenu 處理
      cancel();
      fired.current = false;
      origin.current = { x: e.clientX, y: e.clientY };
      timer.current = setTimeout(() => {
        timer.current = null;
        origin.current = null;
        fired.current = true;
        fire();
      }, LONG_PRESS.holdMs);
    },
    onPointerMove: (e) => {
      if (!origin.current) return;
      if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > LONG_PRESS.moveTolerance) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onContextMenu: (e) => {
      e.preventDefault(); // 擋掉瀏覽器自己的長按／右鍵選單
      if (pointerType.current === "mouse") { cancel(); fire(); }
    },
    onClickCapture: (e) => {
      if (!fired.current) return;
      fired.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}

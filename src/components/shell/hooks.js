// hooks.js：外殼用的3個 hook（PRD A3）
import { useEffect, useState } from "react";

// 1) 可視範圍（鍵盤開啟時會縮小）。iOS 開鍵盤時可能會把可視範圍往下推，所以連 top 一起回傳。
const readViewport = () => {
  const vv = window.visualViewport;
  return vv
    ? { height: Math.round(vv.height), top: Math.round(vv.offsetTop) }
    : { height: window.innerHeight, top: 0 };
};

export function useVisualViewport() {
  const [vp, setVp] = useState(readViewport);
  useEffect(() => {
    const update = () => setVp((prev) => {
      const next = readViewport();
      return prev.height === next.height && prev.top === next.top ? prev : next;
    });
    const vv = window.visualViewport;
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    if (vv) { vv.addEventListener("resize", update); vv.addEventListener("scroll", update); }
    update();
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      if (vv) { vv.removeEventListener("resize", update); vv.removeEventListener("scroll", update); }
    };
  }, []);
  return vp;
}

// 2) 是否有「文字輸入框」取得焦點（導覽列依這個隱藏，不依鍵盤高度判斷）
const NON_TEXT_INPUT_TYPES = new Set([
  "button", "submit", "reset", "checkbox", "radio", "range", "file", "color", "image", "hidden",
]);

export const isTextEntry = (el) => {
  if (!el || el === document.body) return false;
  if (el.tagName === "TEXTAREA") return !el.readOnly && !el.disabled;
  if (el.tagName === "INPUT") {
    return !NON_TEXT_INPUT_TYPES.has((el.type || "text").toLowerCase()) && !el.readOnly && !el.disabled;
  }
  return el.isContentEditable === true;
};

// 聚焦的輸入框被移除時不會觸發 focusout，所以事件之外再用 MutationObserver 重新檢查，
// 三者共同維護，不然導覽列可能永遠消失。
export function useTextInputFocused() {
  const [focused, setFocused] = useState(() => isTextEntry(document.activeElement));
  useEffect(() => {
    const update = () => setFocused(isTextEntry(document.activeElement));
    // focusout 當下 activeElement 還是舊的（或 body），延後一個 tick 再讀
    const onFocusOut = () => setTimeout(update, 0);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", onFocusOut);
    const mo = new MutationObserver(update);
    mo.observe(document.body, { childList: true, subtree: true });
    update();
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onFocusOut);
      mo.disconnect();
    };
  }, []);
  return focused;
}

// 3) 擋住雙指縮放（PRD A2）：iOS 10 起 Safari 會忽略 viewport 的 maximum-scale，只能自己擋。
//    App 用內建字級切換取代縮放。只擋「兩指以上」的手勢，單指捲動與點擊不受影響。
export function useBlockPinchZoom() {
  useEffect(() => {
    const stop = (e) => e.preventDefault();
    const onTouchMove = (e) => { if (e.touches.length > 1) e.preventDefault(); };
    const opts = { passive: false };
    document.addEventListener("gesturestart", stop, opts);
    document.addEventListener("gesturechange", stop, opts);
    document.addEventListener("touchmove", onTouchMove, opts);
    return () => {
      document.removeEventListener("gesturestart", stop, opts);
      document.removeEventListener("gesturechange", stop, opts);
      document.removeEventListener("touchmove", onTouchMove, opts);
    };
  }, []);
}
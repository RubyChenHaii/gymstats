// AppShell.jsx：所有分頁共用的外殼（PRD A1、A3、A4、A5）
//
// 分層（由下到上）：
//   z0  外層：position:fixed，高度與位置跟隨 visualViewport（鍵盤開啟時縮小）
//   z1  內容層：可捲動的 <main>（position:relative; zIndex:1）
//   z2  導覽列：有文字輸入框取得焦點時隱藏
//   z3  彈窗層（overlay）
//
// 注意事項：
// - containerType:"inline-size" 是 fluidSize() 的 cqw 能正確抓到外殼寬度的前提。
// - 外殼（包含它的所有祖先）靜止時不能有 transform（含 translateX(0)），否則內部 position:fixed 的彈窗
//   會改以該祖先定位。需要手勢位移時，只在拖曳進行中暫時套用，放手後改回 transform:none。
// - 外殼有 containerType，也會讓內部 position:fixed 以「外殼」而不是整個視窗定位。
//   外殼本身就佔滿可視範圍，所以效果等同全螢幕；彈窗請放進 overlay 這個插槽。
import { useEffect, useLayoutEffect, useRef } from "react";
import { useVisualViewport, useTextInputFocused, useBlockPinchZoom } from "./hooks.js";

const MAX_WIDTH = 480; // 大螢幕時維持單直欄置中（雙欄／側邊欄之後再做）

// scrollKey：每個 key（目前是路由的 path）各自記住 <main> 的捲動位置，換 key 時還原；沒記過的從頂端開始。
// 只記在記憶體，重新整理後歸零。
export default function AppShell({ nav, overlay, fontScale = 1, maxWidth = MAX_WIDTH, scrollKey = "", children }) {
  const vp = useVisualViewport();
  const textFocused = useTextInputFocused();
  useBlockPinchZoom();
  const mainRef = useRef(null);
  const scrollMemo = useRef(new Map());
  const keyRef = useRef(scrollKey);

  // 畫面換成新內容後、瀏覽器繪製前還原位置（之後內容變短造成的 scroll 事件會記到新的 key 底下）
  useLayoutEffect(() => {
    keyRef.current = scrollKey;
    if (mainRef.current) mainRef.current.scrollTop = scrollMemo.current.get(scrollKey) || 0;
  }, [scrollKey]);
  const onScroll = (e) => scrollMemo.current.set(keyRef.current, e.currentTarget.scrollTop);

  // 外殼存在時才鎖住整頁捲動（避免影響其他頁面，例如目前的驗證頁與成就工具）
  useEffect(() => {
    document.documentElement.setAttribute("data-gs-shell", "1");
    return () => document.documentElement.removeAttribute("data-gs-shell");
  }, []);

  return (
    <div
      style={{
        position: "fixed", left: 0, right: 0, top: vp.top, height: vp.height,
        display: "flex", justifyContent: "center",
        background: "var(--gs-bg)", color: "var(--gs-fg)",
      }}
    >
      <div
        data-gs-shell-root
        style={{
          containerType: "inline-size",
          position: "relative",
          width: "100%", maxWidth, height: "100%",
          display: "flex", flexDirection: "column",
          overflow: "hidden",
          transform: "none",
          "--gs-fs-scale": fontScale,
        }}
      >
        <main
          ref={mainRef}
          onScroll={onScroll}
          style={{
            position: "relative", zIndex: 1,
            flex: 1, minHeight: 0,
            overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehaviorY: "contain",
            paddingTop: "env(safe-area-inset-top)",
            paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)",
          }}
        >
          {children}
        </main>

        {nav && !textFocused && (
          <div
            style={{
              position: "relative", zIndex: 2, flex: "none",
              paddingBottom: "env(safe-area-inset-bottom)",
              paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)",
              background: "var(--gs-nav-bg)", borderTop: "1px solid var(--gs-line)",
            }}
          >
            {nav}
          </div>
        )}

        {overlay && <div style={{ position: "absolute", inset: 0, zIndex: 3 }}>{overlay}</div>}
      </div>
    </div>
  );
}

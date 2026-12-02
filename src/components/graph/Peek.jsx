// Peek.jsx：預覽泡泡（所有圖表共用的「hover／按住」提示）
// 分工：這支只負責「何時顯示、放在哪裡、長什麼樣子」；「顯示什麼」由各圖表傳進來。
//
// 用法：
//   <PeekArea style={...}>                       // 圖表最外層（建立定位範圍與泡泡）
//     <PeekTarget content={{ text, color }} style={...} />   // 任何可預覽的元素
//   </PeekArea>
//   content = { text: 顯示內容（字串或元素）, color: 泡泡主色 }；content 為 null＝這個元素不預覽
//
// 操作：滑鼠＝移入顯示、移出消失；手指＝按住 holdMs 後顯示、放開消失。
//       按住期間開始滑動（橫向捲動）會取消，不影響圖表原本的左右滑動。
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fs } from "../shell/scale.js";
import { PEEK_STYLE as P } from "./graphStyle.js";

const PeekContext = createContext(null);

export function PeekArea({ children, style }) {
  const areaRef = useRef(null);
  const bubbleRef = useRef(null);
  const [peek, setPeek] = useState(null); // { text, color, left, right, cy, areaWidth, side }

  const hide = useCallback(() => setPeek(null), []);
  const show = useCallback((el, content) => {
    const area = areaRef.current;
    if (!area || !content) return;
    const a = area.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setPeek({
      ...content,
      left: r.left - a.left, right: r.right - a.left,
      cy: r.top - a.top + r.height / 2,
      areaWidth: a.width, side: "right",
    });
  }, []);

  // 右邊放不下就翻到左邊（量到泡泡寬度後、畫面更新前決定）
  useLayoutEffect(() => {
    if (!peek || peek.side !== "right" || !bubbleRef.current) return;
    if (peek.right + P.gap + bubbleRef.current.offsetWidth > peek.areaWidth) {
      setPeek((p) => (p && p.side === "right" ? { ...p, side: "left" } : p));
    }
  }, [peek]);

  const api = useMemo(() => ({ show, hide }), [show, hide]);
  const onRight = peek && peek.side === "right";

  return (
    <PeekContext.Provider value={api}>
      <div ref={areaRef} style={{ position: "relative", ...style }} onScrollCapture={hide}>
        {children}
        {peek && (
          <div
            ref={bubbleRef}
            role="tooltip"
            style={{
              position: "absolute", zIndex: 5, pointerEvents: "none", whiteSpace: "nowrap",
              top: peek.cy,
              left: onRight ? peek.right + P.gap : peek.left - P.gap,
              transform: onRight ? "translateY(-50%)" : "translate(-100%, -50%)",
              padding: `${P.padY}px ${P.padX}px`, borderRadius: P.radius,
              fontSize: fs(P.fontSize), fontWeight: P.fontWeight, lineHeight: 1.3,
              color: peek.color,
              background: `color-mix(in srgb, ${peek.color} ${P.bgMix}%, ${P.base})`,
            }}
          >
            {peek.text}
            <span
              style={{
                position: "absolute", top: "50%", width: P.arrow, height: P.arrow,
                [onRight ? "left" : "right"]: -P.arrow / 2,
                transform: "translateY(-50%) rotate(45deg)", background: "inherit",
              }}
            />
          </div>
        )}
      </div>
    </PeekContext.Provider>
  );
}

export function PeekTarget({ content, style, children }) {
  const { show, hide } = useContext(PeekContext);
  const timer = useRef(null);
  const origin = useRef(null);

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = null;
    origin.current = null;
  };
  useEffect(() => cancel, []);

  if (!content) return <div style={style}>{children}</div>;

  const isMouse = (e) => e.pointerType === "mouse";
  const handlers = {
    onPointerEnter: (e) => { if (isMouse(e)) show(e.currentTarget, content); },
    onPointerLeave: (e) => { if (isMouse(e)) hide(); },
    onPointerDown: (e) => {
      if (isMouse(e)) return;
      const el = e.currentTarget;
      cancel();
      origin.current = { x: e.clientX, y: e.clientY };
      timer.current = setTimeout(() => show(el, content), P.holdMs);
    },
    onPointerMove: (e) => {
      if (isMouse(e) || !origin.current) return;
      if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > P.moveTolerance) {
        cancel();
        hide();
      }
    },
    // 放開或被瀏覽器接手捲動（pointercancel）都收起
    onPointerUp: (e) => { if (!isMouse(e)) { cancel(); hide(); } },
    onPointerCancel: (e) => { if (!isMouse(e)) { cancel(); hide(); } },
    onContextMenu: (e) => e.preventDefault(), // 擋掉長按選單
  };

  return (
    <div
      {...handlers}
      style={{ ...style, userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
    >
      {children}
    </div>
  );
}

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
// 感應範圍：每個 PeekTarget 在左右（和上下）各多出 hitPadX／hitPadY 的看不見的感應區（PEEK_STYLE），
//           手指不用剛好壓在細細的長條上；可用 hitPadX／hitPadY 屬性單獨覆蓋。
// 泡泡位置：依「目標在圖表的左半邊還是右半邊」決定——在左半邊就出現在目標右邊，在右半邊就出現在目標左邊，
//           避免被手指或螢幕邊緣擋住；只有選定那一側真的放不下、另一側放得下時才翻到另一側。
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fs } from "../shell/scale.js";
import { PEEK_STYLE as P } from "./graphStyle.js";

const PeekContext = createContext(null);

export function PeekArea({ children, style }) {
  const areaRef = useRef(null);
  const bubbleRef = useRef(null);
  const [peek, setPeek] = useState(null); // { text, color, left, right, cy, areaWidth, side, settled }

  const hide = useCallback(() => setPeek(null), []);
  const show = useCallback((el, content) => {
    const area = areaRef.current;
    if (!area || !content) return;
    const a = area.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const left = r.left - a.left;
    const right = r.right - a.left;
    setPeek({
      ...content,
      left, right,
      cy: r.top - a.top + r.height / 2,
      areaWidth: a.width,
      side: (left + right) / 2 < a.width / 2 ? "right" : "left", // 左半邊→泡泡在右邊；右半邊→泡泡在左邊
      settled: false,
    });
  }, []);

  // 量到泡泡寬度後（畫面更新前）確認放得下；選定那一側放不下、另一側放得下才翻邊
  useLayoutEffect(() => {
    if (!peek || peek.settled || !bubbleRef.current) return;
    const w = bubbleRef.current.offsetWidth;
    const fitsRight = peek.right + P.gap + w <= peek.areaWidth;
    const fitsLeft = peek.left - P.gap - w >= 0;
    const fits = peek.side === "right" ? fitsRight : fitsLeft;
    const other = peek.side === "right" ? "left" : "right";
    const otherFits = peek.side === "right" ? fitsLeft : fitsRight;
    setPeek((p) => (p ? { ...p, side: !fits && otherFits ? other : p.side, settled: true } : p));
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
              visibility: peek.settled ? "visible" : "hidden", // 還沒決定在哪一側前先不顯示，避免閃一下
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

export function PeekTarget({ content, style, children, hitPadX = P.hitPadX, hitPadY = P.hitPadY }) {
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
      style={{ position: "relative", ...style, userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
    >
      {children}
      {/* 看不見的加寬感應區：事件冒泡到外層，泡泡位置仍以外層（長條本身）計算 */}
      {(hitPadX > 0 || hitPadY > 0) && (
        <span aria-hidden style={{ position: "absolute", top: -hitPadY, bottom: -hitPadY, left: -hitPadX, right: -hitPadX }} />
      )}
    </div>
  );
}

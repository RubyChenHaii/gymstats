// useTileDrag.js：首頁 Tile 的「長按後直接拖」手勢（c4）
// 按住 LONG_PRESS.holdMs → Tile 浮起；之後手指移動超過 DRAG.startDistance ＝拖曳，原地放開＝開設定選單。
// 浮起前移動超過 LONG_PRESS.moveTolerance 視為在捲動，取消。拖到畫面上下緣會自動捲動。
// 桌機：滑鼠左鍵同樣可長按拖曳；右鍵直接開選單。
// 用法：const { gridRef, drag, bind } = useTileDrag({ tiles, onMenu, onMove });
//   <TileGrid ref={gridRef}>；每個 Tile 外層 <div {...bind(tile)}>
//   drag：null 或 { id, dx, dy, moved, row, col }
import { useCallback, useEffect, useRef, useState } from "react";
import { LONG_PRESS } from "./useLongPress.js";

export const DRAG = {
  startDistance: 10,  // 浮起後移動超過幾 px 才算拖曳
  scrollEdge: 70,     // 距離捲動區上下緣幾 px 內開始自動捲動
  scrollSpeed: 9,     // 自動捲動速度（px／每個畫面更新）
};

export default function useTileDrag({ tiles, onMenu, onMove }) {
  const [drag, setDrag] = useState(null);
  const gridRef = useRef(null);
  const session = useRef(null);
  const swallowClick = useRef(false);
  const pointerType = useRef("touch");
  const latest = useRef({});
  latest.current = { tiles, onMenu, onMove };

  // 浮起後擋掉捲動。要一直掛著且 passive:false，iOS 才擋得住
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return undefined;
    const block = (e) => { if (session.current?.lifted && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);

  const end = useCallback(() => {
    const s = session.current;
    if (!s) return;
    clearTimeout(s.timer);
    cancelAnimationFrame(s.frame);
    s.off();
    session.current = null;
    setDrag(null);
  }, []);
  useEffect(() => end, [end]);

  // 依目前手指位置算出位移與落點
  const update = () => {
    const s = session.current;
    const grid = gridRef.current;
    if (!s?.lifted || !grid) return;
    const dx = s.x - s.startX;
    const dy = s.y - s.startY + ((s.scroller?.scrollTop || 0) - s.startScroll);
    if (!s.moved && Math.hypot(s.x - s.startX, s.y - s.startY) > DRAG.startDistance) s.moved = true;
    if (s.moved) {
      const css = getComputedStyle(grid);
      const step = s.height + (parseFloat(css.rowGap) || 0);
      const top = s.top + dy; // 相對於格線上緣
      s.row = Math.max(0, Math.round((top - (parseFloat(css.paddingTop) || 0)) / step));
      const box = grid.getBoundingClientRect();
      s.col = s.tile.size === "large" ? 0 : s.left + dx + s.width / 2 > box.width / 2 ? 1 : 0;
    }
    setDrag({ id: s.tile.id, dx: s.moved ? dx : 0, dy: s.moved ? dy : 0, moved: s.moved, row: s.row, col: s.col });
  };

  const autoScroll = () => {
    const s = session.current;
    if (!s?.lifted) return;
    if (s.moved && s.scroller) {
      const r = s.scroller.getBoundingClientRect();
      const dir = s.y < r.top + DRAG.scrollEdge ? -1 : s.y > r.bottom - DRAG.scrollEdge ? 1 : 0;
      if (dir) {
        const before = s.scroller.scrollTop;
        s.scroller.scrollTop += dir * DRAG.scrollSpeed;
        if (s.scroller.scrollTop !== before) update();
      }
    }
    s.frame = requestAnimationFrame(autoScroll);
  };

  const bind = (tile) => ({
    onPointerDown: (e) => {
      pointerType.current = e.pointerType;
      swallowClick.current = false;
      if (session.current || (e.pointerType === "mouse" && e.button !== 0)) return;
      const el = e.currentTarget;
      const s = {
        tile, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY,
        lifted: false, moved: false, row: tile.row, col: tile.col,
      };
      const move = (ev) => {
        if (ev.pointerId !== s.pointerId) return;
        s.x = ev.clientX; s.y = ev.clientY;
        if (s.lifted) update();
        else if (Math.hypot(s.x - s.startX, s.y - s.startY) > LONG_PRESS.moveTolerance) end();
      };
      const up = (ev) => {
        if (ev.pointerId !== s.pointerId) return;
        const { lifted, moved, row, col } = s;
        end();
        if (!lifted) return;
        if (!moved) latest.current.onMenu(s.tile);
        else if (row !== s.tile.row || col !== s.tile.col) latest.current.onMove(s.tile.id, row, col);
      };
      const cancel = (ev) => { if (ev.pointerId === s.pointerId) end(); };
      s.off = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      s.timer = setTimeout(() => {
        const grid = gridRef.current;
        if (!grid) return;
        const box = el.getBoundingClientRect();
        const gridBox = grid.getBoundingClientRect();
        s.lifted = true;
        s.left = box.left - gridBox.left; s.top = box.top - gridBox.top;
        s.width = box.width; s.height = box.height;
        s.scroller = grid.closest("main");
        s.startScroll = s.scroller?.scrollTop || 0;
        s.startX = s.x; s.startY = s.y;
        swallowClick.current = true; // 放開時的 click 不要進詳細頁
        try { navigator.vibrate?.(10); } catch { /* 略過 */ }
        update();
        s.frame = requestAnimationFrame(autoScroll);
      }, LONG_PRESS.holdMs);
      session.current = s;
    },
    onContextMenu: (e) => {
      e.preventDefault();
      if (pointerType.current === "mouse" && e.button === 2) { end(); latest.current.onMenu(tile); }
    },
    onClickCapture: (e) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  });

  return { gridRef, drag, bind };
}

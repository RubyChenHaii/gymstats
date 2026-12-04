// Tile.jsx：首頁 Tiles 的格線與外框（M4c-c1；G3 加入長按）
// 尺寸（PRD 4.2.1，參考 402pt 寬）：小型 1 單位約 170×150；大型 2 單位（wide）佔兩欄、同高。
// 視覺參數（高度、間距、圓角）是暫定值，之後由使用者調整。
import { fluidSize, fs } from "../shell/scale.js";
import { PAD_X } from "../../tabs/TabPage.jsx";
import useLongPress from "./useLongPress.js";

export const TILE_HEIGHT = fluidSize(140, 165);
export const TILE_RADIUS = fluidSize(18, 22);

export const TileGrid = ({ children, ref }) => (
  <div
    ref={ref}
    style={{
      display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gridAutoRows: TILE_HEIGHT, gridAutoFlow: "row dense",
      columnGap: fluidSize(16, 22), rowGap: fluidSize(12, 16), padding: `${fluidSize(4, 6)} ${PAD_X} 0`,
    }}
  >
    {children}
  </div>
);

// 有 onClick 時是按鈕；沒有 children 就是空白灰格
// onLongPress：長按時呼叫（首頁用來開啟 Tile 設定選單）；長按後放開不會再觸發 onClick
export default function Tile({ wide = false, onClick, onLongPress, label, style, children }) {
  const press = useLongPress(onLongPress);
  const base = {
    position: "relative", overflow: "hidden", display: "block", width: "100%", height: "100%",
    gridColumn: wide ? "1 / -1" : "auto", margin: 0, padding: 0, border: 0, borderRadius: TILE_RADIUS,
    background: "var(--gs-surface)", color: "var(--gs-fg)", font: "inherit", fontSize: fs(15),
    userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", // 長按時不要選到文字或跳出系統選單
    ...style,
  };
  return onClick
    ? <button type="button" aria-label={label} onClick={onClick} {...press} style={{ ...base, cursor: "pointer" }}>{children}</button>
    : <div aria-label={label} {...press} style={base}>{children}</div>;
}

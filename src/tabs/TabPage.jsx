// TabPage.jsx：分頁共用的版面（標題、詳細頁的返回按鈕）與卡片樣式。
// 視覺參數（間距、字級、圓角）是暫定值，之後由使用者調整。
import { fluidSize, fs } from "../components/shell/scale.js";
import { T, useLang } from "../data/i18n.js";
import { goBack } from "../components/shell/router.js";

export const PAD_X = fluidSize(12, 16);

export const cardStyle = {
  display: "block", width: `calc(100% - 2 * ${PAD_X})`,
  margin: `${fluidSize(6, 8)} ${PAD_X}`, padding: fluidSize(12, 16),
  background: "var(--gs-surface)", color: "var(--gs-fg)",
  border: 0, borderRadius: fluidSize(14, 18),
  font: "inherit", fontSize: fs(15), textAlign: "left",
};

// 小按鈕（primary＝主要動作，用 accent 底色）
export const smallBtnStyle = (primary) => ({
  padding: `${fluidSize(6, 8)} ${fluidSize(12, 14)}`, borderRadius: fluidSize(8, 10), cursor: "pointer",
  font: "inherit", fontSize: fs(14),
  border: `1px solid ${primary ? "var(--gs-accent)" : "var(--gs-line)"}`,
  background: primary ? "var(--gs-accent)" : "var(--gs-bg)", color: primary ? "#FFFFFF" : "var(--gs-fg)",
});

export const Card = ({ onClick, children }) =>
  onClick
    ? <button type="button" onClick={onClick} style={{ ...cardStyle, cursor: "pointer" }}>{children}</button>
    : <div style={cardStyle}>{children}</div>;

// backTo：有值時顯示返回按鈕（App 內有上一頁就 history.back()，沒有就回到 backTo）
export default function TabPage({ title, backTo, children }) {
  const t = T[useLang()];
  return (
    <div style={{ paddingBottom: fluidSize(16, 24) }}>
      {backTo && (
        <button
          type="button"
          onClick={() => goBack(backTo)}
          style={{
            margin: `${fluidSize(8, 10)} ${PAD_X} 0`, padding: 0,
            background: "none", border: 0, cursor: "pointer", font: "inherit",
            fontSize: fs(16), color: "var(--gs-accent)",
          }}
        >
          ‹ {t.back}
        </button>
      )}
      {title ? (
        <h1 style={{ margin: `${fluidSize(12, 16)} ${PAD_X} ${fluidSize(8, 12)}`, fontSize: fs(28), fontWeight: 700 }}>
          {title}
        </h1>
      ) : (
        <div style={{ height: fluidSize(12, 16) }} />
      )}
      {children}
    </div>
  );
}

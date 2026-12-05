// TabPage.jsx：分頁共用的版面（標題列、詳細頁的返回按鈕）與卡片樣式。
// 視覺參數（間距、字級、圓角）是暫定值，之後由使用者調整。
import { fluidSize, fs } from "../components/shell/scale.js";
import { T, useLang } from "../data/i18n.js";
import { goBack } from "../components/shell/router.js";

// 五個分頁各自的左右內距 [窄螢幕, 寬螢幕]（px）
export const TAB_PAD = {
  home: [12, 16],
  history: [13, 16],
  stats: [13, 16],
  medals: [12, 16],
  about: [12, 16],
};
// 讀目前分頁的值；沒指定分頁的頁面（運動詳細頁、單日頁）用後面的預設值
export const PAD_X = `var(--gs-pad-x, ${fluidSize(12, 16)})`;

// 分頁標題列（History／Stats／Medals／About 共用）。顏色是 index.css 的 --gs-divider。
export const HEADER_STYLE = {
  padX: [18, 22],     // 標題與分隔線左右內縮（fluidSize）
  top: [12, 16],      // 標題上方
  lineGap: [10, 12],  // 標題與分隔線之間
  below: [10, 12],    // 分隔線下方
  size: 28,           // 標題字級
  weight: 700,
  lineWidth: 1,       // 分隔線粗細（px）
};
const H = HEADER_STYLE;
export const HEADER_PAD_X = fluidSize(...H.padX);

export const Divider = ({ inset = HEADER_PAD_X, bottom = 0 }) => (
  <div style={{ height: H.lineWidth, margin: `0 ${inset}`, marginBottom: bottom, background: "var(--gs-divider)" }} />
);

export const PageHeader = ({ title }) => (
  <header style={{ paddingTop: fluidSize(...H.top), marginBottom: fluidSize(...H.below) }}>
    <h1 style={{ margin: 0, padding: `0 ${HEADER_PAD_X} ${fluidSize(...H.lineGap)}`, fontSize: fs(H.size), fontWeight: H.weight, lineHeight: 1.3 }}>
      {title}
    </h1>
    <Divider />
  </header>
);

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

// header：分頁首頁的標題列（含分隔線）
// title：詳細頁的標題（沒有分隔線）
// backTo：有值時顯示返回按鈕（App 內有上一頁就 history.back()，沒有就回到 backTo）
export default function TabPage({ tab, header, title, backTo, children }) {
  const t = T[useLang()];
  const padVar = tab ? { "--gs-pad-x": fluidSize(...TAB_PAD[tab]) } : null;
  return (
    <div style={{ paddingBottom: fluidSize(16, 24), ...padVar }}>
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
      {header ? (
        <PageHeader title={header} />
      ) : title ? (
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

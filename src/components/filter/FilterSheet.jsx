// FilterSheet.jsx：篩選面板（漏斗）。Stats 的運動清單、之後 Medals 的成就清單共用；
// 各自用 scope 記住設定（"stats"、"medals"，見 core/filterModel.js）。這裡只處理「哪些肌群／哪些顏色要顯示或不顯示」。
//   <FilterButton scope="stats" onClick={...} />   清單右上角的漏斗；有項目被隱藏時變成強調色並出現小圓點
//   <FilterSheet scope="stats" onClose={...} />    底部彈窗；點選項目切換「顯示」（有勾）／「不顯示」（變淡、刪除線）
// 彈窗用 portal 放進外殼根節點（蓋過導覽列），外觀參數沿用 TileMenu 的 SHEET。
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { SHEET, Row } from "../tiles/TileMenu.jsx";
import { FILTER_GROUPS, FILTER_COLORS, UNKNOWN_COLOR, hiddenCount, useFilter } from "../../core/filterModel.js";
import { UNKNOWN_GROUP } from "../../core/normalize.js";
import { T, MG_EN, colorName, useLang } from "../../data/i18n.js";
import { variantsOf } from "../../data/palette.js";
import { fluidSize, fs } from "../shell/scale.js";

const CSS = `
@keyframes gs-sheet-up { from { transform: translateY(100%); } to { transform: none; } }
@keyframes gs-sheet-fade { from { opacity: 0; } to { opacity: 1; } }
`;

export function FilterButton({ scope, onClick }) {
  const t = T[useLang()];
  const { filter } = useFilter(scope);
  const n = hiddenCount(filter);
  return (
    <button
      type="button" onClick={onClick}
      aria-label={n > 0 ? `${t.filterLabel}（${t.filterActive(n)}）` : t.filterLabel}
      style={{
        position: "relative", flex: "none", padding: 6, border: 0, background: "none", cursor: "pointer",
        color: n > 0 ? "var(--gs-accent)" : "var(--gs-fg-dim)",
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden style={{ display: "block", width: fs(26), height: fs(26) }}>
        <path d="M3 4h18l-7 8.5V19l-4 2v-8.5z" fill="currentColor" />
      </svg>
      {n > 0 && (
        <span
          aria-hidden
          style={{ position: "absolute", top: 3, right: 3, width: 9, height: 9, borderRadius: "50%", background: "var(--gs-accent)", border: "2px solid var(--gs-bg)" }}
        />
      )}
    </button>
  );
}

const chipStyle = (shown) => ({
  display: "inline-flex", alignItems: "center", gap: "0.4em",
  padding: `${fluidSize(6, 8)} ${fluidSize(12, 14)}`, borderRadius: 999, cursor: "pointer",
  font: "inherit", fontSize: fs(15),
  border: `1.5px solid ${shown ? "var(--gs-accent)" : "var(--gs-line)"}`,
  background: shown ? "color-mix(in srgb, var(--gs-accent) 14%, var(--gs-bg))" : "transparent",
  color: shown ? "var(--gs-fg)" : "var(--gs-fg-dim)",
  textDecoration: shown ? "none" : "line-through",
});

function Chip({ shown, label, dot, onClick }) {
  return (
    <button type="button" aria-pressed={shown} onClick={onClick} style={chipStyle(shown)}>
      {shown && <span aria-hidden style={{ color: "var(--gs-accent)", fontWeight: 700, textDecoration: "none" }}>✓</span>}
      {dot && <span style={{ flex: "none", width: "0.7em", height: "0.7em", borderRadius: "50%", background: dot, opacity: shown ? 1 : 0.45 }} />}
      {label}
    </button>
  );
}

const SectionLabel = ({ children }) => (
  <div style={{ margin: `${fluidSize(8, 10)} 0 ${fluidSize(6, 8)}`, fontSize: fs(13), fontWeight: 600, color: "var(--gs-fg-dim)" }}>{children}</div>
);
const chipWrap = { display: "flex", flexWrap: "wrap", gap: fluidSize(8, 10), marginBottom: fluidSize(8, 10) };

export default function FilterSheet({ scope, onClose }) {
  const lang = useLang();
  const t = T[lang];
  const { filter, setHidden, clear } = useFilter(scope);
  const any = hiddenCount(filter) > 0;

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const groupLabel = (g) => (g === UNKNOWN_GROUP ? t.filterUnknown : lang === "zh" ? g : MG_EN[g] || g);
  const colorLabel = (c) => (c === UNKNOWN_COLOR ? t.filterUnknown : colorName(t, c));

  const target = document.querySelector("[data-gs-shell-root]") || document.body;
  return createPortal(
    <div
      role="presentation" onClick={onClose}
      style={{
        position: "absolute", inset: 0, zIndex: 3, display: "flex", flexDirection: "column", justifyContent: "flex-end",
        background: SHEET.backdrop, animation: `gs-sheet-fade ${SHEET.slideMs}ms ease`,
      }}
    >
      <style>{CSS}</style>
      <div
        role="dialog" aria-modal="true" aria-label={t.filterTitle}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxHeight: SHEET.maxHeight, overflowY: "auto", overscrollBehavior: "contain",
          padding: `${fluidSize(...SHEET.padding)} ${fluidSize(...SHEET.padding)} calc(${fluidSize(...SHEET.padding)} + env(safe-area-inset-bottom))`,
          background: "var(--gs-bg)", color: "var(--gs-fg)",
          borderTopLeftRadius: fluidSize(...SHEET.radius), borderTopRightRadius: fluidSize(...SHEET.radius),
          animation: `gs-sheet-up ${SHEET.slideMs}ms ease`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <span style={{ fontSize: fs(18), fontWeight: 700 }}>{t.filterTitle}</span>
          <button
            type="button" disabled={!any} onClick={clear}
            style={{ padding: 0, border: 0, background: "none", font: "inherit", fontSize: fs(15), color: "var(--gs-accent)", opacity: any ? 1 : 0.4, cursor: any ? "pointer" : "default" }}
          >
            {t.filterShowAll}
          </button>
        </div>
        <div style={{ marginTop: 4, fontSize: fs(13), color: "var(--gs-fg-dim)" }}>{t.filterHint}</div>

        <SectionLabel>{t.filterGroups}</SectionLabel>
        <div style={chipWrap}>
          {FILTER_GROUPS.map((g) => {
            const shown = !filter.hiddenGroups.includes(g);
            return <Chip key={g} shown={shown} label={groupLabel(g)} onClick={() => setHidden("groups", g, shown)} />;
          })}
        </div>

        <SectionLabel>{t.filterColors}</SectionLabel>
        <div style={chipWrap}>
          {FILTER_COLORS.map((c) => {
            const shown = !filter.hiddenColors.includes(c);
            return (
              <Chip
                key={c} shown={shown} label={colorLabel(c)}
                dot={variantsOf(c === UNKNOWN_COLOR ? null : c).main}
                onClick={() => setHidden("colors", c, shown)}
              />
            );
          })}
        </div>

        <Row title={t.filterDone} onClick={onClose} />
      </div>
    </div>,
    target
  );
}

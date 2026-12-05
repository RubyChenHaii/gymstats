// MedalCapsule.jsx：成就清單的一列（UI_draft_5 的膠囊）：圓形 icon＋名稱／描述＋取得次數
import MedalIcon from "../MedalIcon.jsx";
import { T, useLang } from "../../data/i18n.js";
import { fluidSize, fs } from "../shell/scale.js";
import { PAD_X } from "../../tabs/TabPage.jsx";

// 視覺參數（自行調整）
export const CAPSULE_STYLE = {
  iconSize: 64,            // icon 直徑（px；pixel art 用 64／32 最銳利）
  inset: 4,                // icon 與膠囊邊緣的距離（px）
  gap: 15,                 // icon 與文字的間距（px）
  rowGap: [10, 14],        // 膠囊之間的間距（fluidSize）
  endPad: 20,              // 右端內距（px）
  nameSize: 16,
  nameWeight: 700,
  descSize: 12,
  descLines: 2,            // 描述最多幾行
  countSize: 15,
  lockedOpacity: 0.45,     // 未取得的整列濃度
  lockedGray: 1,           // 未取得的 icon 灰階程度（0～1）
};
const S = CAPSULE_STYLE;

export const medalText = (obj, lang, fallback = "") => (obj && (obj[lang] || obj.zh || obj.en)) || fallback;

export const LockIcon = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" aria-hidden style={{ display: "block", width: fs(size), height: fs(size) }}>
    <path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" strokeWidth="2.2" />
    <rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor" />
  </svg>
);

export default function MedalCapsule({ row, onClick }) {
  const lang = useLang();
  const t = T[lang];
  const { medal, count, result } = row;
  const got = count > 0;
  const name = medalText(medal.name, lang, t.unnamed);
  return (
    <button
      type="button" onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: S.gap,
        width: `calc(100% - 2 * ${PAD_X})`, margin: `0 ${PAD_X} ${fluidSize(...S.rowGap)}`,
        padding: `${S.inset}px ${S.endPad}px ${S.inset}px ${S.inset}px`,
        border: 0, borderRadius: 999, background: "var(--gs-surface)", color: "var(--gs-fg)",
        font: "inherit", textAlign: "left", cursor: "pointer", opacity: got ? 1 : S.lockedOpacity,
      }}
    >
      <span style={{ flex: "none", display: "flex", filter: got ? "none" : `grayscale(${S.lockedGray})` }}>
        <MedalIcon id={medal.id} rarity={medal.rarity} size={S.iconSize} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: fs(S.nameSize), fontWeight: S.nameWeight }}>
          {name}
        </span>
        <span style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: S.descLines, overflow: "hidden", marginTop: 2, fontSize: fs(S.descSize), lineHeight: 1.35, color: "var(--gs-fg-dim)" }}>
          {medalText(medal.desc, lang)}
        </span>
      </span>
      <span style={{ flex: "none", fontSize: fs(S.countSize), fontWeight: 700 }}>
        {got ? `×${count}` : result.locked ? <><LockIcon /><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{t.medalLocked}</span></> : null}
      </span>
    </button>
  );
}

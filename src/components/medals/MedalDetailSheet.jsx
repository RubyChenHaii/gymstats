// MedalDetailSheet.jsx：點膠囊後的成就詳細資訊（底部彈窗）
import ShellSheet from "../ShellSheet.jsx";
import MedalIcon from "../MedalIcon.jsx";
import { LockIcon, medalText } from "./MedalCapsule.jsx";
import { T, RARITY_KEY, CATEGORY_KEY, label, useLang } from "../../data/i18n.js";
import { RARITY_COLOR } from "../../data/medalStyle.js";
import { fluidSize, fs } from "../shell/scale.js";

// 視覺參數（自行調整）
const DETAIL_STYLE = {
  iconSize: 128,
  nameSize: 22,
  descSize: 15,
  lineSize: 15,
  lockedGray: 1,
};
const S = DETAIL_STYLE;

const fmt = (d) => `${d.slice(0, 4)}/${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

const Section = ({ title, children }) => (
  <div style={{ marginTop: fluidSize(14, 18) }}>
    <div style={{ marginBottom: 4, fontSize: fs(13), fontWeight: 600, color: "var(--gs-fg-dim)" }}>{title}</div>
    {children}
  </div>
);
const lineStyle = { display: "flex", justifyContent: "space-between", gap: 10, padding: "7px 0", borderBottom: "1px solid var(--gs-line)", fontSize: fs(S.lineSize) };

const Chip = ({ dot, children }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4em", padding: "4px 12px", borderRadius: 999, border: "1px solid var(--gs-line)", fontSize: fs(13) }}>
    {dot && <span style={{ width: "0.7em", height: "0.7em", borderRadius: "50%", background: dot }} />}
    {children}
  </span>
);

// row：這個成就；byId：Map<id, row>（列前置成就用）
export default function MedalDetailSheet({ row, byId, onClose }) {
  const lang = useLang();
  const t = T[lang];
  const { medal, count, result } = row;
  const got = count > 0;
  const dates = result.acquisitions.map((a) => a.date).sort().reverse();
    // 尚未取得的隱藏成就，在前置清單裡也不列出
  const require = (Array.isArray(medal.require) ? medal.require : []).filter((id) => {
    const dep = byId.get(id);
    return !(dep && dep.medal.hidden && dep.count === 0);
  });
  return (
    <ShellSheet title={t.medalDetailTitle} onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <span style={{ display: "flex", filter: got ? "none" : `grayscale(${S.lockedGray})`, opacity: got ? 1 : 0.6 }}>
          <MedalIcon id={medal.id} rarity={medal.rarity} size={S.iconSize} />
        </span>
        <div style={{ marginTop: 10, fontSize: fs(S.nameSize), fontWeight: 700 }}>{medalText(medal.name, lang, t.unnamed)}</div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 8 }}>
          <Chip dot={RARITY_COLOR[medal.rarity]}>{label(t, RARITY_KEY, medal.rarity)}</Chip>
          <Chip>{label(t, CATEGORY_KEY, medal.category)}</Chip>
        </div>
        <div style={{ marginTop: 12, fontSize: fs(S.descSize), lineHeight: 1.5 }}>{medalText(medal.desc, lang)}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, fontSize: fs(14), color: "var(--gs-fg-dim)" }}>
          {!got && result.locked && <LockIcon />}
          {got ? t.medalCountLine(count) : result.locked ? t.medalLocked : t.medalNotYet}
        </div>
      </div>

      {require.length > 0 && (
        <Section title={t.medalRequire}>
          {require.map((id) => {
            const dep = byId.get(id);
            const done = dep && dep.count > 0;
            return (
              <div key={id} style={lineStyle}>
                <span>{dep ? medalText(dep.medal.name, lang, t.unnamed) : id}</span>
                <span style={{ color: done ? "var(--gs-accent)" : "var(--gs-fg-dim)" }}>{done ? "✓" : t.medalNotYet}</span>
              </div>
            );
          })}
        </Section>
      )}

      {got && (
        <Section title={t.medalDates}>
          {dates.map((d, i) => (
            <div key={`${d}-${i}`} style={lineStyle}>
              <span>{fmt(d)}</span>
              <span style={{ color: "var(--gs-fg-dim)" }}>#{dates.length - i}</span>
            </div>
          ))}
        </Section>
      )}
    </ShellSheet>
  );
}

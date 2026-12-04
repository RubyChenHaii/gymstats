// MedalCelebration.jsx：取得成就時跳出的底部彈窗＋彩花
// - 資料載入後比對 gs_medal_seen，有新的取得就跳出；一次一個成就，按「下一個」切換。
// - 彩花不重疊：上一場播完後切到下一個才播新的；播放中切換只換內容、不補播。
// - 一次 SUMMARY_MIN 個以上：可以「跳過」，結束時用雙欄列出這次取得的全部成就。
//   這種情況下按 ×／點背景也是先到總覽，再按一次才關閉。
// - 彈窗關閉時才記為看過；中途關掉 App，下次開啟會再跳出。
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ShellSheet from "../ShellSheet.jsx";
import MedalIcon from "../MedalIcon.jsx";
import Confetti from "./Confetti.jsx";
import { medalText } from "./MedalCapsule.jsx";
import medals from "../../data/medals.json";
import { evaluateMedals } from "../../core/medals/engine.js";
import { findNewMedals, markSeen } from "../../core/medalSeen.js";
import { useData } from "../../data/dataContext.js";
import { T, RARITY_KEY, label, useLang } from "../../data/i18n.js";
import { RARITY_COLOR } from "../../data/medalStyle.js";
import { smallBtnStyle } from "../../tabs/TabPage.jsx";
import { fluidSize, fs } from "../shell/scale.js";

const SUMMARY_MIN = 5;

// 視覺參數（自行調整）
const CELEB_STYLE = {
  bodyHeight: "56vh",   // 內容區固定高度：切換成就或總覽時彈窗不會跳動
  iconSize: 128,
  nameSize: 22,
  descSize: 15,
  metaSize: 14,
  summaryIcon: 32,
  summaryName: 13,
};
const S = CELEB_STYLE;

const fmt = (d) => `${d.slice(0, 4)}/${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
const dim = { fontSize: fs(S.metaSize), color: "var(--gs-fg-dim)" };

function MedalPage({ item, lang, t }) {
  const { medal, times, total, date } = item;
  return (
    <div style={{ margin: "auto 0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <MedalIcon id={medal.id} rarity={medal.rarity} size={S.iconSize} />
      <div style={{ marginTop: 12, fontSize: fs(S.nameSize), fontWeight: 700 }}>{medalText(medal.name, lang, t.unnamed)}</div>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4em", marginTop: 8, padding: "4px 12px", borderRadius: 999, border: "1px solid var(--gs-line)", fontSize: fs(13) }}>
        <span style={{ width: "0.7em", height: "0.7em", borderRadius: "50%", background: RARITY_COLOR[medal.rarity] }} />
        {label(t, RARITY_KEY, medal.rarity)}
      </span>
      <div style={{ marginTop: 12, fontSize: fs(S.descSize), lineHeight: 1.5 }}>{medalText(medal.desc, lang)}</div>
      <div style={{ ...dim, marginTop: 10 }}>{times > 1 ? t.celebMulti(times, total) : t.celebNth(total)}</div>
      <div style={{ ...dim, marginTop: 4 }}>{fmt(date)}</div>
    </div>
  );
}

function Summary({ items, lang, t }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: `${fluidSize(10, 12)} ${fluidSize(8, 10)}`, alignContent: "start" }}>
      {items.map(({ medal, times }) => (
        <div key={medal.id} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ flex: "none", display: "flex" }}>
            <MedalIcon id={medal.id} rarity={medal.rarity} size={S.summaryIcon} />
          </span>
          <span style={{ minWidth: 0, fontSize: fs(S.summaryName), lineHeight: 1.3, overflowWrap: "anywhere" }}>
            {medalText(medal.name, lang, t.unnamed)}
            {times > 1 && <span style={{ color: "var(--gs-fg-dim)" }}> ×{times}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function MedalCelebration() {
  const lang = useLang();
  const t = T[lang];
  const { data } = useData();
  const records = data.status === "ready" ? data.records : null;
  const results = useMemo(() => (records ? evaluateMedals(records, medals).results : null), [records]);

  const [batch, setBatch] = useState(null); // { items, index, summary }
  const [shot, setShot] = useState(null);   // 正在播放的彩花 { id, rarity }
  const shotId = useRef(0);

  // 有場次在播就沿用（不打架、不排隊）
  const fire = useCallback((rarity) => {
    shotId.current += 1;
    const id = shotId.current;
    setShot((cur) => cur || { id, rarity });
  }, []);
  const endShot = useCallback(() => setShot(null), []);

  useEffect(() => {
    if (batch || !results) return;
    const items = findNewMedals(medals, results);
    if (!items.length) return;
    setBatch({ items, index: 0, summary: false });
    fire(items[0].medal.rarity);
  }, [batch, results, fire]);

  if (!batch) return null;

  const { items, index, summary } = batch;
  const many = items.length >= SUMMARY_MIN;
  const last = index === items.length - 1;
  const finish = () => { markSeen(items); setShot(null); setBatch(null); };
  const toSummary = () => setBatch({ ...batch, summary: true });
  const next = () => {
    if (!last) {
      setBatch({ ...batch, index: index + 1 });
      fire(items[index + 1].medal.rarity);
    } else if (many) toSummary();
    else finish();
  };
  const close = many && !summary ? toSummary : finish;

  const primary = summary ? t.celebDone : !last ? t.celebNext : many ? t.celebToSummary : t.celebDone;

  return (
    <>
      <ShellSheet title={summary ? t.celebSummaryTitle(items.length) : t.celebTitle} onClose={close} guard>
        <div style={{ height: S.bodyHeight, display: "flex", flexDirection: "column" }}>
          <div key={summary ? "summary" : index} style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", display: "flex", flexDirection: "column" }}>
            {summary ? <Summary items={items} lang={lang} t={t} /> : <MedalPage item={items[index]} lang={lang} t={t} />}
          </div>
          {!summary && items.length > 1 && (
            <div style={{ ...dim, textAlign: "center", marginTop: 8 }}>{index + 1} / {items.length}</div>
          )}
          <div style={{ display: "flex", justifyContent: "center", gap: fluidSize(8, 10), marginTop: fluidSize(10, 12) }}>
            {many && !summary && !last && (
              <button type="button" style={smallBtnStyle(false)} onClick={toSummary}>{t.celebSkip}</button>
            )}
            <button type="button" style={smallBtnStyle(true)} onClick={summary ? finish : next}>{primary}</button>
          </div>
        </div>
      </ShellSheet>
      {shot && <Confetti key={shot.id} rarity={shot.rarity} onDone={endShot} />}
    </>
  );
}

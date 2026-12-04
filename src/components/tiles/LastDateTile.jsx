// LastDateTile.jsx：運動頁小 Tile「最近一次做這個動作的日期」。點下去進那天的單日頁。
import Tile from "./Tile.jsx";
import { T, useLang } from "../../data/i18n.js";
import { todayStr, localDate } from "../../utils/date.js";
import { pushRoute, dayPath } from "../shell/router.js";
import { fluidSize, fs } from "../shell/scale.js";

const LAST_DATE_STYLE = {
  padding: [12, 14],              // tile 內距（fluidSize）
  titleSize: 15, titleWeight: 600,
  dateSize: 36, dateWeight: 700,  // 月/日
  subSize: 14,                    // 年份、N 天前
};
const S = LAST_DATE_STYLE;

export default function LastDateTile({ date }) {
  const t = T[useLang()];
  const d = localDate(date);
  const now = localDate(todayStr());
  const daysAgo = Math.max(0, Math.round((now - d) / 86400000));
  const monthDay = `${d.getMonth() + 1}/${d.getDate()}`;
  const ago = daysAgo === 0 ? t.tileToday : t.tileDaysAgo(daysAgo);
  const sub = d.getFullYear() === now.getFullYear() ? ago : `${d.getFullYear()} · ${ago}`;
  return (
    <Tile label={`${t.statTileLastDate} ${date}`} onClick={() => pushRoute(dayPath(date))}>
      <span style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", textAlign: "left", padding: fluidSize(...S.padding) }}>
        <span style={{ flex: "none", fontSize: fs(S.titleSize), fontWeight: S.titleWeight }}>{t.statTileLastDate}</span>
        <span style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: fs(S.dateSize), fontWeight: S.dateWeight, lineHeight: 1.2 }}>{monthDay}</span>
          <span style={{ fontSize: fs(S.subSize), color: "var(--gs-fg-dim)" }}>{sub}</span>
        </span>
      </span>
    </Tile>
  );
}

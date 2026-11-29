// BottomNav.jsx：底部五個分頁（順序依 PRD 4.3.1：Home, History, Stats, Medals, About）
// - 切換分頁用 replaceRoute（不新增上一頁紀錄）。在詳細頁點同一個分頁，會回到該分頁首頁。
// - 顏色：目前分頁用 --gs-accent，其他用 --gs-fg-dim；icon 一律用 currentColor 跟著文字顏色。
// - icon 外面包一層固定尺寸的 span，svg 用 100% 撐滿（svg 的 width 屬性不吃 clamp()）。
import { T, useLang } from "../../data/i18n.js";
import { HomeIcon, HistoryIcon, StatsIcon, MedalsIcon, AboutIcon } from "../NavIcons.jsx";
import { fluidSize, fs } from "./scale.js";
import { replaceRoute } from "./router.js";

const ITEMS = [
  { tab: "home", Icon: HomeIcon, labelKey: "navHome" },
  { tab: "history", Icon: HistoryIcon, labelKey: "navHistory" },
  { tab: "stats", Icon: StatsIcon, labelKey: "navStats" },
  { tab: "medals", Icon: MedalsIcon, labelKey: "navMedals" },
  { tab: "about", Icon: AboutIcon, labelKey: "navAbout" },
];

export default function BottomNav({ route }) {
  const t = T[useLang()];
  const iconBox = fluidSize(24, 28);

  return (
    <nav style={{ display: "flex" }}>
      {ITEMS.map(({ tab, Icon, labelKey }) => {
        const active = route.tab === tab;
        return (
          <button
            key={tab}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => { if (route.path !== `/${tab}`) replaceRoute(`/${tab}`); }}
            style={{
              flex: 1, minWidth: 0,
              display: "flex", flexDirection: "column", alignItems: "center", gap: fluidSize(2, 3),
              padding: `${fluidSize(6, 8)} 0`,
              background: "none", border: 0, cursor: "pointer", font: "inherit",
              color: active ? "var(--gs-accent)" : "var(--gs-fg-dim)",
            }}
          >
            <span style={{ display: "block", width: iconBox, height: iconBox }}>
              <Icon color="currentColor" size="100%" />
            </span>
            <span style={{ fontSize: fs(10), lineHeight: 1.2, whiteSpace: "nowrap" }}>{t[labelKey]}</span>
          </button>
        );
      })}
    </nav>
  );
}

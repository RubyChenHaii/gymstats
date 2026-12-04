// navItems.jsx：GymStats 的五個分頁（順序依 PRD 4.3.1），交給共用的 BottomNav。
// 切換分頁用 replaceRoute（不新增上一頁紀錄）。在詳細頁點同一個分頁，會回到該分頁首頁。
import BottomNav from "../BottomNav.jsx";
import { HomeIcon, HistoryIcon, StatsIcon, MedalsIcon, AboutIcon } from "../NavIcons.jsx";
import { T, useLang } from "../../data/i18n.js";
import { useC } from "../../theme.js";
import { replaceRoute } from "./router.js";

const TABS = [
  { id: "home", Icon: HomeIcon, labelKey: "navHome" },
  { id: "history", Icon: HistoryIcon, labelKey: "navHistory" },
  { id: "stats", Icon: StatsIcon, labelKey: "navStats" },
  { id: "medals", Icon: MedalsIcon, labelKey: "navMedals" },
  { id: "about", Icon: AboutIcon, labelKey: "navAbout" },
];

export default function ShellNav({ route }) {
  const t = T[useLang()];
  const C = useC();
  const items = TABS.map(({ id, Icon, labelKey }) => ({
    id,
    label: t[labelKey],
    svg: (active) => <Icon color={active ? C.blue : C.label} size={24} />,
  }));
  return (
    <BottomNav
      items={items}
      tab={route.tab}
      setTab={(id) => { if (route.path !== `/${id}`) replaceRoute(`/${id}`); }}
    />
  );
}

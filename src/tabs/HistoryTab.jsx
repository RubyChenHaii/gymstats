// HistoryTab.jsx：訓練歷史（a3 暫代版；年月收合與顏色點在 M4 製作）
// 目前列出最近 30 天的假日期，點下去打開那一天的 Stat（測試 push、返回、捲動位置）
import TabPage, { Card } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";
import { pushRoute, dayPath } from "../components/shell/router.js";

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const recentDays = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return ymd(d); });

export default function HistoryTab() {
  const t = T[useLang()];
  return (
    <TabPage title={t.navHistory}>
      <Card>{t.phSoon}</Card>
      {recentDays(30).map((date) => (
        <Card key={date} onClick={() => pushRoute(dayPath(date))}>{date} ›</Card>
      ))}
    </TabPage>
  );
}

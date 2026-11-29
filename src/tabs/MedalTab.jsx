// MedalTab.jsx：成就（a3 暫代版；膠囊列表與篩選在 M4 製作）
import TabPage, { Card } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";

export default function MedalTab() {
  const t = T[useLang()];
  return (
    <TabPage title={t.navMedals}>
      <Card>{t.phSoon}</Card>
    </TabPage>
  );
}

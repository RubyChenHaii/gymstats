// HomeTab.jsx：首頁（a3 暫代版；Tiles 在 M4 製作）
// 目前放兩種測試：打開某運動的 Stat（測試 push 與返回）、一串卡片（測試切換分頁後捲動位置會不會被記住）
import TabPage, { Card } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";
import { pushRoute, exercisePath } from "../components/shell/router.js";

export default function HomeTab() {
  const t = T[useLang()];
  return (
    <TabPage title={t.navHome}>
      <Card>{t.phSoon}</Card>
      <Card onClick={() => pushRoute(exercisePath("test-bench-press"))}>{t.phTestExercise} ›</Card>
      {Array.from({ length: 20 }, (_, i) => <Card key={i}>Home {i + 1}</Card>)}
    </TabPage>
  );
}

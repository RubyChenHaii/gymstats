// StatTab.jsx：資訊圖表（a3 暫代版；圖表在 M4 製作）
//   #/stats                       分頁首頁
//   #/stats/exercise/<libId>      某個運動（詳細頁，有返回按鈕）
//   #/stats/day/<YYYY-MM-DD>      某一天（詳細頁，有返回按鈕）
// 認不得的子路徑一律當成分頁首頁。
import TabPage, { Card } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function StatTab({ params }) {
  const t = T[useLang()];
  const [kind, value] = params;

  if (kind === "exercise" && value) {
    return (
      <TabPage title={t.navStats} backTo="/stats">
        <Card>{t.statExercise(value)}</Card>
        <Card>{t.phSoon}</Card>
      </TabPage>
    );
  }
  if (kind === "day" && DATE_RE.test(value || "")) {
    return (
      <TabPage title={t.navStats} backTo="/history">
        <Card>{t.statDay(value)}</Card>
        <Card>{t.phSoon}</Card>
      </TabPage>
    );
  }
  return (
    <TabPage title={t.navStats}>
      <Card>{t.phPickFromList}</Card>
    </TabPage>
  );
}

// App.jsx：路由分派（a3）
//   五個分頁放在 AppShell 裡，底部是 BottomNav。
//   開發模式另有 #/validate（驗證頁）和 #/medal-tool（成就建立工具），都在外殼之外。
//   沒有 hash 或認不得的網址，一律換成 #/home（不新增上一頁紀錄）。
// 設定：語言存 gs_lang（i18n.js 的 readLang／writeLang），字級存 gs_font_scale。
// 匯入資料：loadData() 的結果放在 DataCtx，各分頁用 useData() 取得；匯入或清除後呼叫 reload()。
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { LangCtx, readLang, writeLang } from "./data/i18n.js";
import { readJSON, writeJSON } from "./core/storage.js";
import { DataCtx } from "./data/dataContext.js";
import { loadData } from "./core/dataStore.js";
import AppShell from "./components/shell/AppShell.jsx";
import ShellNav from "./components/shell/navItems.jsx";
import { FONT_SCALES } from "./components/shell/scale.js";
import { useHashRoute, isTab, replaceRoute, DEFAULT_PATH } from "./components/shell/router.js";
import HomeTab from "./tabs/HomeTab.jsx";
import HistoryTab from "./tabs/HistoryTab.jsx";
import StatTab from "./tabs/StatTab.jsx";
import MedalTab from "./tabs/MedalTab.jsx";
import MedalCelebration from "./components/medals/MedalCelebration.jsx";
import AboutTab from "./tabs/AboutTab.jsx";
import { readLiveSignature, LIVE_KEY_LIST } from "./core/gymrecoLink.js";

// 開發用頁面：正式 build 時條件是常數 false，整個分支（連同程式碼）不會進 bundle。
const DEV = process.env.NODE_ENV === "development";
const MedalTool = DEV ? lazy(() => import("./devtools/loadMedalTool.jsx")) : null;
// 這裡直接寫 process.env.NODE_ENV（不用 DEV），打包工具才能在正式 build 略過這個動態匯入
const ValidatePage = process.env.NODE_ENV === "development" ? lazy(() => import("./pages/ValidatePage.jsx")) : null;
const SentenceCatalog = process.env.NODE_ENV === "development" ? lazy(() => import("./sentences/SentenceCatalog.jsx")) : null;
const DEV_PAGES = DEV ? ["medal-tool", "validate", "sentences"] : [];

const TAB_VIEWS = { home: HomeTab, history: HistoryTab, stats: StatTab, medals: MedalTab, about: AboutTab };

const FONT_KEY = "gs_font_scale";
const readFontKey = () => {
  const k = readJSON(FONT_KEY, "normal");
  return typeof k === "string" && Object.prototype.hasOwnProperty.call(FONT_SCALES, k) ? k : "normal";
};

export default function App() {
  const route = useHashRoute();
  const [lang, setLangState] = useState(readLang);
  const [fontKey, setFontKeyState] = useState(readFontKey);
  const setLang = (next) => { writeLang(next); setLangState(next); };
  const setFontKey = (next) => { writeJSON(FONT_KEY, next); setFontKeyState(next); };
  const [data, setData] = useState(loadData);
  const dataValue = useMemo(() => ({ data, reload: () => setData(loadData()) }), [data]);
  // 即時資料（b2b）：wt_ 有變動才重新讀取。同來源其他分頁寫入時有 storage 事件；App 回到前景時也檢查一次。
  const liveSig = useRef(readLiveSignature());
  useEffect(() => {
    const refresh = () => {
      const sig = readLiveSignature();
      if (sig === liveSig.current) return;
      liveSig.current = sig;
      setData(loadData());
    };
    const onStorage = (e) => { if (e.key === null || LIVE_KEY_LIST.includes(e.key)) refresh(); };
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const known = isTab(route.tab) || DEV_PAGES.includes(route.tab);
  useEffect(() => { if (!known) replaceRoute(DEFAULT_PATH); }, [known]);

  let page = null;
  if (route.tab === "medal-tool" && MedalTool) {
    page = (
      <Suspense fallback={<p style={{ padding: 16 }}>載入成就建立工具…</p>}>
        <MedalTool />
      </Suspense>
    );
  } else if (route.tab === "validate" && ValidatePage) {
    page = (
      <Suspense fallback={<p style={{ padding: 16 }}>載入驗證頁…</p>}>
        <ValidatePage setLang={setLang} />
      </Suspense>
    );
  } else if (route.tab === "sentences" && SentenceCatalog) {
    page = (
      <Suspense fallback={<p style={{ padding: 16 }}>載入短句總覽…</p>}>
        <SentenceCatalog />
      </Suspense>
    );
  } else if (isTab(route.tab)) {
    const View = TAB_VIEWS[route.tab];
    page = (
      <AppShell nav={<ShellNav route={route} />} fontScale={FONT_SCALES[fontKey]} scrollKey={route.path}>
        <View params={route.params} setLang={setLang} fontKey={fontKey} setFontKey={setFontKey} />
        <MedalCelebration />
      </AppShell>
    );
  }

  return (
    <LangCtx.Provider value={lang}>
      <DataCtx.Provider value={dataValue}>{page}</DataCtx.Provider>
    </LangCtx.Provider>
  );
}

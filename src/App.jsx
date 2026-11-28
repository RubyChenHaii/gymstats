import { lazy, Suspense, useEffect, useState } from "react";
import { checkBackup, normalizeBackup } from "./core/normalize.js";
import { buildReport } from "./core/report.js";
import { evaluateMedals } from "./core/medals/engine.js";
import { buildMedalReport } from "./core/medalReport.js";
import medals from "./data/medals.json";
import { LangCtx, T, readLang, writeLang, describeBackupError } from "./data/i18n.js";

// 成就建立工具：只在開發模式（npm start）載入。正式 build 時這個條件是常數 false，
// 整個分支（連同工具的程式碼）都不會進 bundle。入口：http://localhost:3000/#/medal-tool
const MedalTool = process.env.NODE_ENV === "development" ? lazy(() => import("./devtools/loadMedalTool.jsx")) : null;

const useHash = () => {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
};

// M1＋M2：選取 GymReco 匯出的 JSON → 檢查 → 正規化 → 校驗報告＋成就試算
// （報告本身是開發用的診斷文字，維持中文；介面文字與錯誤訊息有中／英；成就建立工具只有中文，不受語言切換影響）
export default function App() {
  const hash = useHash();
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [lang, setLang] = useState(readLang);
  const t = T[lang];
  const toggleLang = () => { const next = lang === "zh" ? "en" : "zh"; writeLang(next); setLang(next); };

  if (MedalTool && hash.startsWith("#/medal-tool")) {
    return (
      <Suspense fallback={<p style={{ padding: 16 }}>載入成就建立工具…</p>}>
        <MedalTool />
      </Suspense>
    );
  }

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setError(""); setReport(""); setCopied(false);
    try {
      const json = JSON.parse(await file.text());
      const check = checkBackup(json);
      if (!check.ok) { setError(describeBackupError(t, check)); return; }
      const normalized = normalizeBackup(json);
      const evaluated = evaluateMedals(normalized.records, medals);
      setReport(`${buildReport(normalized)}\n\n${buildMedalReport(evaluated, medals)}`);
    } catch (err) {
      setError(t.appReadFail(err.message));
    }
    e.target.value = "";
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(report); setCopied(true); }
    catch { setCopied(false); }
  };

  return (
    <LangCtx.Provider value={lang}>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "16px", fontFamily: "system-ui, sans-serif" }}>
        <h1 style={{ fontSize: 20 }}>
          GymStats <button onClick={toggleLang} style={{ marginLeft: 8 }}>{t.langBtn}</button>
        </h1>
        <p>{t.appPickFile}</p>
        <input type="file" accept="application/json,.json" onChange={onFile} />
        {error && <p style={{ color: "#c0392b" }}>{error}</p>}
        {report && (
          <>
            <p><button onClick={copy}>{copied ? t.appCopied : t.appCopy}</button></p>
            <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.6 }}>{report}</pre>
          </>
        )}
      </div>
    </LangCtx.Provider>
  );
}
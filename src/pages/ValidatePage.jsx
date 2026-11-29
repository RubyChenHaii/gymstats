// ValidatePage.jsx：M1＋M2 的驗證頁（從原本的 App.jsx 搬過來，入口 #/validate）
// 選取 GymReco 匯出的 JSON → 檢查 → 正規化 → 校驗報告＋成就試算。
// 報告本身是開發用的診斷文字，維持中文；介面文字與錯誤訊息有中／英。
// 這頁不放在 AppShell 裡（用一般的整頁捲動）。M4 做出正式的匯入畫面後移除或改成開發用。
import { useState } from "react";
import { checkBackup, normalizeBackup } from "../core/normalize.js";
import { buildReport } from "../core/report.js";
import { evaluateMedals } from "../core/medals/engine.js";
import { buildMedalReport } from "../core/medalReport.js";
import medals from "../data/medals.json";
import { T, useLang, describeBackupError } from "../data/i18n.js";
import { goBack } from "../components/shell/router.js";

export default function ValidatePage({ setLang }) {
  const lang = useLang();
  const t = T[lang];
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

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
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "16px", fontFamily: "system-ui, sans-serif" }}>
      <p><button onClick={() => goBack("/about")}>‹ {t.back}</button></p>
      <h1 style={{ fontSize: 20 }}>
        GymStats <button onClick={() => setLang(lang === "zh" ? "en" : "zh")} style={{ marginLeft: 8 }}>{t.langBtn}</button>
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
  );
}

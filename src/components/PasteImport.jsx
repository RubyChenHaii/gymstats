// PasteImport.jsx：從剪貼簿匯入 GymReco 備份（M4b-b2a）
//
// 為什麼用剪貼簿：iPhone 上每個主畫面 App（含它的內建瀏覽器）與 Safari 的 localStorage、Cache Storage 都各自獨立
// （2026-11-29 實測），能跨過去的只有剪貼簿與檔案。GymReco 按「傳送到 GymStats」把備份 JSON 複製到剪貼簿，這裡貼上。
//
// - usePasteImport()：讀剪貼簿 → quickImport（較新或沒資料就直接匯入；同一份回報已是最新；較舊停下來問）
// - <PasteStatus imp={…} />：顯示結果、較舊時的確認按鈕（橫幅與 About 的匯入卡片共用）
// - <PasteBanner onClose />：每次開啟 App 時顯示在分頁最上方的小橫幅（「稍後」就收起，這次不再問）
//
// 讀剪貼簿必須由使用者按按鈕觸發；iOS 還會跳出系統的「貼上」泡泡，要再按一次。
import { useEffect, useState } from "react";
import { T, useLang, describeBackupError } from "../data/i18n.js";
import { useData } from "../data/dataContext.js";
import { quickImport, commitImport } from "../core/dataStore.js";
import { fluidSize, fs } from "./shell/scale.js";
import { cardStyle, smallBtnStyle } from "../tabs/TabPage.jsx";

const CLIPBOARD_NAME = "clipboard"; // 存進 gs_backup 的 fileName

const readClipboard = async () => {
  if (!navigator.clipboard?.readText) return { ok: false };
  try { return { ok: true, text: await navigator.clipboard.readText() }; }
  catch { return { ok: false }; }
};

// state.kind："idle"｜"busy"｜"older"（prepared）｜"done"（msg, error）
export function usePasteImport() {
  const t = T[useLang()];
  const { data, reload } = useData();
  const [state, setState] = useState({ kind: "idle" });

  const done = (msg, error = false) => setState({ kind: "done", msg, error });

  const paste = async () => {
    setState({ kind: "busy" });
    const clip = await readClipboard();
    if (!clip.ok) return done(t.pasteFail, true);
    if (!clip.text.trim()) return done(t.pasteEmpty, true);
    const res = quickImport(clip.text, CLIPBOARD_NAME, data);
    switch (res.result) {
      case "imported":
        reload();
        return done(res.historyOk ? t.pasteImported(res.prepared.summary.workouts) : t.importDoneNoHistory);
      case "same": return done(t.pasteSame);
      case "older": return setState({ kind: "older", prepared: res.prepared });
      case "writeFail": return done(t.importWriteFail, true);
      default: // error
        return done(res.prepared.code === "badBackup" ? describeBackupError(t, res.prepared.check) : t.pasteNotBackup, true);
    }
  };

  const confirmOlder = () => {
    const r = commitImport(state.prepared);
    if (!r.ok) return done(t.importWriteFail, true);
    reload();
    done(r.historyOk ? t.pasteImported(state.prepared.summary.workouts) : t.importDoneNoHistory);
  };

  const reset = () => setState({ kind: "idle" });
  return { state, paste, confirmOlder, reset };
}

const lineStyle = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(4, 6) };
const rowStyle = { display: "flex", gap: fluidSize(8, 10), flexWrap: "wrap", marginTop: fluidSize(10, 12) };

export function PasteStatus({ imp }) {
  const t = T[useLang()];
  const { state, confirmOlder, reset } = imp;
  if (state.kind === "busy") return <div style={lineStyle}>{t.pasteBusy}</div>;
  if (state.kind === "older") {
    return (
      <>
        <div style={{ ...lineStyle, color: "#FF3B30" }}>{t.importOlder}</div>
        <div style={rowStyle}>
          <button type="button" style={smallBtnStyle(true)} onClick={confirmOlder}>{t.pasteOlderConfirm}</button>
          <button type="button" style={smallBtnStyle(false)} onClick={reset}>{t.importCancel}</button>
        </div>
      </>
    );
  }
  if (state.kind === "done") {
    return <div style={{ ...lineStyle, color: state.error ? "#FF3B30" : "var(--gs-fg-dim)" }}>{state.msg}</div>;
  }
  return null;
}

export default function PasteBanner({ onClose }) {
  const t = T[useLang()];
  const { data } = useData();
  const imp = usePasteImport();
  const { kind } = imp.state;
  // 成功（已更新、已是最新）後顯示約 2 秒再自動收起；出錯時留著讓使用者再貼一次
  const succeeded = kind === "done" && !imp.state.error;
  useEffect(() => {
    if (!succeeded) return;
    const timer = setTimeout(onClose, 0);
    return () => clearTimeout(timer);
  }, [succeeded, onClose]);

  return (
    <div style={{ ...cardStyle, border: "1px solid var(--gs-accent)" }}>
      {data.status === "ready" ? t.pasteAskUpdate : t.pasteAskEmpty}
      <PasteStatus imp={imp} />
      {kind !== "older" && (
        <div style={rowStyle}>
          {(kind !== "done" || imp.state.error) && (
            <button type="button" style={smallBtnStyle(true)} disabled={kind === "busy"} onClick={imp.paste}>
              {kind === "done" ? t.pasteRetry : t.pasteBtn}
            </button>
          )}
          <button type="button" style={smallBtnStyle(false)} onClick={onClose}>
            {kind === "done" && !imp.state.error ? t.pasteClose : t.pasteLater}
          </button>
        </div>
      )}
    </div>
  );
}

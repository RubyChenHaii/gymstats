// AboutTab.jsx：關於（設定區：語言、字級；資料區：匯入 GymReco 備份（M4b）；簡介、匯出之後製作）
// 語言存 gs_lang、字級存 gs_font_scale，狀態放在 App（字級要傳給 AppShell）。
import TabPage, { Card, PAD_X, smallBtnStyle } from "./TabPage.jsx";
import { usePasteImport, PasteStatus } from "../components/PasteImport.jsx";
import { T, useLang, describeBackupError } from "../data/i18n.js";
import { fluidSize, fs, FONT_SCALES } from "../components/shell/scale.js";
import { pushRoute } from "../components/shell/router.js";
import { useRef, useState } from "react";
import { useData } from "../data/dataContext.js";
import { prepareImport, commitImport, isOlderBackup } from "../core/dataStore.js";

// 語言名稱用各自的語言顯示，不隨介面語言翻譯
const LANGS = [{ id: "zh", label: "中文" }, { id: "en", label: "English" }];
const FONT_LABEL_KEY = { normal: "fontNormal", large: "fontLarge", xlarge: "fontXLarge" };

const Segmented = ({ options, value, onChange }) => (
  <div style={{ display: "flex", gap: fluidSize(6, 8), marginTop: fluidSize(8, 10) }}>
    {options.map((o) => {
      const on = o.id === value;
      return (
        <button
          key={o.id}
          type="button"
          aria-pressed={on}
          onClick={() => onChange(o.id)}
          style={{
            flex: 1, minWidth: 0, padding: `${fluidSize(8, 10)} 0`,
            borderRadius: fluidSize(8, 10), cursor: "pointer", font: "inherit", fontSize: fs(15),
            border: `1px solid ${on ? "var(--gs-accent)" : "var(--gs-line)"}`,
            background: on ? "var(--gs-accent)" : "var(--gs-bg)",
            color: on ? "#FFFFFF" : "var(--gs-fg)",
          }}
        >
          {o.label}
        </button>
      );
    })}
  </div>
);

const SectionTitle = ({ children }) => (
  <h2 style={{ margin: `${fluidSize(16, 20)} ${PAD_X} 0`, fontSize: fs(13), fontWeight: 600, color: "var(--gs-fg-dim)" }}>
    {children}
  </h2>
);

// ── 匯入 GymReco 備份（M4b）──────────────────────────────────
// 選檔 → prepareImport 檢查與預覽 → 按「匯入」才 commitImport 寫入（整份取代）→ reload()。

function ImportCard() {
  const lang = useLang();
  const t = T[lang];
  const { data, reload } = useData();
  const inputRef = useRef(null);
  const [pending, setPending] = useState(null); // prepareImport 的結果
  const [msg, setMsg] = useState("");
  const pasteImp = usePasteImport();

  const fmt = (iso) => {
    const d = new Date(iso ?? "");
    return Number.isNaN(d.getTime())
      ? String(iso ?? "—")
      : d.toLocaleString(lang === "zh" ? "zh-TW" : "en-US", { dateStyle: "medium", timeStyle: "short" });
  };
  const line = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(4, 6) };
  const row = { display: "flex", gap: fluidSize(8, 10), marginTop: fluidSize(10, 12) };

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 同一個檔案再選一次也會觸發
    if (!file) return;
    setMsg("");
    pasteImp.reset();
    try { setPending(prepareImport(await file.text(), file.name)); }
    catch (err) { setPending({ ok: false, code: "readFail", message: err.message }); }
  };
  const onConfirm = () => {
    const r = commitImport(pending);
    if (!r.ok) { setMsg(t.importWriteFail); return; }
    setPending(null);
    reload();
    setMsg(r.historyOk ? t.importDone : t.importDoneNoHistory);
  };
  const pendingError = pending && !pending.ok && (
    pending.code === "badJson" ? t.importBadJson
      : pending.code === "badBackup" ? describeBackupError(t, pending.check)
      : t.appReadFail(pending.message)
  );

  return (
    <Card>
      {t.importTitle}
      {data.status === "empty" && <div style={line}>{t.dataEmpty}</div>}
      {data.status === "invalid" && <div style={line}>{t.dataInvalid}</div>}
      {data.status === "ready" && (
        <>
          <div style={line}>{t.dataCounts(data.summary.workouts, data.summary.library, data.summary.routines)}</div>
          <div style={line}>{t.dataExportedAt(fmt(data.summary.exportedAt))}</div>
          <div style={line}>{t.dataImportedAt(fmt(data.importedAt))}</div>
        </>
      )}

      {pending?.ok ? (
        <div style={{ marginTop: fluidSize(12, 14), paddingTop: fluidSize(10, 12), borderTop: "1px solid var(--gs-line)" }}>
          {data.status === "ready" ? t.importReplaceAsk : t.importAsk}
          <div style={line}>{pending.fileName}</div>
          <div style={line}>{t.dataCounts(pending.summary.workouts, pending.summary.library, pending.summary.routines)}</div>
          <div style={line}>{t.dataExportedAt(fmt(pending.summary.exportedAt))}</div>
          {data.status === "ready" && isOlderBackup(pending.summary, data.summary) && (
            <div style={{ ...line, color: "#FF3B30" }}>{t.importOlder}</div>
          )}
          <div style={row}>
            <button type="button" style={smallBtnStyle(true)} onClick={onConfirm}>{t.importConfirm}</button>
            <button type="button" style={smallBtnStyle(false)} onClick={() => setPending(null)}>{t.importCancel}</button>
          </div>
        </div>
      ) : (
        <div style={row}>
          <button type="button" style={smallBtnStyle(true)} onClick={() => inputRef.current?.click()}>{t.importPick}</button>
          <button
            type="button"
            style={smallBtnStyle(false)}
            disabled={pasteImp.state.kind === "busy"}
            onClick={() => { setPending(null); setMsg(""); pasteImp.paste(); }}
          >
            {t.pastePick}
          </button>
        </div>
      )}
      <PasteStatus imp={pasteImp} />
      {pendingError && <div style={{ ...line, color: "#FF3B30" }}>{pendingError}</div>}
      {msg && <div style={line}>{msg}</div>}
      <input ref={inputRef} type="file" accept=".json,application/json" onChange={onPick} style={{ display: "none" }} />
    </Card>
  );
}
// ── GymReco 即時資料（b2b）────────────────────────────────────
// 從 GymReco 打開時取代 ImportCard。不提供匯入：即時資料優先，匯入了也不會用到。
function LiveCard() {
  const t = T[useLang()];
  const { data } = useData();
  const line = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(4, 6) };
  return (
    <Card>
      {t.importTitle}
      <div style={line}>{t.liveUsing}</div>
      {data.status === "empty" && <div style={line}>{t.liveEmpty}</div>}
      {data.status === "invalid" && <div style={line}>{t.liveInvalid}</div>}
      {data.status === "ready" && (
        <div style={line}>{t.dataCounts(data.summary.workouts, data.summary.library, data.summary.routines)}</div>
      )}
    </Card>
  );
}
// ── 方向 1 實測：連動偵測（暫時，測完整段刪除）──────────────
// 只數各前綴的 key 數量與大小，不讀內容、不寫入；另外顯示開啟方式與來源網址，方便判斷是在哪個容器裡打開的。
function LinkProbe() {
  const probe = () => {
    const out = { wt: 0, wtBytes: 0, gs: 0, other: 0, error: false };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (k.startsWith("wt_")) { out.wt += 1; out.wtBytes += (k.length + (localStorage.getItem(k) || "").length) * 2; }
        else if (k.startsWith("gs_")) out.gs += 1;
        else out.other += 1;
      }
    } catch { out.error = true; }
    return out;
  };
  const [p, setP] = useState(probe);
  
  // Cache Storage 傳遞測試：在「GymReco 裡打開的 GymStats」寫入，在「主畫面 GymStats」讀取
  const TEST_CACHE = "gs-handoff-test"; // 不是 gs-precache- 開頭，SW 更新時不會被刪
  const TEST_URL = "/gymstats/__handoff-test";
  const [cacheMsg, setCacheMsg] = useState("");
  const writeMark = async () => {
    try {
      const c = await caches.open(TEST_CACHE);
      const body = JSON.stringify({ at: new Date().toLocaleString("zh-TW"), wt: p.wt, standalone, referrer: document.referrer });
      await c.put(new Request(TEST_URL), new Response(body, { headers: { "Content-Type": "application/json" } }));
      setCacheMsg(`已寫入：${body}`);
    } catch (e) { setCacheMsg(`寫入失敗：${e.message}`); }
  };
  const readMark = async () => {
    try {
      const res = await (await caches.open(TEST_CACHE)).match(TEST_URL);
      setCacheMsg(res ? `讀到：${await res.text()}` : "讀不到標記（沒有共用，或還沒寫入）");
    } catch (e) { setCacheMsg(`讀取失敗：${e.message}`); }
  };

  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const line = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(4, 6), wordBreak: "break-all" };
  return (
    <Card>
      連動偵測（暫時）
      <div style={line}>開啟方式：{standalone ? "standalone（主畫面 App 或其內建瀏覽器）" : "瀏覽器分頁"}</div>
      <div style={line}>來源：{document.referrer || "（無）"}</div>
      {p.error ? <div style={line}>無法讀取 localStorage。</div> : (
        <>
          <div style={line}>wt_：{p.wt} 個 key，約 {(p.wtBytes / 1024).toFixed(1)} KB</div>
          <div style={line}>gs_：{p.gs} 個 key；其他：{p.other} 個</div>
        </>
      )}
      <div style={{ display: "flex", gap: fluidSize(8, 10), flexWrap: "wrap", marginTop: fluidSize(8, 10) }}>
        <button type="button" style={smallBtnStyle(false)} onClick={() => setP(probe())}>重新偵測</button>
        <button type="button" style={smallBtnStyle(false)} onClick={writeMark}>寫入測試標記</button>
        <button type="button" style={smallBtnStyle(false)} onClick={readMark}>讀取測試標記</button>
      </div>
      {cacheMsg && <div style={line}>{cacheMsg}</div>}
    </Card>
  );
}

export default function AboutTab({ setLang, fontKey, setFontKey }) {
  const lang = useLang();
  const t = T[lang];
  const { data } = useData();
  const fontOptions = Object.keys(FONT_SCALES).map((id) => ({ id, label: t[FONT_LABEL_KEY[id]] || id }));

  return (
    <TabPage title={t.navAbout}>
      <SectionTitle>{t.settingsTitle}</SectionTitle>
      <Card>
        {t.settingsLang}
        <Segmented options={LANGS} value={lang} onChange={setLang} />
      </Card>
      <Card>
        {t.settingsFontSize}
        <Segmented options={fontOptions} value={fontKey} onChange={setFontKey} />
      </Card>

      <SectionTitle>{t.aboutData}</SectionTitle>
      {data.source === "live" ? <LiveCard /> : <ImportCard />}
      <LinkProbe />
      <Card onClick={() => pushRoute("/validate")}>{t.aboutValidate} ›</Card>
    </TabPage>
  );
}

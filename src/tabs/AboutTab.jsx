// AboutTab.jsx：關於（設定區：語言、字級；資料區：匯入／清除 GymReco 備份、Routine 歷史（M4b）；簡介、匯出之後製作）
// 語言存 gs_lang、字級存 gs_font_scale，狀態放在 App（字級要傳給 AppShell）。
import TabPage, { Card, PAD_X, smallBtnStyle } from "./TabPage.jsx";
import { T, useLang, describeBackupError } from "../data/i18n.js";
import { fluidSize, fs, FONT_SCALES } from "../components/shell/scale.js";
import { pushRoute } from "../components/shell/router.js";
import { useRef, useState } from "react";
import { useData } from "../data/dataContext.js";
import { prepareImport, commitImport, isOlderBackup, clearBackup, readRoutineHistory } from "../core/dataStore.js";
import { IN_SUITE, goToSuite } from "../core/suite.js";
import { useDateTileSettings, DATE_FONTS } from "../components/tiles/dateTileSettings.js";
import { GRADIENT_STYLES } from "../components/MonthGradient.jsx";
import { removeAllOwn } from "../core/storage.js";

// 語言名稱用各自的語言顯示，不隨介面語言翻譯
const LANGS = [{ id: "zh", label: "中文" }, { id: "en", label: "English" }];
const FONT_LABEL_KEY = { normal: "fontNormal", large: "fontLarge", xlarge: "fontXLarge" };

const formatTime = (iso, lang) => {
  const d = new Date(iso ?? "");
  return Number.isNaN(d.getTime())
    ? String(iso ?? "—")
    : d.toLocaleString(lang === "zh" ? "zh-TW" : "en-US", { dateStyle: "medium", timeStyle: "short" });
};

const Segmented = ({ options, value, onChange, columns = options.length }) => (
  <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: fluidSize(6, 8), marginTop: fluidSize(8, 10) }}>
    {options.map((o) => {
      const on = o.id === value;
      return (
        <button
          key={o.id}
          type="button"
          aria-pressed={on}
          onClick={() => onChange(o.id)}
          style={{
            minWidth: 0, padding: `${fluidSize(8, 10)} 0`,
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
// 清除資料：按「清除資料」→ 確認 → clearBackup()（只清 gs_backup，Routine 歷史保留）→ reload()。

function ImportCard() {
  const lang = useLang();
  const t = T[lang];
  const { data, reload } = useData();
  const inputRef = useRef(null);
  const [pending, setPending] = useState(null); // prepareImport 的結果
  const [clearing, setClearing] = useState(false); // 正在等使用者確認清除
  const [msg, setMsg] = useState("");

  const line = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(4, 6) };
  const row = { display: "flex", gap: fluidSize(8, 10), marginTop: fluidSize(10, 12) };
  const panel = { marginTop: fluidSize(12, 14), paddingTop: fluidSize(10, 12), borderTop: "1px solid var(--gs-line)" };

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 同一個檔案再選一次也會觸發
    if (!file) return;
    setMsg("");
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
  const askClear = () => { setPending(null); setMsg(""); setClearing(true); };
  const onClear = () => {
    clearBackup();
    setClearing(false);
    reload();
    setMsg(t.clearDone);
  };
  const pendingError = pending && !pending.ok && (
    pending.code === "badJson" ? t.importBadJson
      : pending.code === "badBackup" ? describeBackupError(t, pending.check)
      : t.appReadFail(pending.message)
  );

  let actions;
  if (pending?.ok) {
    actions = (
      <div style={panel}>
        {data.status === "ready" ? t.importReplaceAsk : t.importAsk}
        <div style={line}>{pending.fileName}</div>
        <div style={line}>{t.dataCounts(pending.summary.workouts, pending.summary.library, pending.summary.routines)}</div>
        <div style={line}>{t.dataExportedAt(formatTime(pending.summary.exportedAt, lang))}</div>
        {data.status === "ready" && isOlderBackup(pending.summary, data.summary) && (
          <div style={{ ...line, color: "#FF3B30" }}>{t.importOlder}</div>
        )}
        <div style={row}>
          <button type="button" style={smallBtnStyle(true)} onClick={onConfirm}>{t.importConfirm}</button>
          <button type="button" style={smallBtnStyle(false)} onClick={() => setPending(null)}>{t.importCancel}</button>
        </div>
      </div>
    );
  } else if (clearing) {
    actions = (
      <div style={panel}>
        {t.clearAsk}
        <div style={line}>{t.clearNote}</div>
        <div style={row}>
          <button type="button" style={{ ...smallBtnStyle(false), color: "#FF3B30" }} onClick={onClear}>{t.clearConfirm}</button>
          <button type="button" style={smallBtnStyle(false)} onClick={() => setClearing(false)}>{t.importCancel}</button>
        </div>
      </div>
    );
  } else {
    actions = (
      <div style={row}>
        <button type="button" style={smallBtnStyle(true)} onClick={() => inputRef.current?.click()}>{t.importPick}</button>
        {data.status !== "empty" && (
          <button type="button" style={{ ...smallBtnStyle(false), color: "#FF3B30" }} onClick={askClear}>{t.clearData}</button>
        )}
      </div>
    );
  }

  return (
    <Card>
      {t.importTitle}
      {data.status === "empty" && <div style={line}>{t.dataEmpty}</div>}
      {data.status === "invalid" && <div style={line}>{t.dataInvalid}</div>}
      {data.status === "ready" && (
        <>
          <div style={line}>{t.dataCounts(data.summary.workouts, data.summary.library, data.summary.routines)}</div>
          <div style={line}>{t.dataExportedAt(formatTime(data.summary.exportedAt, lang))}</div>
          <div style={line}>{t.dataImportedAt(formatTime(data.importedAt, lang))}</div>
        </>
      )}

      {actions}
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
// ── Routine 歷史（b3）─────────────────────────────────────────
// 平常顯示筆數與最新時間；展開後逐筆列出（新的在上）：時間、來源、規則條數。唯讀。
function RoutineHistoryCard() {
  const lang = useLang();
  const t = T[lang];
  useData(); // 匯入或即時資料變動後跟著重新讀取歷史
  const [open, setOpen] = useState(false);
  const history = readRoutineHistory();
  const latest = history[history.length - 1];
  const line = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(4, 6) };
  return (
    <Card>
      {t.historyTitle}
      {history.length === 0 ? (
        <div style={line}>{t.historyEmpty}</div>
      ) : (
        <>
          <div style={line}>{t.historyCount(history.length)}</div>
          <div style={line}>{t.historyLatest(formatTime(latest?.importedAt, lang))}</div>
          <div style={{ marginTop: fluidSize(10, 12) }}>
            <button type="button" aria-expanded={open} style={smallBtnStyle(false)} onClick={() => setOpen(!open)}>
              {open ? t.historyHide : t.historyShow}
            </button>
          </div>
          {open && history.map((h, i) => (
            <div key={i} style={{ marginTop: fluidSize(8, 10), paddingTop: fluidSize(8, 10), borderTop: "1px solid var(--gs-line)" }}>
              <div style={{ fontSize: fs(13) }}>{formatTime(h?.importedAt, lang)}</div>
              <div style={line}>
                {h?.source === "live" ? t.historyFromLive : t.historyFromImport}
                {" · "}
                {t.historyRules(Array.isArray(h?.routines) ? h.routines.length : 0)}
              </div>
            </div>
          )).reverse()}
        </>
      )}
    </Card>
  );
}

const GRADIENT_LABEL_KEY = { linear: "gradLinear", conic: "gradConic" };

// 首頁日期格的設定
function DateTileCards() {
  const t = T[useLang()];
  const { gradientStyle, setGradientStyle, fontId, setFontId } = useDateTileSettings();
  return (
    <>
      <Card>
        {t.settingsDateGradient}
        <Segmented
          options={GRADIENT_STYLES.map((id) => ({ id, label: t[GRADIENT_LABEL_KEY[id]] }))}
          value={gradientStyle} onChange={setGradientStyle}
        />
      </Card>
      <Card>
        {t.settingsDateFont}
        <Segmented
          columns={3}
          options={DATE_FONTS.map((f) => ({ id: f.id, label: t[f.labelKey] }))}
          value={fontId} onChange={setFontId}
        />
      </Card>
    </>
  );
}

// ── 重設 GymStats：清掉所有 gs_ key 後重新載入（不碰 GymReco 的 wt_）──
function ResetCard() {
  const t = T[useLang()];
  const [asking, setAsking] = useState(false);
  const line = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(4, 6) };
  const row = { display: "flex", gap: fluidSize(8, 10), marginTop: fluidSize(10, 12) };
  const red = { ...smallBtnStyle(false), color: "#FF3B30" };
  const onReset = () => { removeAllOwn(); window.location.reload(); };
  return (
    <Card>
      {t.resetTitle}
      <div style={line}>{t.resetNote}</div>
      {asking ? (
        <>
          <div style={{ marginTop: fluidSize(10, 12) }}>{t.resetAsk}</div>
          <div style={line}>{t.resetDetail}</div>
          <div style={row}>
            <button type="button" style={red} onClick={onReset}>{t.resetConfirm}</button>
            <button type="button" style={smallBtnStyle(false)} onClick={() => setAsking(false)}>{t.importCancel}</button>
          </div>
        </>
      ) : (
        <div style={row}>
          <button type="button" style={red} onClick={() => setAsking(true)}>{t.resetButton}</button>
        </div>
      )}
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
      {IN_SUITE && <Card onClick={goToSuite}>{t.backToSuite} ›</Card>}
      <SectionTitle>{t.settingsTitle}</SectionTitle>
      <Card>
        {t.settingsLang}
        <Segmented options={LANGS} value={lang} onChange={setLang} />
      </Card>
      <Card>
        {t.settingsFontSize}
        <Segmented options={fontOptions} value={fontKey} onChange={setFontKey} />
      </Card>
      <DateTileCards />
      <SectionTitle>{t.aboutData}</SectionTitle>
      {data.source === "live" ? <LiveCard /> : <ImportCard />}
      <RoutineHistoryCard />
      <ResetCard />
      {process.env.NODE_ENV === "development" && (
        <Card onClick={() => pushRoute("/validate")}>{t.aboutValidate} ›</Card>
      )}
    </TabPage>
  );
}

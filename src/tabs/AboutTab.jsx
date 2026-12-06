// AboutTab.jsx：關於（UI_draft_8）
//   回到 GymSuite（僅 GymSuite 版）→ 簡介 → 語言 → 顯示設定 → 連結 → 資料管理
// 語言存 gs_lang、字級存 gs_font_scale，狀態放在 App（字級要傳給 AppShell）。
// 匯入確認、清除資料、Routine 歷史、重設都在底部彈窗（ShellSheet）處理。
// 外觀參數在 aboutStyle.js。
import { useRef, useState } from "react";
import TabPage, { PAD_X, smallBtnStyle } from "./TabPage.jsx";
import { ABOUT_STYLE as S, useAboutColors } from "./aboutStyle.js";
import { T, useLang, describeBackupError } from "../data/i18n.js";
import { fluidSize, fs, FONT_SCALES } from "../components/shell/scale.js";
import { pushRoute } from "../components/shell/router.js";
import ShellSheet from "../components/ShellSheet.jsx";
import { useData } from "../data/dataContext.js";
import { prepareImport, commitImport, isOlderBackup, clearBackup, readRoutineHistory } from "../core/dataStore.js";
import { IN_SUITE, goToSuite } from "../core/suite.js";
import { useDateTileSettings, DATE_FONTS } from "../components/tiles/dateTileSettings.js";
import { GRADIENT_STYLES } from "../components/MonthGradient.jsx";
import { removeAllOwn } from "../core/storage.js";

// 語言名稱用各自的語言顯示，不隨介面語言翻譯
const LANGS = [{ id: "zh", label: "中文" }, { id: "en", label: "English" }];
const FONT_LABEL_KEY = { normal: "fontNormal", large: "fontLarge", xlarge: "fontXLarge" };
const GRADIENT_LABEL_KEY = { linear: "gradLinear", conic: "gradConic" };

const asset = (name) => `${process.env.PUBLIC_URL}/link-icons/${name}.png`;
// suite：在 GymSuite 裡是否顯示
const LINKS = [
  { id: "github", title: "GitHub", url: "https://github.com/RubyChenHaii/gymstats", suite: true },
  { id: "gymreco", title: "GymReco", url: "https://github.com/RubyChenHaii/gymreco", suite: false },
  { id: "gymsuite", title: "GymSuite", url: "https://github.com/RubyChenHaii/gymsuite", suite: true },
];

const formatTime = (iso, lang) => {
  const d = new Date(iso ?? "");
  return Number.isNaN(d.getTime())
    ? String(iso ?? "—")
    : d.toLocaleString(lang === "zh" ? "zh-TW" : "en-US", { dateStyle: "medium", timeStyle: "short" });
};

// ── 共用小元件 ───────────────────────────────────────────────
function Box({ children, style }) {
  const C = useAboutColors();
  return (
    <div style={{ margin: `0 ${PAD_X}`, padding: fluidSize(...S.cardPad), borderRadius: fluidSize(...S.cardRadius), background: C.card, ...style }}>
      {children}
    </div>
  );
}

function SectionTitle({ children }) {
  const C = useAboutColors();
  return (
    <h2 style={{ margin: `${fluidSize(...S.sectionGap)} calc(${PAD_X} + ${fluidSize(8, 10)}) ${fluidSize(...S.titleGap)}`, fontSize: fs(S.sectionTitleSize), fontWeight: 700, color: C.title }}>
      {children}
    </h2>
  );
}

function Segmented({ options, value, onChange, bold = false }) {
  const C = useAboutColors();
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, gap: fluidSize(...S.buttonGap) }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            style={{
              minWidth: 0, minHeight: fluidSize(...S.buttonHeight), padding: `${fluidSize(4, 6)}`,
              border: 0, borderRadius: fluidSize(...S.buttonRadius), cursor: "pointer",
              font: "inherit", fontSize: fs(S.buttonTextSize), fontWeight: bold ? 700 : 500,
              background: on ? C.selected : C.button, color: on ? C.selectedText : C.buttonText,
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// kind："primary"｜"danger"｜"plain"
function DataButton({ kind, disabled, onClick, children }) {
  const C = useAboutColors();
  const look = kind === "primary"
    ? { background: C.primary, color: C.primaryText, border: `1px solid ${C.primary}` }
    : { background: C.outlineBg, color: kind === "danger" ? C.danger : C.outline, border: `1px solid ${kind === "danger" ? C.danger : C.outline}` };
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        width: "100%", minHeight: fluidSize(...S.dataButtonHeight), padding: `${fluidSize(4, 6)}`,
        borderRadius: fluidSize(...S.buttonRadius), font: "inherit", fontSize: fs(S.dataButtonTextSize), fontWeight: 700,
        cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.4 : 1, ...look,
      }}
    >
      {children}
    </button>
  );
}

// 資料管理卡：左邊資訊、右邊按鈕
function DataCard({ title, lines, buttons, note }) {
  const C = useAboutColors();
  return (
    <Box style={{ marginBottom: fluidSize(...S.cardGap) }}>
      <div style={{ display: "flex", gap: fluidSize(8, 10), alignItems: "center" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: fs(S.dataTitleSize), marginBottom: fluidSize(8, 10) }}>{title}</div>
          {lines.filter(Boolean).map((l, i) => (
            <div key={i} style={{ fontSize: fs(S.dataTextSize), color: C.dim, lineHeight: 1.6 }}>{l}</div>
          ))}
        </div>
        {buttons && (
          <div style={{ flexShrink: 0, width: fluidSize(...S.dataButtonWidth), display: "flex", flexDirection: "column", gap: fluidSize(...S.buttonGap) }}>
            {buttons}
          </div>
        )}
      </div>
      {note}
    </Box>
  );
}

// 彈窗裡的說明與確認列
const sheetLine = { fontSize: fs(13), color: "var(--gs-fg-dim)", marginTop: fluidSize(6, 8), lineHeight: 1.6 };

function SheetActions({ confirm, danger, onConfirm, onCancel }) {
  const C = useAboutColors();
  const t = T[useLang()];
  const style = danger ? { ...smallBtnStyle(false), color: C.danger, border: `1px solid ${C.danger}` } : smallBtnStyle(true);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: fluidSize(8, 10), marginTop: fluidSize(16, 20) }}>
      <button type="button" style={style} onClick={onConfirm}>{confirm}</button>
      <button type="button" style={smallBtnStyle(false)} onClick={onCancel}>{t.importCancel}</button>
    </div>
  );
}

// ── 簡介 ─────────────────────────────────────────────────────
function IntroCard() {
  const C = useAboutColors();
  const t = T[useLang()];
  const size = fluidSize(...S.introIcon);
  return (
    <Box style={{ display: "flex", alignItems: "center", gap: fluidSize(14, 18), marginTop: IN_SUITE ? fluidSize(10, 12) : 0 }}>
      <img src={asset("gymstats")} alt="" style={{ width: size, height: size, flexShrink: 0, borderRadius: fluidSize(...S.introIconRadius), boxShadow: C.iconShadow }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: fs(S.introTitleSize), fontWeight: 700 }}>GymStats</div>
        {/* pre-line：i18n 字串裡的 \n 會換行 */}
        <div style={{ marginTop: fluidSize(4, 6), fontSize: fs(S.introTextSize), lineHeight: S.introLineHeight, whiteSpace: "pre-line" }}>
          {t.aboutIntro}
        </div>
      </div>
    </Box>
  );
}

// ── 顯示設定 ─────────────────────────────────────────────────
function DisplayCard({ fontKey, setFontKey }) {
  const t = T[useLang()];
  const { gradientStyle, setGradientStyle, fontId, setFontId } = useDateTileSettings();
  const group = (label, control, first) => (
    <div style={{ marginTop: first ? 0 : fluidSize(12, 14) }}>
      <div style={{ fontSize: fs(S.dataTitleSize), margin: `0 ${fluidSize(4, 6)} ${fluidSize(6, 8)}` }}>{label}</div>
      {control}
    </div>
  );
  return (
    <Box>
      {group(t.aboutFontSize, (
        <Segmented
          options={Object.keys(FONT_SCALES).map((id) => ({ id, label: t[FONT_LABEL_KEY[id]] || id }))}
          value={fontKey} onChange={setFontKey}
        />
      ), true)}
      {group(t.settingsDateFont, (
        <Segmented options={DATE_FONTS.map((f) => ({ id: f.id, label: t[f.labelKey] }))} value={fontId} onChange={setFontId} />
      ))}
      {group(t.aboutGradient, (
        <Segmented
          options={GRADIENT_STYLES.map((id) => ({ id, label: t[GRADIENT_LABEL_KEY[id]] }))}
          value={gradientStyle} onChange={setGradientStyle}
        />
      ))}
    </Box>
  );
}

// ── 連結（開 repo 頁面）──────────────────────────────────────
function LinksCard() {
  const C = useAboutColors();
  const size = fluidSize(...S.linkIcon);
  const links = LINKS.filter((l) => !IN_SUITE || l.suite);
  return (
    <Box style={{ padding: 0, overflow: "hidden" }}>
      {links.map((l, i) => (
        <a
          key={l.id}
          href={l.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex", alignItems: "center", gap: fluidSize(14, 18), padding: fluidSize(...S.cardPad),
            borderTop: i ? `1px solid ${C.line}` : 0, color: "inherit", textDecoration: "none",
          }}
        >
          <img src={asset(l.id)} alt="" style={{ width: size, height: size, flexShrink: 0, borderRadius: fluidSize(...S.linkIconRadius) }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: fs(S.linkTitleSize), fontWeight: 600 }}>{l.title}</div>
            <div style={{ fontSize: fs(S.linkUrlSize), color: C.dim, overflowWrap: "anywhere", marginTop: fluidSize(2, 4) }}>{l.url.replace(/^https:\/\//, "")}</div>
          </div>
        </a>
      ))}
    </Box>
  );
}

// ── GymReco 資料 ─────────────────────────────────────────────
// 匯入：選檔 → prepareImport 檢查與預覽 → 彈窗按「匯入」才 commitImport 寫入（整份取代）→ reload()。
// 清除：彈窗確認 → clearBackup()（只清 gs_backup，Routine 歷史保留）→ reload()。
// 即時資料（GymSuite）：只顯示筆數，沒有按鈕。
function RecoDataCard() {
  const C = useAboutColors();
  const lang = useLang();
  const t = T[lang];
  const { data, reload } = useData();
  const inputRef = useRef(null);
  const [pending, setPending] = useState(null); // prepareImport 的結果（ok 時開彈窗）
  const [clearing, setClearing] = useState(false);
  const [msg, setMsg] = useState("");
  const [sheetError, setSheetError] = useState("");
  const counts = data.status === "ready" && t.dataCounts(data.summary.workouts, data.summary.library, data.summary.routines);

  if (data.source === "live") {
    return (
      <DataCard
        title={t.importTitle}
        lines={[
          counts,
          data.status === "ready" && t.aboutLive,
          data.status === "empty" && t.liveEmpty,
          data.status === "invalid" && t.liveInvalid,
        ]}
      />
    );
  }

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 同一個檔案再選一次也會觸發
    if (!file) return;
    setMsg("");
    setSheetError("");
    try { setPending(prepareImport(await file.text(), file.name)); }
    catch (err) { setPending({ ok: false, code: "readFail", message: err.message }); }
  };
  const onImport = () => {
    const r = commitImport(pending);
    if (!r.ok) { setSheetError(t.importWriteFail); return; }
    setPending(null);
    reload();
    setMsg(r.historyOk ? t.importDone : t.importDoneNoHistory);
  };
  const onClear = () => {
    clearBackup();
    setClearing(false);
    reload();
    setMsg(t.clearDone);
  };
  const pickError = pending && !pending.ok && (
    pending.code === "badJson" ? t.importBadJson
      : pending.code === "badBackup" ? describeBackupError(t, pending.check)
      : t.appReadFail(pending.message)
  );
  const noteStyle = { fontSize: fs(S.dataTextSize), marginTop: fluidSize(8, 10), lineHeight: 1.6 };

  return (
    <>
      <DataCard
        title={t.importTitle}
        lines={[
          counts,
          data.status === "ready" && t.dataExportedAt(formatTime(data.summary.exportedAt, lang)),
          data.status === "ready" && t.dataImportedAt(formatTime(data.importedAt, lang)),
          data.status === "empty" && t.dataEmpty,
          data.status === "invalid" && t.dataInvalid,
        ]}
        buttons={
          <>
            <DataButton kind="primary" onClick={() => inputRef.current?.click()}>{t.importPick}</DataButton>
            <DataButton kind="danger" disabled={data.status === "empty"} onClick={() => { setMsg(""); setClearing(true); }}>{t.clearData}</DataButton>
          </>
        }
        note={
          <>
            {pickError && <div style={{ ...noteStyle, color: C.danger }}>{pickError}</div>}
            {msg && <div style={{ ...noteStyle, color: C.dim }}>{msg}</div>}
          </>
        }
      />
      <input ref={inputRef} type="file" accept=".json,application/json" onChange={onPick} style={{ display: "none" }} />

      {pending?.ok && (
        <ShellSheet title={t.importPick} onClose={() => setPending(null)}>
          <div style={{ fontSize: fs(15) }}>{data.status === "ready" ? t.importReplaceAsk : t.importAsk}</div>
          <div style={{ ...sheetLine, overflowWrap: "anywhere" }}>{pending.fileName}</div>
          <div style={sheetLine}>{t.dataCounts(pending.summary.workouts, pending.summary.library, pending.summary.routines)}</div>
          <div style={sheetLine}>{t.dataExportedAt(formatTime(pending.summary.exportedAt, lang))}</div>
          {data.status === "ready" && isOlderBackup(pending.summary, data.summary) && (
            <div style={{ ...sheetLine, color: C.danger }}>{t.importOlder}</div>
          )}
          {sheetError && <div style={{ ...sheetLine, color: C.danger }}>{sheetError}</div>}
          <SheetActions confirm={t.importConfirm} onConfirm={onImport} onCancel={() => setPending(null)} />
        </ShellSheet>
      )}

      {clearing && (
        <ShellSheet title={t.clearData} onClose={() => setClearing(false)}>
          <div style={{ fontSize: fs(15) }}>{t.clearAsk}</div>
          <div style={sheetLine}>{t.clearNote}</div>
          <SheetActions danger confirm={t.clearConfirm} onConfirm={onClear} onCancel={() => setClearing(false)} />
        </ShellSheet>
      )}
    </>
  );
}

// ── GymStats 資料：Routine 歷史與重設 ─────────────────────────
// 重設：清掉所有 gs_ key 後重新載入（不碰 GymReco 的 wt_）。
function StatsDataCard() {
  const lang = useLang();
  const t = T[lang];
  useData(); // 匯入或即時資料變動後跟著重新讀取歷史
  const [sheet, setSheet] = useState(null); // "history"｜"reset"｜null
  const history = readRoutineHistory();
  const latest = history[history.length - 1];
  const close = () => setSheet(null);
  const onReset = () => { removeAllOwn(); window.location.reload(); };

  return (
    <>
      <DataCard
        title={t.aboutStatsData}
        lines={history.length === 0
          ? [`${t.historyTitle}${t.aboutColon}${t.historyEmpty}`]
          : [`${t.historyTitle}${t.aboutColon}${t.historyCount(history.length)}`, t.historyLatest(formatTime(latest?.importedAt, lang))]}
        buttons={
          <>
            <DataButton kind="plain" disabled={history.length === 0} onClick={() => setSheet("history")}>{t.aboutViewHistory}</DataButton>
            <DataButton kind="danger" onClick={() => setSheet("reset")}>{t.resetTitle}</DataButton>
          </>
        }
      />

      {sheet === "history" && (
        <ShellSheet title={t.historyTitle} onClose={close}>
          <div style={{ ...sheetLine, marginTop: 0 }}>{t.historyCount(history.length)}</div>
          {history.map((h, i) => (
            <div key={i} style={{ marginTop: fluidSize(8, 10), paddingTop: fluidSize(8, 10), borderTop: "1px solid var(--gs-line)" }}>
              <div style={{ fontSize: fs(14) }}>{formatTime(h?.importedAt, lang)}</div>
              <div style={sheetLine}>
                {h?.source === "live" ? t.historyFromLive : t.historyFromImport}
                {" · "}
                {t.historyRules(Array.isArray(h?.routines) ? h.routines.length : 0)}
              </div>
            </div>
          )).reverse()}
        </ShellSheet>
      )}

      {sheet === "reset" && (
        <ShellSheet title={t.resetTitle} onClose={close}>
          <div style={{ fontSize: fs(15) }}>{t.resetAsk}</div>
          <div style={sheetLine}>{t.resetDetail}</div>
          <SheetActions danger confirm={t.resetConfirm} onConfirm={onReset} onCancel={close} />
        </ShellSheet>
      )}
    </>
  );
}

export default function AboutTab({ setLang, fontKey, setFontKey }) {
  const C = useAboutColors();
  const lang = useLang();
  const t = T[lang];
  const wideButton = {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    width: `calc(100% - 2 * ${PAD_X})`, margin: `${fluidSize(10, 12)} ${PAD_X} 0`,
    padding: `${fluidSize(10, 12)} ${fluidSize(14, 16)}`,
    border: 0, borderRadius: fluidSize(...S.buttonRadius), cursor: "pointer",
    background: C.button, color: C.link, font: "inherit", fontSize: fs(15), fontWeight: 700,
  };

  return (
    <TabPage tab="about" header={t.navAbout}>

      {IN_SUITE && (
        <button type="button" onClick={goToSuite} style={{ ...wideButton, marginTop: 0 }}>
          <span>{t.backToSuite}</span>
          <span aria-hidden="true" style={{ fontSize: fs(20), lineHeight: 1 }}>›</span>
        </button>
      )}

      <IntroCard />

      {!IN_SUITE && (
        <>
          <SectionTitle>{t.aboutLangTitle}</SectionTitle>
          <div style={{ margin: `0 calc(${PAD_X} + ${fluidSize(8, 10)})` }}>
            <Segmented bold options={LANGS} value={lang} onChange={setLang} />
          </div>
        </>
      )}

      <SectionTitle>{t.aboutDisplay}</SectionTitle>
      <DisplayCard fontKey={fontKey} setFontKey={setFontKey} />

      <SectionTitle>{t.aboutLinks}</SectionTitle>
      <LinksCard />

      <SectionTitle>{t.aboutManage}</SectionTitle>
      <RecoDataCard />
      <StatsDataCard />

      {process.env.NODE_ENV === "development" && (
        <button type="button" onClick={() => pushRoute("/validate")} style={{ ...wideButton, color: C.buttonText }}>
          <span>{t.aboutValidate}</span><span aria-hidden="true">›</span>
        </button>
      )}
    </TabPage>
  );
}

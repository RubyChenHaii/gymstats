// TileMenu.jsx：首頁 Tile 長按後跳出的設定選單（底部彈窗）（G3）
// 流程：
//   空白格            → 小／大樣式、選擇顯示內容
//   運動統計／上次運動日 → 小／大樣式、編輯 tile（選擇顯示內容）、移除
//   今日日期          → 只有移除（沒有大小選擇；之後加上「移動」）
//   選「運動統計」     → 再選運動：最近做過的運動（自動）或指定某個運動
// 「移除」＝變成空白灰格（長按空白格可再選內容）；改大小、選內容後選單會關閉。
// 彈窗用 portal 放進外殼根節點（蓋過導覽列），不需要改 App／AppShell。
// 剛長按完手指還按在畫面上，放開時的 click 會落在彈窗上，所以彈窗開啟後 guardMs 內不接受點擊。
import { useMemo, useState } from "react";
import ShellSheet from "../ShellSheet.jsx";
import { useC, GLASS_SURFACE_SHADOW } from "../../theme.js";
import { useData } from "../../data/dataContext.js";
import { T, useLang } from "../../data/i18n.js";
import { listExercises, supportsLine } from "../../core/graph/series.js";
import { TILE_KINDS } from "../../core/homeLayout.js";
import { variantsOf } from "../../data/palette.js";
import { fluidSize, fs } from "../shell/scale.js";

export const SHEET = { 
  radius: [18, 22],     // 彈窗上緣圓角
  padding: [14, 18],    // 彈窗內距
  rowGap: 8,            // 列與列的間距
  rowPadding: [12, 14], // 每一列的內距
  rowRadius: [12, 14],  // 每一列的圓角
  sizeIcon: { small: [18, 16], large: [38, 16] }, // 大小選擇的示意圖形（寬、高 px）
  sizeIconRadius: 4,
  maxHeight: "78%",     // 彈窗最高佔外殼的比例
  slideMs: 220,         // 滑入時間
  guardMs: 350,         // 開啟後多久才接受點擊
  backdrop: "rgba(0,0,0,0.35)",
};

const KIND_KEY = {
  exercise: ["tileKindExercise", "tileKindExerciseDesc"],
  date: ["tileKindDate", "tileKindDateDesc"],
  lastDay: ["tileKindLastDay", "tileKindLastDayDesc"],
  sentence: ["tileKindSentence", "tileKindSentenceDesc"],
};
const TYPE_KEY = { weight: "graphTypeWeight", bodyweight: "graphTypeBodyweight", laps: "graphTypeLaps", distance: "graphTypeDistance" };

export function Row({ onClick, title, desc, leading, checked, danger }) {
  const C = useC();
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: "0.6em", width: "100%", textAlign: "left",
        marginBottom: SHEET.rowGap, padding: fluidSize(...SHEET.rowPadding), border: 0, borderRadius: fluidSize(...SHEET.rowRadius),
        background: C.card, boxShadow: GLASS_SURFACE_SHADOW, color: danger ? "#FF3B30" : "var(--gs-fg)",
        font: "inherit", fontSize: fs(16), cursor: "pointer",
      }}
    >
      {leading}
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", overflowWrap: "anywhere" }}>{title}</span>
        {desc && <span style={{ display: "block", marginTop: 2, fontSize: fs(12), color: "var(--gs-fg-dim)" }}>{desc}</span>}
      </span>
      {checked && <span style={{ flex: "none", color: "var(--gs-accent)", fontWeight: 700 }}>✓</span>}
    </button>
  );
}

// 小／大樣式的圖像化選擇：兩個按鈕，各畫一個示意方塊（小＝一欄寬、大＝兩欄寬）
export function SizePicker({ value, onChange, t }) {
  const C = useC();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SHEET.rowGap, marginBottom: SHEET.rowGap }}>
      {[["small", t.tileSizeSmall], ["large", t.tileSizeLarge]].map(([id, label]) => {
        const on = id === value;
        const [w, h] = SHEET.sizeIcon[id];
        return (
          <button
            key={id} type="button" aria-pressed={on} onClick={() => onChange(id)}
            style={{
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8,
              padding: fluidSize(...SHEET.rowPadding), borderRadius: fluidSize(...SHEET.rowRadius), cursor: "pointer",
              border: `1.5px solid ${on ? "var(--gs-accent)" : "transparent"}`, background: C.card, boxShadow: GLASS_SURFACE_SHADOW,
              color: "var(--gs-fg)", font: "inherit", fontSize: fs(14),
            }}
          >
            <span style={{ width: w, height: h, borderRadius: SHEET.sizeIconRadius, background: on ? "var(--gs-accent)" : "var(--gs-fg-dim)" }} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

const Dot = ({ color }) => (
  <span style={{ flex: "none", width: "0.65em", height: "0.65em", borderRadius: "50%", background: variantsOf(color).main }} />
);

// slot：目前這一格；onPick(新的 slot)；onSize("small"|"large")；onRemove()；onClose()
export default function TileMenu({ slot, onClose, onPick, onSize, onRemove }) {
  const t = T[useLang()];
  const { data } = useData();
  const isEmpty = slot.kind === "empty";
  const [view, setView] = useState("root"); // root | kinds | exercise
  const [pending, setPending] = useState(null); // 選圖型時暫存的運動 { libId }

  const exercises = useMemo(() => (data.status === "ready" ? listExercises(data.records) : []), [data]);
  // 選好運動後：支援折線圖的類型再問圖型，否則直接用長條圖
  const chooseExercise = (libId, type) => {
    if (!supportsLine(type)) { onPick({ kind: "exercise", libId }); return; }
    setPending({ libId });
    setView("chart");
  };

  let title;
  let back = null;
  let body;

  if (view === "root") {
    title = isEmpty ? t.tileEmptyLabel : t[KIND_KEY[slot.kind][0]];
    body = (
      <>
        {slot.kind !== "date" && <SizePicker value={slot.size} onChange={onSize} t={t} />}
        {slot.kind !== "date" && <Row title={`${isEmpty ? t.tileMenuPick : t.tileMenuEdit} ›`} onClick={() => setView("kinds")} />}
        {!isEmpty && <Row title={t.tileMenuRemove} danger onClick={onRemove} />}
      </>
    );
  } else if (view === "kinds") {
    title = t.tilePickTitle;
    back = "root";
    body = TILE_KINDS.map((kind) => (
      <Row
        key={kind}
        title={t[KIND_KEY[kind][0]]}
        desc={t[KIND_KEY[kind][1]]}
        checked={slot.kind === kind}
        onClick={() => (kind === "exercise" ? setView("exercise") : onPick({ kind }))}
      />
    ));
  } else if (view === "chart") {
    title = t.tilePickChart;
    back = "exercise";
    const same = slot.kind === "exercise" && slot.libId === pending.libId;
    body = [["bar", t.tileChartBar, t.tileChartBarDesc], ["line", t.tileChartLine, t.tileChartLineDesc]].map(([id, name, desc]) => (
      <Row
        key={id} title={name} desc={desc}
        checked={same && (slot.chart || "line") === id}
        onClick={() => onPick({ kind: "exercise", libId: pending.libId, chart: id })}
      />
    ));
  } else {
    title = t.tilePickExercise;
    back = "kinds";
    const onExercise = slot.kind === "exercise";
    body = (
      <>
        <Row
          title={t.tileExerciseRecent} desc={t.tileExerciseRecentDesc}
          checked={onExercise && !slot.libId}
          onClick={() => chooseExercise(null, exercises[0]?.type)}
        />
        {exercises.map((ex) => (
          <Row
            key={ex.libId}
            leading={<Dot color={ex.color} />}
            title={ex.name || t.graphDeleted}
            desc={`${t[TYPE_KEY[ex.type]]} · ${t.graphListMeta(ex.dayCount, ex.lastDate)}`}
            checked={onExercise && slot.libId === ex.libId}
            onClick={() => chooseExercise(ex.libId, ex.type)}
          />
        ))}
        {exercises.length === 0 && <div style={{ padding: "8px 4px", color: "var(--gs-fg-dim)", fontSize: fs(14) }}>{t.graphNoData}</div>}
      </>
    );
  }

    return (
    <ShellSheet title={title} onClose={onClose} guard>
      {back && (
        <button
          type="button" onClick={() => setView(back)}
          style={{ display: "block", marginBottom: fluidSize(10, 12), padding: 0, border: 0, background: "none", cursor: "pointer", font: "inherit", fontSize: fs(16), color: "var(--gs-accent)" }}
        >
          ‹ {t.back}
        </button>
      )}
      {body}
    </ShellSheet>
  );
}

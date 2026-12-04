// StatTiles.jsx：Stats 詳細頁下方的小 Tile 列（運動頁、單日頁）
// 最多 2 個小 Tile（理想區間切大樣式時佔兩格，另一格暫時收起，切回小樣式就回來）。
// 手勢同首頁：長按後直接拖＝左右互換；長按原地放開＝選單；長按空位＝加回 Tile。
// 版面存在 core/statLayout.js。
import { useState } from "react";
import { TileGrid, TILE_RADIUS } from "./Tile.jsx";
import useTileDrag from "./useTileDrag.js";
import useLongPress from "./useLongPress.js";
import IdealMenu from "./IdealMenu.jsx";
import { IdealCard, IdealEditor } from "./IdealRangeTile.jsx";
import LastDateTile from "./LastDateTile.jsx";
import DayIdealTile from "./DayIdealTile.jsx";
import ExerciseTile from "./ExerciseTile.jsx";
import ShellSheet from "../ShellSheet.jsx";
import { Row } from "./TileMenu.jsx";
import { useStatLayout } from "../../core/statLayout.js";
import { useIdeal, getIdeal, setIdealSize, setIdealWeights, idealRows, supportsIdeal } from "../../core/idealRange.js";
import { listExercises } from "../../core/graph/series.js";
import { T, useLang } from "../../data/i18n.js";
import { fluidSize } from "../shell/scale.js";

const STAT_TILES_STYLE = {
  paddingTop: [2, 4],  // 短句與 Tile 列之間額外的間距（fluidSize；TileGrid 本身另有 4～6）
  liftScale: 1.05,
  liftShadow: "drop-shadow(0 8px 14px rgba(0,0,0,0.28))",
  dropOutline: "2px dashed var(--gs-fg-dim)",
};
const S = STAT_TILES_STYLE;

const KIND_KEY = {
  ideal: ["idealTitle", "statTileIdealDesc"],
  lastDate: ["statTileLastDate", "statTileLastDateDesc"],
  dayIdeal: ["statTileDayIdeal", "statTileDayIdealDesc"],
  dayLine: ["statTileDayLine", "statTileDayLineDesc"],
};

const cellStyle = (col, large) => ({ gridRow: 1, gridColumn: large ? "1 / -1" : col + 1, minWidth: 0, minHeight: 0 });
const noSelect = { userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" };

function Blank({ col, label, onLongPress }) {
  const press = useLongPress(onLongPress);
  return <div aria-label={label} {...press} style={{ ...cellStyle(col, false), ...noSelect }} />;
}

// layout：useStatLayout 的回傳；available：這一頁可用的種類；large：佔兩格的種類（或 null）
// render(kind, wide)：Tile 內容；menu(kind, close)：自訂選單（回傳 null 就用只有「移除」的選單）
function TileRow({ layout, available, large = null, render, menu }) {
  const t = T[useLang()];
  const { slots, swap, add, remove } = layout;
  const [editing, setEditing] = useState(null); // { kind } 或 { col }（空位）

  const placed = slots
    .map((kind, col) => ({ id: kind, kind, row: 0, col, size: "small" }))
    .filter((x) => available.includes(x.kind));
  const big = placed.find((x) => x.kind === large);
  const tiles = big ? [{ ...big, col: 0, size: "large" }] : placed;
  const { gridRef, drag, bind } = useTileDrag({
    tiles,
    onMenu: (tile) => setEditing({ kind: tile.kind }),
    onMove: (id, row, col) => { const x = tiles.find((v) => v.id === id); if (x && !big && col !== x.col) swap(); },
  });

  const swapping = !!drag?.moved && !big && tiles.some((x) => x.id === drag.id && x.col !== drag.col);
  const colOf = (tile) => (swapping && tile.id !== drag.id ? 1 - tile.col : tile.col);
  const dragged = drag?.moved ? tiles.find((x) => x.id === drag.id) : null;
  const addable = available.filter((k) => !slots.includes(k));
  const blanks = big || addable.length === 0 ? [] : [0, 1].filter((col) => !tiles.some((x) => x.col === col));
  const close = () => setEditing(null);
  const removeAndClose = (kind) => { remove(kind); close(); };

  return (
    <div style={{ paddingTop: fluidSize(...S.paddingTop) }}>
      <TileGrid ref={gridRef}>
        {blanks.map((col) => <Blank key={`b${col}`} col={col} label={t.tileEmptyLabel} onLongPress={() => setEditing({ col })} />)}
        {dragged && (
          <div
            aria-hidden="true"
            style={{ ...cellStyle(big ? 0 : drag.col, !!big), border: S.dropOutline, borderRadius: TILE_RADIUS, pointerEvents: "none" }}
          />
        )}
        {[...tiles].sort((a, b) => a.id.localeCompare(b.id)).map((tile) => {
          const lifted = drag?.id === tile.id;
          const wide = tile.size === "large";
          return (
            <div
              key={tile.id} {...bind(tile)}
              style={{
                ...cellStyle(lifted ? tile.col : colOf(tile), wide), ...noSelect,
                position: "relative", borderRadius: TILE_RADIUS, zIndex: lifted ? 2 : 1,
                transform: lifted ? `translate(${drag.dx}px, ${drag.dy}px) scale(${S.liftScale})` : "none",
                filter: lifted ? S.liftShadow : "none",
              }}
            >
              {render(tile.kind, wide)}
            </div>
          );
        })}
      </TileGrid>
      {editing?.kind && (menu?.(editing.kind, close, () => removeAndClose(editing.kind)) || (
        <ShellSheet title={t[KIND_KEY[editing.kind][0]]} onClose={close} guard>
          <Row title={t.tileMenuRemove} danger onClick={() => removeAndClose(editing.kind)} />
        </ShellSheet>
      ))}
      {editing && !editing.kind && (
        <ShellSheet title={t.tilePickTitle} onClose={close} guard>
          {addable.map((k) => (
            <Row key={k} title={t[KIND_KEY[k][0]]} desc={t[KIND_KEY[k][1]]} onClick={() => { add(editing.col, k); close(); }} />
          ))}
        </ShellSheet>
      )}
    </div>
  );
}

// 運動頁：理想區間（只限負重／自重）、最近一次日期
function ExerciseRow({ libId, type, weights, lastDate, onEdit }) {
  const ideal = useIdeal(libId);
  const ok = supportsIdeal(type);
  // 沒存過版面時的預設；舊版移除過理想區間的運動維持移除
  const layout = useStatLayout(libId, ok ? [getIdeal(libId)?.hidden ? null : "ideal", "lastDate"] : ["lastDate", null]);
  const size = ideal?.size || "small";
  return (
    <TileRow
      layout={layout}
      available={ok ? ["ideal", "lastDate"] : ["lastDate"]}
      large={size === "large" ? "ideal" : null}
      render={(kind, wide) => (kind === "ideal"
        ? <IdealCard libId={libId} weights={weights} wide={wide} />
        : <LastDateTile date={lastDate} />)}
      menu={(kind, close, remove) => kind === "ideal" && (
        <IdealMenu
          size={size} hasRows={idealRows(ideal).length > 0}
          onSize={(s) => { setIdealSize(libId, s); close(); }}
          onEdit={() => { close(); onEdit(); }}
          onClear={() => { setIdealWeights(libId, {}); close(); }}
          onRemove={remove}
          onClose={close}
        />
      )}
    />
  );
}

export function ExerciseStatTiles(props) {
  const [editing, setEditing] = useState(false);
  const ideal = useIdeal(props.libId);
  return (
    <>
      <ExerciseRow {...props} onEdit={() => setEditing(true)} />
      {editing && <IdealEditor libId={props.libId} ideal={ideal} weights={props.weights} onDone={() => setEditing(false)} />}
    </>
  );
}

// 單日頁。records：只到這一天為止的紀錄；series：buildDaySeries 的結果
export function DayStatTiles({ records, series }) {
  const layout = useStatLayout(null, ["dayIdeal", "dayLine"]);
  // 當天第一個做的動作
  const today = new Set(listExercises(records).filter((e) => e.lastDate === series.date).map((e) => e.libId));
  const first = records.find((r) => r.date === series.date && today.has(r.libId))?.libId || null;
  return (
    <TileRow
      layout={layout}
      available={["dayIdeal", "dayLine"]}
      render={(kind) => (kind === "dayIdeal"
        ? <DayIdealTile series={series} />
        : <ExerciseTile libId={first} chart="line" records={records} />)}
    />
  );
}

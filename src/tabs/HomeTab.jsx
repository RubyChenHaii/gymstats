// HomeTab.jsx：首頁（M4c）
// 版面是 2 欄的自由格位（core/homeLayout.js，存在 gs_home_layout）：沒有 Tile 的位置只看得到底色。
// 手勢：長按 Tile → 浮起，移動＝拖曳排序、原地放開＝設定選單（useTileDrag）；長按空位＝新增 Tile。
// 預設：左上今日日期、右上運動統計（最近做過的運動）。
import { useState } from "react";
import TabPage from "./TabPage.jsx";
import { TileGrid, TILE_RADIUS } from "../components/tiles/Tile.jsx";
import DateTile from "../components/tiles/DateTile.jsx";
import ExerciseTile from "../components/tiles/ExerciseTile.jsx";
import LastDayTile from "../components/tiles/LastDayTile.jsx";
import TileMenu from "../components/tiles/TileMenu.jsx";
import useTileDrag from "../components/tiles/useTileDrag.js";
import useLongPress from "../components/tiles/useLongPress.js";
import { useHomeLayout, placeTile } from "../core/homeLayout.js";
import SentenceTile from "../sentences/SentenceTile.jsx";
import { T, useLang } from "../data/i18n.js";

const HOME_GRID = {
  minRows: 4,      // 版面至少幾列（空位也能長按）
  spareRows: 1,    // 最下面的 Tile 之後再留幾列空位
  liftScale: 1.05, // 浮起時的放大倍率
  liftShadow: "drop-shadow(0 8px 14px rgba(0,0,0,0.28))",
  dropOutline: "2px dashed var(--gs-fg-dim)", // 拖曳中的落點框
};

const cellStyle = (row, col, size) => ({
  gridRow: row + 1, gridColumn: size === "large" ? "1 / -1" : col + 1, minWidth: 0, minHeight: 0,
});

// 空位：看不見，只接受長按
function Blank({ row, col, label, onLongPress }) {
  const press = useLongPress(onLongPress);
  return (
    <div
      aria-label={label} {...press}
      style={{ ...cellStyle(row, col, "small"), userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
    />
  );
}

export default function HomeTab() {
  const t = T[useLang()];
  const { tiles, setTile, moveTile, removeTile } = useHomeLayout();
  // 正在設定的對象：{ id } ＝現有的 Tile；{ row, col, size } ＝空位；null＝沒有開選單
  const [editing, setEditing] = useState(null);
  const { gridRef, drag, bind } = useTileDrag({ tiles, onMenu: (tile) => setEditing({ id: tile.id }), onMove: moveTile });

  const dragged = drag ? tiles.find((x) => x.id === drag.id) : null;
  // 拖曳中即時預覽：其他 Tile 先讓位
  const preview = dragged && drag.moved ? placeTile(tiles, { ...dragged, row: drag.row, col: drag.col }) : tiles;
  const lastRow = Math.max(-1, ...tiles.map((x) => x.row), ...preview.map((x) => x.row));
  const rows = Math.max(HOME_GRID.minRows, lastRow + 1 + HOME_GRID.spareRows);

  const blanks = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < 2; col++) {
      if (!tiles.some((x) => x.row === row && (x.size === "large" || x.col === col))) blanks.push({ row, col });
    }
  }

  const renderContent = (tile) => {
    const wide = tile.size === "large";
    switch (tile.kind) {
      case "date":
        return <DateTile />;
      case "exercise":
        return <ExerciseTile libId={tile.libId} chart={tile.chart} wide={wide} />;
      case "sentence":
        return <SentenceTile wide={wide} />;
      default:
        return <LastDayTile wide={wide} />;
    }
  };

  const renderTile = (tile) => {
    const lifted = drag?.id === tile.id;
    // 被拖的 Tile 留在原格、用位移跟著手指；其他 Tile 用預覽位置
    const pos = lifted ? tile : preview.find((x) => x.id === tile.id) || tile;
    return (
      <div
        key={tile.id} {...bind(tile)}
        style={{
          ...cellStyle(pos.row, pos.col, tile.size),
          position: "relative", borderRadius: TILE_RADIUS,
          zIndex: lifted ? 2 : 1,
          transform: lifted ? `translate(${drag.dx}px, ${drag.dy}px) scale(${HOME_GRID.liftScale})` : "none",
          filter: lifted ? HOME_GRID.liftShadow : "none",
          userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none",
        }}
      >
        {renderContent(tile)}
      </div>
    );
  };

  const target = editing?.id ? tiles.find((x) => x.id === editing.id) : editing;
  const slot = editing?.id ? target : editing && { kind: "empty", size: editing.size };
  const dropAt = dragged && drag.moved ? preview.find((x) => x.id === dragged.id) : null;
  const close = () => setEditing(null);

  return (
    <TabPage tab="home" title="GymStats">
      <TileGrid ref={gridRef}>
        {blanks.map((b) => (
          <Blank key={`b${b.row}-${b.col}`} {...b} label={t.tileEmptyLabel} onLongPress={() => setEditing({ ...b, size: "small" })} />
        ))}
        {dropAt && (
          <div
            aria-hidden="true"
            style={{ ...cellStyle(dropAt.row, dropAt.col, dropAt.size), border: HOME_GRID.dropOutline, borderRadius: TILE_RADIUS, pointerEvents: "none" }}
          />
        )}
        {/* 依 id 排序：DOM 順序固定，移動位置時不會重新掛載 */}
        {[...tiles].sort((a, b) => a.id.localeCompare(b.id)).map(renderTile)}
      </TileGrid>
      {slot && (
        <TileMenu
          slot={slot}
          onClose={close}
          onPick={(content) => { setTile(target, { ...content, size: slot.size }); close(); }}
          onSize={(size) => {
            if (editing.id) { setTile(target, { ...target, size }); close(); }
            else setEditing({ ...editing, size }); // 空位：先選大小，再選內容
          }}
          onRemove={() => { removeTile(editing.id); close(); }}
        />
      )}
    </TabPage>
  );
}

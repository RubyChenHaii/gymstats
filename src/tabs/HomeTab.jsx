// HomeTab.jsx：首頁（M4c）
// 版面照 UI_draft_1：2-2-2-1。目前只有日期格（c1），其餘是之後替換的空白灰格。
import TabPage from "./TabPage.jsx";
import Tile, { TileGrid } from "../components/tiles/Tile.jsx";
import DateTile from "../components/tiles/DateTile.jsx";

export default function HomeTab() {
  return (
    <TabPage title="GymStats">
      <TileGrid>
        <DateTile />
        {Array.from({ length: 5 }, (_, i) => <Tile key={i} />)}
        <Tile wide />
      </TileGrid>
    </TabPage>
  );
}

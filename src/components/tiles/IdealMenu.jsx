// IdealMenu.jsx：理想區間 Tile 長按後跳出的選單（底部彈窗）
// 內容：小／大樣式（圖像化，和首頁 Tile 選單同一組元件）、編輯理想區間、清除全部、取消。
// 彈窗做法和 TileMenu 相同：portal 放進外殼根節點、開啟後 guardMs 內不接受點擊（避免長按放開的 click 落在彈窗上）。
import { T, useLang } from "../../data/i18n.js";
import ShellSheet from "../ShellSheet.jsx";
import { Row, SizePicker } from "./TileMenu.jsx";

// size：目前樣式；hasRows：有沒有設定（沒有就不顯示「清除全部」）
export default function IdealMenu({ size, hasRows, onSize, onEdit, onClear, onRemove, onClose }) {
  const t = T[useLang()];
  return (
    <ShellSheet title={t.idealTitle} onClose={onClose} guard>
      <SizePicker value={size} onChange={onSize} t={t} />
      <Row title={`${t.idealMenuEdit} ›`} onClick={onEdit} />
      {hasRows && <Row title={t.idealMenuClear} danger onClick={onClear} />}
      <Row title={t.tileMenuRemove} danger onClick={onRemove} />
    </ShellSheet>
  );
}
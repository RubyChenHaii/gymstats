// SentenceLine.jsx：Stats 詳細頁圖表和 Tiles 之間的簡述短句（最多 2 行）
// 只講 libIds 這些運動；多句符合時每天輪換一句；沒有符合的句子就整塊不顯示。
import { useMemo } from "react";
import { SENTENCES } from "../../data/sentencePresets.js";
import { buildSentences, pickOfDay } from "../../core/sentences.js";
import { useIdealMap } from "../../core/idealRange.js";
import { T, useLang } from "../../data/i18n.js";
import { todayStr } from "../../utils/date.js";
import { PAD_X } from "../../tabs/TabPage.jsx";
import { fluidSize, fs } from "../shell/scale.js";

const SENTENCE_LINE_STYLE = {
  marginTop: [14, 18],     // 圖表與短句的間距（fluidSize）
  marginBottom: [4, 6],    // 短句與 Tiles 的間距（fluidSize）
  size: 17, weight: 700, lineHeight: 1.5, lines: 2,
};
const S = SENTENCE_LINE_STYLE;

// records：要拿來判斷的紀錄（單日頁傳到那天為止的）；libIds：要講哪些運動
export default function SentenceLine({ records, libIds }) {
  const lang = useLang();
  const t = T[lang];
  const idealMap = useIdealMap();
  const today = todayStr();
  const key = libIds.join("|");
  const item = useMemo(
    () => pickOfDay(buildSentences(records, idealMap, today, key.split("|")), today),
    [records, idealMap, today, key]
  );
  if (!item) return null;
  return (
    <p
      style={{
        margin: `${fluidSize(...S.marginTop)} ${PAD_X} ${fluidSize(...S.marginBottom)}`,
        display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: S.lines, overflow: "hidden",
        fontSize: fs(S.size), fontWeight: S.weight, lineHeight: S.lineHeight,
      }}
    >
      {SENTENCES[item.id][lang]({ name: item.name || t.graphDeleted, weight: item.weight })}
    </p>
  );
}

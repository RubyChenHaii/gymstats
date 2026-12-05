// SentenceCatalog.jsx：簡述短句總覽（開發模式 http://localhost:3000/gymstats#/sentences，唯讀）
// 列出全部短句的判斷積木、樣式與各時間情境的文字，以及目前資料實際符合的句子。只有中文介面。
import { useMemo } from "react";
import { SENTENCE_SETTINGS, SENTENCE_LIST, TIME_WORDS, GREETINGS, PAGE_FALLBACK } from "./sentenceRules.js";
import { BLOCKS, buildSentences, sentenceText } from "./sentenceEngine.js";
import { useData } from "../data/dataContext.js";
import { useIdealMap } from "../core/idealRange.js";
import { todayStr } from "../utils/date.js";

const SAMPLE_DATE = "2026-01-15";
const LOOK_NAME = { quote: "A 底色引言", number: "B 重點數字", icon: "C 狀態圖示", chart: "D 迷你圖" };
const box = { border: "1px solid #8886", borderRadius: 10, padding: 12, marginBottom: 10 };
const dim = { opacity: 0.65, fontSize: 13 };

const sample = (rule) => ({ rule, name: "臥推", weight: "60kg", date: SAMPLE_DATE });

export default function SentenceCatalog() {
  const { data } = useData();
  const idealMap = useIdealMap();
  const today = todayStr();
  const records = data.status === "ready" ? data.records : null;
  const matched = useMemo(() => (records ? buildSentences(records, idealMap, today) : []), [records, idealMap, today]);
  const cases = [
    ["近期", { today: SAMPLE_DATE }],
    ["較久以前", { today: "2026-06-01" }],
    ["單日頁", { today: "2026-06-01", viewDate: SAMPLE_DATE }],
  ];
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 16, fontFamily: "system-ui, sans-serif", lineHeight: 1.6 }}>
      <p><a href="#/about">‹ 返回</a></p>
      <h1 style={{ fontSize: 20 }}>簡述短句總覽（{SENTENCE_LIST.length} 條）</h1>
      <p style={dim}>唯讀。要修改請編輯 src/sentences/sentenceRules.js。</p>

      <h2 style={{ fontSize: 16 }}>目前首頁候選（{matched.length}）</h2>
      {matched.length === 0 && <p style={dim}>沒有符合的分析短句，首頁會顯示問候。</p>}
      <ol>{matched.map((x, i) => <li key={i}>{sentenceText(x, "zh", { today })} <span style={dim}>[{x.id}]</span></li>)}</ol>

      <h2 style={{ fontSize: 16 }}>規則</h2>
      {SENTENCE_LIST.map((r) => (
        <div key={r.id} style={box}>
          <strong>{r.id}</strong> <span style={dim}>{r.data}｜積木 {r.block}{r.params ? ` ${JSON.stringify(r.params)}` : ""}｜時間 {r.time}｜{LOOK_NAME[r.look]}｜<span style={{ color: r.icon[1] }}>●</span> {r.icon[0]}</span>
          <div>條件：{BLOCKS[r.block].describe(r.params || {})}</div>
          {cases.map(([title, opt]) => <div key={title}><span style={dim}>{title}：</span>{sentenceText(sample(r), "zh", opt)}</div>)}
          <div style={dim}>EN：{sentenceText(sample(r), "en", cases[0][1])}</div>
        </div>
      ))}

      <h2 style={{ fontSize: 16 }}>預設句</h2>
      {GREETINGS.map((g) => <div key={g.from} style={box}>{g.from}–{g.to} 時：{g.lines.map((l) => l.zh).join("／")}</div>)}
      <div style={box}>運動頁：{PAGE_FALLBACK.exercise.zh}<br />單日頁：{PAGE_FALLBACK.day.zh}</div>

      <h2 style={{ fontSize: 16 }}>門檻與時間用語</h2>
      <pre style={{ ...box, whiteSpace: "pre-wrap", fontSize: 12 }}>{JSON.stringify({ SENTENCE_SETTINGS, TIME_WORDS }, null, 2)}</pre>
    </div>
  );
}

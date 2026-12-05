// HistoryTab.jsx：訓練歷史（UI_draft_2）
// 先依年份、再依月份收合，列出所有有運動紀錄的日期（新→舊）；每一列右邊是當天運動的顏色點，點下去打開那一天的 Stat。
// 展開／收合的狀態存在 gs_history_open：沒動過的項目，最新的年份與其中最新的月份展開，其他收合。
import { useMemo } from "react";
import TabPage, { Card, Divider, PAD_X } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";
import { useData } from "../data/dataContext.js";
import { variantsOf } from "../data/palette.js";
import { MONTHS_EN } from "../data/constants.js";
import useOpenState from "../core/useOpenState.js";
import usePrefersDark from "../core/usePrefersDark.js";
import { pushRoute, dayPath } from "../components/shell/router.js";
import { fluidSize, fs } from "../components/shell/scale.js";

// 視覺參數（自行調整）；[最小, 最大] 會經過 fluidSize
const HISTORY_STYLE = {
  textExtra: 5,              // 年份直條、月份文字比日期格多內縮（px）
  chevronExtra: 10,          // 箭頭比日期格多內縮（px）
  yearLineExtra: 8,          // 年份分隔線比日期格多內縮（px）
  yearSize: 22,              // 年份字級
  yearWeight: 700,
  yearBar: "#F7931E",        // 年份左邊的橘色直條
  yearBarWidth: 4,           // 直條寬度（px）
  yearBarHeight: 1.1,        // 直條高度（相對年份字高）
  monthSize: 15,             // 月份字級
  rowSize: 15,               // 日期字級
  rowHeight: [33, 36],       // 日期格最小高度
  rowPadLeft: [10, 12],      // 日期格內左距
  rowPadRight: [16, 18],     // 日期格內右距
  rowRadius: [10, 12],        // 日期格圓角
  rowGap: [9, 11],           // 日期格間距
  rowBg: "#D1DBE5",          // 日期格底色（淺色模式）
  rowBgDark: "#243447",      // 日期格底色（深色模式）
  dotSize: 12,               // 顏色點直徑（px）
  dotGap: 11,                // 顏色點間距（px）
  maxDots: 6,                // 每一列最多顯示幾個顏色點
  chevronSize: 20,           // 展開／收合箭頭大小
};
const S = HISTORY_STYLE;

// 正規化紀錄 → 年 → 月 → 日（全部新→舊）；每天的顏色依紀錄順序、同色只留一個
const buildYears = (records) => {
  const colorsByDate = new Map();
  for (const r of records) {
    const list = colorsByDate.get(r.date) || [];
    const color = variantsOf(r.color).main;
    if (!list.includes(color)) list.push(color);
    colorsByDate.set(r.date, list);
  }
  const years = [];
  for (const date of [...colorsByDate.keys()].sort().reverse()) {
    const y = date.slice(0, 4);
    const ym = date.slice(0, 7);
    let year = years[years.length - 1];
    if (!year || year.id !== y) { year = { id: y, months: [] }; years.push(year); }
    let month = year.months[year.months.length - 1];
    if (!month || month.id !== ym) { month = { id: ym, month: Number(date.slice(5, 7)), days: [] }; year.months.push(month); }
    month.days.push({ date, colors: colorsByDate.get(date) });
  }
  return years;
};

const shortDate = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

const Chevron = ({ open }) => (
  <svg viewBox="0 0 24 24" aria-hidden style={{ flex: "none", width: fs(S.chevronSize), height: fs(S.chevronSize) }}>
    <path
      d={open ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"}
      fill="none" stroke="var(--gs-fg-dim)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"
    />
  </svg>
);

const headerStyle = {
  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
  width: "100%", background: "none", border: 0, cursor: "pointer",
  font: "inherit", color: "var(--gs-fg)", textAlign: "left",
};
const headerPad = (v) => `${v} calc(${PAD_X} + ${S.chevronExtra}px) ${v} calc(${PAD_X} + ${S.textExtra}px)`;

export default function HistoryTab() {
  const lang = useLang();
  const t = T[lang];
  const dark = usePrefersDark();
  const { data } = useData();
  const { isOpen, toggle } = useOpenState("gs_history_open");

  const records = data.status === "ready" ? data.records : null;
  const years = useMemo(() => (records ? buildYears(records) : []), [records]);

  if (years.length === 0) {
    return (
      <TabPage tab="history" header={t.historyAllDays}>
        <Card>{data.status === "invalid" ? t.dataInvalid : t.dataEmpty}</Card>
      </TabPage>
    );
  }

  const inset = PAD_X;
  const rowStyle = {
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
    width: `calc(100% - 2 * ${inset})`, margin: `0 ${inset} ${fluidSize(...S.rowGap)}`,
    minHeight: fluidSize(...S.rowHeight),
    padding: `2px ${fluidSize(...S.rowPadRight)} 2px ${fluidSize(...S.rowPadLeft)}`,
    border: 0, borderRadius: fluidSize(...S.rowRadius), cursor: "pointer",
    background: dark ? S.rowBgDark : S.rowBg, color: "var(--gs-fg)",
    font: "inherit", fontSize: fs(S.rowSize), textAlign: "left",
  };

  return (
      <TabPage tab="history" header={t.historyAllDays}>
      {years.map((year, yi) => {
        const yearDefault = yi === 0;
        const yearOpen = isOpen(year.id, yearDefault);
        return (
          <section key={year.id} style={{ marginBottom: fluidSize(8, 12) }}>
            <button
              type="button" aria-expanded={yearOpen} onClick={() => toggle(year.id, yearDefault)}
              style={{ ...headerStyle, padding: headerPad(fluidSize(6, 8)) }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "0.7em", fontSize: fs(S.yearSize), fontWeight: S.yearWeight }}>
                <span
                  aria-hidden
                  style={{ flex: "none", width: S.yearBarWidth, height: `${S.yearBarHeight}em`, borderRadius: 3, background: S.yearBar }}
                />
                {year.id}
              </span>
              <Chevron open={yearOpen} />
            </button>
            <Divider inset={`calc(${PAD_X} + ${S.yearLineExtra}px)`} bottom={fluidSize(2, 4)} />

            {yearOpen && year.months.map((month, mi) => {
              const monthDefault = yi === 0 && mi === 0;
              const monthOpen = isOpen(month.id, monthDefault);
              return (
                <div key={month.id}>
                  <button
                    type="button" aria-expanded={monthOpen} onClick={() => toggle(month.id, monthDefault)}
                    style={{ ...headerStyle, padding: headerPad(fluidSize(7, 9)), fontSize: fs(S.monthSize) }}
                  >
                    <span>{lang === "zh" ? `${month.month} 月` : MONTHS_EN[month.month - 1]}</span>
                    <Chevron open={monthOpen} />
                  </button>
                  {monthOpen && month.days.map((day) => (
                    <button key={day.date} type="button" onClick={() => pushRoute(dayPath(day.date))} style={rowStyle}>
                      <span>{shortDate(day.date)}</span>
                      <span style={{ display: "flex", alignItems: "center", gap: S.dotGap }}>
                        {day.colors.slice(0, S.maxDots).map((color) => (
                          <span key={color} style={{ width: S.dotSize, height: S.dotSize, borderRadius: "50%", background: color }} />
                        ))}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })}
          </section>
        );
      })}
    </TabPage>
  );
}

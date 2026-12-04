// HistoryTab.jsx：訓練歷史（UI_draft_2）
// 先依年份、再依月份收合，列出所有有運動紀錄的日期（新→舊）；每一列右邊是當天運動的顏色點，點下去打開那一天的 Stat。
// 展開／收合的狀態存在 gs_history_open：沒動過的項目，最新的年份與其中最新的月份展開，其他收合。
import { useMemo } from "react";
import TabPage, { Card, PAD_X } from "./TabPage.jsx";
import { T, useLang } from "../data/i18n.js";
import { useData } from "../data/dataContext.js";
import { variantsOf } from "../data/palette.js";
import { MONTHS_EN } from "../data/constants.js";
import useOpenState from "../core/useOpenState.js";
import { pushRoute, dayPath } from "../components/shell/router.js";
import { fluidSize, fs } from "../components/shell/scale.js";

// 視覺參數（自行調整）
const HISTORY_STYLE = {
  yearSize: 30,          // 年份字級
  yearWeight: 700,
  yearBar: "#F28C28",    // 年份左邊的橘色直條
  yearBarWidth: 5,       // 直條寬度（px）
  yearBarHeight: 1.1,    // 直條高度（相對年份字高）
  monthSize: 18,         // 月份字級
  rowSize: 18,           // 日期列字級
  dotSize: 14,           // 顏色點直徑（px）
  dotGap: 10,            // 顏色點間距（px）
  maxDots: 6,            // 每一列最多顯示幾個顏色點
  chevronSize: 22,       // 展開／收合箭頭大小
  dividerOpacity: 0.6,   // 年份下方分隔線濃度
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
      fill="none" stroke="var(--gs-fg-dim)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
    />
  </svg>
);

const headerStyle = {
  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
  width: "100%", padding: `0 ${PAD_X}`, background: "none", border: 0, cursor: "pointer",
  font: "inherit", color: "var(--gs-fg)", textAlign: "left",
};

export default function HistoryTab() {
  const lang = useLang();
  const t = T[lang];
  const { data } = useData();
  const { isOpen, toggle } = useOpenState("gs_history_open");

  const records = data.status === "ready" ? data.records : null;
  const years = useMemo(() => (records ? buildYears(records) : []), [records]);

  if (years.length === 0) {
    return (
      <TabPage>
        <Card>{data.status === "invalid" ? t.dataInvalid : t.dataEmpty}</Card>
      </TabPage>
    );
  }

  return (
    <TabPage>
      {years.map((year, yi) => {
        const yearDefault = yi === 0;
        const yearOpen = isOpen(year.id, yearDefault);
        return (
          <section key={year.id} style={{ marginBottom: fluidSize(8, 12) }}>
            <button
              type="button" aria-expanded={yearOpen} onClick={() => toggle(year.id, yearDefault)}
              style={{ ...headerStyle, padding: `${fluidSize(8, 10)} ${PAD_X}` }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "0.45em", fontSize: fs(S.yearSize), fontWeight: S.yearWeight }}>
                <span
                  aria-hidden
                  style={{ flex: "none", width: S.yearBarWidth, height: `${S.yearBarHeight}em`, borderRadius: 3, background: S.yearBar }}
                />
                {year.id}
              </span>
              <Chevron open={yearOpen} />
            </button>
            <div style={{ height: 1, margin: `0 ${PAD_X} ${fluidSize(4, 6)}`, background: "var(--gs-line)", opacity: S.dividerOpacity }} />

            {yearOpen && year.months.map((month, mi) => {
              const monthDefault = yi === 0 && mi === 0;
              const monthOpen = isOpen(month.id, monthDefault);
              return (
                <div key={month.id}>
                  <button
                    type="button" aria-expanded={monthOpen} onClick={() => toggle(month.id, monthDefault)}
                    style={{ ...headerStyle, padding: `${fluidSize(8, 10)} ${PAD_X}`, fontSize: fs(S.monthSize) }}
                  >
                    <span>{lang === "zh" ? `${month.month} 月` : MONTHS_EN[month.month - 1]}</span>
                    <Chevron open={monthOpen} />
                  </button>
                  {monthOpen && month.days.map((day) => (
                    <Card key={day.date} onClick={() => pushRoute(dayPath(day.date))}>
                      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: fs(S.rowSize) }}>
                        <span>{shortDate(day.date)}</span>
                        <span style={{ display: "flex", alignItems: "center", gap: S.dotGap }}>
                          {day.colors.slice(0, S.maxDots).map((color) => (
                            <span key={color} style={{ width: S.dotSize, height: S.dotSize, borderRadius: "50%", background: color }} />
                          ))}
                        </span>
                      </span>
                    </Card>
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

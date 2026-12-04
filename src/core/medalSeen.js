// medalSeen.js：記住哪些成就取得已經慶祝過（gs_medal_seen）
// - 以取得的 key（日期／週／月／x1…／once）比對，不用次數：重新匯入較舊的備份再匯回新的，不會重複跳出。
// - 只增不減；清除匯入資料（clearBackup）與重設 GymStats 時才清掉。
// - 沒有紀錄時（功能第一次上線、清除或重設之後），過去的取得全部算新的。
import { readJSON, writeJSONSync, remove } from "./storage.js";
import { RARITY_ORDER } from "./medalList.js";

const KEY = "gs_medal_seen"; // { v:1, seen:{ [medalId]: [acqKey] } }
let memory = null; // 寫入失敗（空間不足）時，至少這次開啟期間不重複跳出

const readSeen = () => {
  if (memory) return memory;
  const raw = readJSON(KEY, null);
  return raw && typeof raw.seen === "object" && raw.seen ? raw.seen : {};
};

// 回傳這次要慶祝的清單：[{ medal, keys, times, total, date }]
// 一個成就一項；稀有度低到高，同稀有度依取得日期舊到新。
export const findNewMedals = (medals, results) => {
  const seen = readSeen();
  const out = [];
  medals.forEach((medal, index) => {
    const result = results[medal.id];
    if (!result || !result.count) return;
    const known = new Set(seen[medal.id] || []);
    const fresh = result.acquisitions.filter((a) => !known.has(a.key));
    if (!fresh.length) return;
    const date = fresh.reduce((d, a) => (a.date > d ? a.date : d), "");
    out.push({ medal, index, keys: fresh.map((a) => a.key), times: fresh.length, total: result.count, date });
  });
  const rank = (x) => RARITY_ORDER.indexOf(x.medal.rarity);
  return out.sort((a, b) => rank(a) - rank(b) || a.date.localeCompare(b.date) || a.index - b.index);
};

export const markSeen = (items) => {
  const seen = { ...readSeen() };
  for (const { medal, keys } of items) seen[medal.id] = [...new Set([...(seen[medal.id] || []), ...keys])];
  memory = writeJSONSync(KEY, { v: 1, seen }) ? null : seen;
};

export const clearSeen = () => { memory = null; remove(KEY); };

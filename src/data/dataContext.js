// dataContext.js：匯入資料的 Context（M4b）
// App 持有 loadData() 的結果，各分頁用 useData() 取得 { data, reload }。
// data.status："empty"｜"invalid"｜"ready"；data.source："live"（GymReco 即時資料）｜"import"（匯入的備份）。欄位見 core/dataStore.js 的 loadData
// 匯入或清除後呼叫 reload()，App 會重新讀取並正規化。
import { createContext, useContext } from "react";

export const DataCtx = createContext({ data: { status: "empty" }, reload: () => {} });
export const useData = () => useContext(DataCtx);

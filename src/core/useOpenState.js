// useOpenState.js：一組「展開／收合」狀態，存在 localStorage（History 的年月、Stat 清單的肌群分組共用）
// 用法：
//   const { isOpen, toggle } = useOpenState("gs_history_open");
//   isOpen("2026-11", 預設值)    // 使用者沒動過這一項時，用預設值
//   toggle("2026-11", 預設值)    // 翻轉；之後就記住使用者的選擇
// 儲存格式：{ [id]: true | false }，只存使用者動過的項目；讀到不合法的值就略過。
import { useState } from "react";
import { readJSON, writeJSON } from "./storage.js";

const clean = (raw) => {
  const out = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [id, v] of Object.entries(raw)) if (typeof v === "boolean") out[id] = v;
  }
  return out;
};

export default function useOpenState(storageKey) {
  const [saved, setSaved] = useState(() => clean(readJSON(storageKey, {})));
  const isOpen = (id, fallback) => (id in saved ? saved[id] : fallback);
  const toggle = (id, fallback) => {
    const next = { ...saved, [id]: !isOpen(id, fallback) };
    setSaved(next);
    writeJSON(storageKey, next);
  };
  return { isOpen, toggle };
}

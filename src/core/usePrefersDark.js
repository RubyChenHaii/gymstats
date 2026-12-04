// usePrefersDark.js：系統目前是不是深色模式（會跟著系統切換即時更新）
// 給「必須在 JS 裡決定顏色」的地方用（例如淺色用 accent2、深色用主色混底色）；純 CSS 能解決的仍然用 CSS 變數。
import { useEffect, useState } from "react";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export default function usePrefersDark() {
  const [dark, setDark] = useState(() => typeof matchMedia === "function" && matchMedia(DARK_QUERY).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return undefined;
    const mq = matchMedia(DARK_QUERY);
    const on = (e) => setDark(e.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return dark;
}

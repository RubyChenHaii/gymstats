import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);

// Service Worker：只在正式版註冊（npm start 的開發模式不註冊，免得快取干擾開發）
if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${process.env.PUBLIC_URL}/service-worker.js`, { updateViaCache: "none" })
      .catch((err) => console.warn("[gs] Service Worker 註冊失敗：", err));
  });
}
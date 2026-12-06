<p align="center">
  <img src="public/icons/icon-192.png" width="100">
</p>

<h1 align="center"> GymStats </h1>

<h5 align="center">
  你的訓練、你的隱私、你的進度。
</h5>

<p align="center">
  <a href="./README.md">English</a> /
  <a href="./README.zh-TW.md">繁體中文</a>
</p>

---

## 在健身路上陪伴你

GymStats 是一款以 GymReco 訓練紀錄為基礎的數據分析工具。將每一次訓練轉化為直觀的統計圖表、進度摘要，以及個人化儀表板。

你可以回顧訓練歷史、追蹤各項動作的表現變化，並透過獎章系統記錄每一次達成的里程碑。

你的訓練成果從此不只是記錄 —— 讓 GymStats 把它們轉換成你的專屬歷程。

## 線上體驗

使用 iPhone Safari 或 Android Chrome 開啟：

👉  https://rubychenhaii.github.io/gymstats

接著選擇：**分享 → 加入主畫面**，即可享有全螢幕使用體驗。

## 特色

### 讀得懂你訓練的短句

GymStats 會對你說話。

從最近的訓練中挑出某個動作或總 reps 的趨勢，用一句話告訴你，並且每天輪換。

用語會隨事情發生的時間遠近調整，部分短句還會搭配重點數字、狀態圖示或迷你圖。

### 貼合動作的圖表

- **負重與自重：** 每組 reps 以堆疊長條呈現，總 reps 以折線呈現並依重量分線。
- **跑步與距離：** 每日距離，或配速（越快越上面）。
- 所有日期都能左右滑動，長按任一點即可預覽數值，縱軸會依畫面上的內容自動縮放。

### 理想區間

替你實際做過的運動設定目標。每根達標的長條都會戴上皇冠，哪一天達成目標一眼就能看出。

### 成就（Medals）

成就由規則驅動，從每週的規律訓練到累計跑完一個馬拉松的距離都有。

每個成就分為 Bronze、Silver、Gold、Platinum，各有像素風 icon，每次取得都會依稀有度噴出彩花慶祝。第一次匯入時，整份歷史成就會一次重播。

| Bronze                                                        | Silver                                                        | Gold                                                        | Platinum                                                        |
|:-------------------------------------------------------------:|:-------------------------------------------------------------:|:-----------------------------------------------------------:|:---------------------------------------------------------------:|
| <img src="public/medal-icons/_default-bronze.png" width="64"> | <img src="public/medal-icons/_default-silver.png" width="64"> | <img src="public/medal-icons/_default-gold.png" width="64"> | <img src="public/medal-icons/_default-platinum.png" width="64"> |

### 專屬於你的首頁

首頁是自由排列的 Tile 格位。長按即可拖曳、切換大小、移除，或在空位新增。日期格會用本月運動的顏色畫出漸層。

### 一眼看完歷史

有運動日的日曆、年 → 月的歷史清單，以及每一天各自的單日頁。

### 隱私優先

不用註冊帳號，也沒有後端。

資料只存在你瀏覽器的本機儲存空間。純 React 打造，不使用第三方 UI 函式庫。

可安裝成 PWA、支援離線、深淺色跟隨系統，並提供繁體中文與 English。

## 截圖

| 首頁                                              | 統計                                               | 成就                                                | 單日                                             |
|:-------------------------------------------------:|:--------------------------------------------------:|:---------------------------------------------------:|:------------------------------------------------:|
| <img src="public/screenshots/home.png" width="200"> | <img src="public/screenshots/stats.png" width="200"> | <img src="public/screenshots/medals.png" width="200"> | <img src="public/screenshots/day.png" width="200"> |

## 匯入你的資料

1. 在 GymReco 把資料匯出成 JSON 檔。
2. 在 GymStats 開啟「**關於**」分頁，匯入該檔案。

每次匯入都會取代上一次的資料，檔案不會離開你的裝置。目前只支援 GymReco 資料 schema 版本 1。

## GymSuite 的一員

[GymSuite](https://github.com/RubyChenHaii/gymsuite) 把 GymReco 與 GymStats 整合成一個主畫面 App。在 GymSuite 裡，GymStats 會即時、唯讀地讀取 GymReco 的資料，不需要匯出匯入。GymReco 與 GymStats 也都能各自獨立使用。

## 自己跑起來

```bash
npm install
npm start
```

以 Create React App 與 React 19 打造。

## 授權 / License

本專案有兩份授權，依檔案類型區分：

| 內容                                                     | 授權                              |
| -------------------------------------------------------- | --------------------------------- |
| 程式碼（`src/`、設定檔等）                               | [GPL-3.0-or-later](LICENSE)       |
| 圖片與美術素材（`public/icons/`、`public/medal-icons/`） | [CC BY-NC 4.0](LICENSE-ASSETS.md) |

部分程式碼源自作者的另一個專案 GymReco（MIT），在本專案中一併以 GPL-3.0-or-later 授權。

Copyright (C) 2026 RubyChenHaii

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

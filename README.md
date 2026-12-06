<p align="center">
  <img src="public/icons/icon-192.png" width="100">
</p>

<h1 align="center"> GymStats </h1>

<h5 align="center">
  Your training. Your data. Your progress.
</h5>

<p align="center">
  <a href="./README.md">English</a> /
  <a href="./README.zh-TW.md">繁體中文</a>
</p>

---

## Stat your Gym Journey

GymStats is a workout analytics app built around training records from GymReco. It turns every workout into visual statistics and progress insights, while offering a customizable dashboard.

Review your training history, track changes in exercise performance, and celebrate milestones through Medals. 

Your progress becomes more than just a record — GymStats turns them into a clear picture of your progress.

## Live Demo

Open with iPhone Safari or Android Chrome:

👉  https://rubychenhaii.github.io/gymstats

Then: **Share → Add to Home Screen** for full-screen experience.

## Highlights

### Short lines that read your training

GymStats talks to you.

A daily insight highlights recent trends in your exercises, based on your latest workouts. 

The wording follows how long ago things happened, and some lines come with a highlighted figure, a status icon, or a tiny chart.

### Charts that fit the exercise

- **Weights and bodyweight:** reps per set as stacked bars, total reps as lines split by weight.
- **Runs and distance:** distance per day, or pace, where faster sits higher.
- Swipe through every date, long-press any point to peek at its numbers, and the Y axis rescales itself to what is on screen.

### Ideal ranges

Set a target for the weights you actually lift. 

Every bar that reaches it earns a crown, so you can see at a glance which days hit the goal.

### Medals

Achievements are driven by rules, from weekly consistency streaks to running a cumulative marathon distance. 

Each Medal comes in Bronze, Silver, Gold or Platinum with its own pixel-art icon, and every new one is celebrated with confetti that matches its rarity. The first time you import, your whole history is replayed.

| Bronze                                                        | Silver                                                        | Gold                                                        | Platinum                                                        |
|:-------------------------------------------------------------:|:-------------------------------------------------------------:|:-----------------------------------------------------------:|:---------------------------------------------------------------:|
| <img src="public/medal-icons/_default-bronze.png" width="64"> | <img src="public/medal-icons/_default-silver.png" width="64"> | <img src="public/medal-icons/_default-gold.png" width="64"> | <img src="public/medal-icons/_default-platinum.png" width="64"> |

### A dashboard that is yours

The home screen is a free-form grid of tiles. Long-press to drag, resize or remove them, or to add new ones. The date tile paints a gradient from the colors of this month's workouts.

### History at a glance

A calendar of workout days, a year → month history, and a page for every single day.

### Private by design

No account and no backend. 

Your data stays in your browser's local storage. Pure React, with no third-party UI libraries. 

It installs as a PWA, works offline, follows your system's light or dark mode, and speaks English and 繁體中文.

## Screenshots

| Home                                              | Stats                                              | Medals                                              | Day                                              |
|:-------------------------------------------------:|:--------------------------------------------------:|:---------------------------------------------------:|:------------------------------------------------:|
| <img src="public/screenshots/home.png" width="200"> | <img src="public/screenshots/stats.png" width="200"> | <img src="public/screenshots/medals.png" width="200"> | <img src="public/screenshots/day.png" width="200"> |

## Getting your data in

1. In GymReco, export your data as a JSON file.
2. In GymStats, open **About** and import that file.

Each import replaces the previous one, and the file never leaves your device. Only GymReco data schema version 1 is supported.

## Part of GymSuite

[GymSuite](https://github.com/RubyChenHaii/gymsuite) bundles GymReco and GymStats into a single home-screen app. Inside GymSuite, GymStats reads your GymReco data live and read-only, so there is nothing to export or import. GymReco and GymStats also keep working on their own.

## Run it yourself

```bash
npm install
npm start
```

Built with Create React App and React 19.

## License

This project has two licenses, depending on the kind of file:

| Content                                                      | License                           |
| ------------------------------------------------------------ | --------------------------------- |
| Source code (`src/`)                                         | [GPL-3.0-or-later](LICENSE)       |
| Images and artwork (`public/icons/` , `public/medal-icons/`) | [CC BY-NC 4.0](LICENSE-ASSETS.md) |

Some code originates from the author's other project GymReco (MIT) and is included here under GPL-3.0-or-later.

Copyright (C) 2026 RubyChenHaii

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

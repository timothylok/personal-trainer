# 每日訓練 (Daily workout)

Mobile-first PWA that coaches a 17-move kettlebell and resistance-band circuit, in Traditional Chinese.
React, TypeScript and Vite. No backend: progress stays in the browser's `localStorage`.

## What it does

- **今天**: the day's plan. Circuit on Mon/Wed/Fri, cardio Tue, mobility Thu, outdoor activity Sat, rest Sun.
- **Guided session**: warm-up, moves one at a time with photos and cues, 2-minute rest between rounds, cool-down, effort rating.
- **Three levels**: 入門 (9 moves, 1 round, fewer reps), 標準 (17 moves, 1 round), 完整 (17 moves, 2 rounds).
- **Coaching**: one hard session suggests a step down; two easy ones in a row suggest a step up.
- **本週 / 動作**: week view with history, and a library of all 17 moves.
- Works offline after the first visit and can be added to the home screen.

## Commands

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Development server |
| `npm test` | Unit tests |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the build at http://localhost:4173 |
| `npm run e2e` | Phone-sized browser tests on the current build (needs Google Chrome) |
| `npm run images` | Download any missing exercise photos (runs before dev, build and test) |

To try it on a phone on the same Wi-Fi: `npm run preview -- --host`, then open the network address shown.
Offline mode and keeping the screen awake need HTTPS, so they do not work over that address.

## Photos

Photos come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db). Its data is public domain (Unlicense),
but its README warns that the images may not be. Check the rights, or replace the photos, before sharing the app publicly.
They are not stored in this repository and the MIT `LICENSE` does not cover them.
Where a photo differs from the move, `photoNote` in `src/data/exercises.ts` says how.
Moves 10, 12 and 16 have no suitable photo and use animations drawn for this app (`src/Figure.tsx`).

## Not medical advice

The cues were written for this app and have not been reviewed by a certified trainer.

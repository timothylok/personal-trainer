# 每日訓練 (Daily workout)

Mobile-first PWA that coaches a 17-move kettlebell and resistance-band circuit, in Traditional Chinese or English.
React, TypeScript and Vite. Live at https://personaltrainer.timlok.si/

Progress is kept in the browser's `localStorage`; signing in to sync it through Firebase is optional.

## What it does

- **中文 / English**: a button at the top of every screen switches language. The first visit follows the device language.
- **今天**: the day's plan. Circuit on Mon/Wed/Fri, cardio Tue, mobility Thu, outdoor activity Sat, rest Sun.
- **Guided session**: warm-up, moves one at a time with photos and cues, 2-minute rest between rounds, cool-down, effort rating.
- **Three levels**: 入門 (9 moves, 1 round, fewer reps), 標準 (17 moves, 1 round), 完整 (17 moves, 2 rounds).
- **Daily check**: before each circuit it asks how you feel. Tired drops one level for that day, or offers an easy mobility day on 入門.
- **Warm-up in phases**: activation drills matched to the day's moves, then 5 minutes to raise the heart rate.
  If you have a foam roller you can add a rolling phase first (off by default; see `research/warm-up.md`).
- **Cool-down**: a 1-minute walk, then 4–6 stretches chosen from what you trained, with photos and timers. It can be skipped.
  Other active days show suggested stretches, and all of them are listed under 動作.
- **Optional goblet squat**: an extra move you can switch on; the original 17 stay unchanged (see `ordering.md` for why it goes first).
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
| `npm run e2e:sync` | Security rules and two-device sync against local Firebase emulators (needs Java; no Firebase account) |
| `npm run images` | Download any missing exercise photos (runs before dev, build and test) |

To try it on a phone on the same Wi-Fi: `npm run preview -- --host`, then open the network address shown.
Offline mode and keeping the screen awake need HTTPS, so they do not work over that address.

## Deployment

Vercel builds the GitHub repository (preset **Vite**, default build command, output `dist`), so a push to `main` deploys.
Keep the build command as `npm run build`: its `prebuild` step downloads the photos, which are not in git.
The security policy and headers are in `vercel.json`.

For sign-in on the live site:
1. In Vercel, **Settings > Environment Variables:** add the four `VITE_FIREBASE_*` values from `.env.local`.
2. **Redeploy.** The values are read when the site is built, so adding them alone changes nothing.
3. In Firebase, **Authentication > Settings > Authorized domains:** add `personaltrainer.timlok.si`.

## Cloud sync (optional)

Without a config the app has no sign-in and sends nothing anywhere. To turn sync on, using the free Spark plan:

1. At https://console.firebase.google.com create a project (Analytics is not needed).
2. **Authentication > Sign-in method:** enable Google.
3. **Authentication > Settings > Authorized domains:** make sure `localhost` is listed; add the site's domain once it is deployed.
4. **Firestore Database:** create a database (production mode), then paste `firestore.rules` into its **Rules** tab and publish. Do not skip this: the rules are what keep each person's history private.
5. **Project settings > Your apps:** add a web app, then copy `.env.example` to `.env.local` and fill in the four values.
6. `npm run build && npm run preview`, tap **Sign in with Google** at the top.

What syncs: workout history, level, extras and language. A paused workout stays on its device. For each day and type the
newer record wins. Signing out keeps the history on the device; a different account signing in there does not receive it.
**Delete my cloud data** (Week tab) erases the cloud history and settings and signs every device out. A dated marker stays
under `users`, so other devices stop instead of uploading again; the rules enforce this for old app versions too. The
sign-in record (email) stays under Authentication, where the project owner can delete it. Do not erase data by deleting
the document in the Firebase console: a signed-in device would upload it again.

## Photos

Photos come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db). Its data is public domain (Unlicense),
but its README warns that the images may not be. Check the rights, or replace the photos, before sharing the app publicly.
They are not stored in this repository and the MIT `LICENSE` does not cover them.
Where a photo differs from the move, `photoNote` in `src/data/exercises.ts` says how.
Moves 10, 12 and 16 have no suitable photo and use animations drawn for this app (`src/Figure.tsx`).

## Videos

A move with `video` in `src/data/exercises.ts` plays `public/videos/<video>.mp4` (3:2, silent, seamless loop) in place of
its photos; see `moves.md` for what each clip should show. Videos are part of the offline cache, so keep them small.

- `move-01.mp4` to `move-17.mp4`: built from "Third Person Animations" (https://skfb.ly/osTu7) by Artem_Dubinin,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: reposed, animations removed, recoloured grey.
  The app shows this credit under each video. The MIT `LICENSE` does not cover them.
- Sources are outside this repository, in `D:\ai\OpenMontage\projects` on the author's computer: `exercise-lib\`
  (shared Blender library and mannequin) and `move-NN\exercise.py`, one script per move. They are not backed up by git.
- To re-render, from that folder: `sh exercise-lib/render_all.sh 02` (Blender 5.3.1), then copy
  `move-02\renders\move-02.mp4` to `public/videos/` and check the clip against `moves.md`.
- Where a clip differs from the move, `videoNote` says how (moves 1 and 3 have no band; move 4 walks on the spot).

## Not medical advice

The cues were written for this app and have not been reviewed by a certified trainer.

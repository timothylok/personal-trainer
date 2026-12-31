# Session notes

## Handoff (2027-01-01)

**Where things stand**
- Live: https://personaltrainer.timlok.si/ (checked 2027-01-01: page and clips load; the old vercel.app address returns 404).
  Vercel builds GitHub `main`, so a push publishes.
- Last app change: `0de46a4` (seven clips re-posed). All 17 live clips matched the local files after that push.
- All 17 moves play the grey mannequin clips. Moves 1 and 3 show no band; their `videoNote` says so.
- The user signed in and synced on the live site. Cloud rules were published by the user.
- Documentation updated and pushed on 2027-01-01, after all checks passed (51 unit tests, build, three e2e parts).

**Next step:** user feedback. Ideas not started: bands in clips 1 and 3; clips for warm-ups, stretches and the goblet squat.
To check if not done already: sync between phone and computer, and sign-in from the home screen icon.

**Untested:** sign-in from an installed home screen app, video playback, timers, sound and screen wake lock on a real
phone; clips, warm-up drills, drawings and coaching text by a trainer.

**Run it here:** `npm test`, `npm run build`, `npm run e2e`, and `npm run e2e:sync` for sync (needs Java).
`.env.local` holds the Firebase values and is not in git. Video sources: see Videos in `README.md`.

## 2026-12-29

**Status (first day):** version 1 built and tested locally. Current status is in the latest entries below.

**Done**
- Built the app from the 17-move routine, with photos from free-exercise-db.
- One independent review: 12 findings, all addressed. Main ones: one tap could erase a paused workout, sessions broke
  across midnight, band-anchor safety was missing, rest timer restarted on reload, some photos contradicted the cues.
- Passing: 16 unit tests, type-check and build, two e2e parts (including offline reload), axe scan of six screens in light and dark.

**Not verified**
- Real iPhone or Android: sound at the end of timers, screen wake lock, home-screen install, in-app update prompt.
- Coaching content by a certified trainer.

**2026-12-29, later:** #10, #12 and #16 now use drawn animations (`src/Figure.tsx`), at the user's request, instead of mismatched photos. 18 unit tests and e2e pass. Drawings not checked by a trainer.

**2026-12-29, language switch:** all interface and coaching text is now in Traditional Chinese and English. 21 unit tests and three e2e parts pass.

**2026-12-29, feel check and squat:** added a pre-circuit "how do you feel" question, an optional goblet squat and `ordering.md`
(the original order is kept). 24 unit tests and three e2e parts pass.

**2026-12-29, cool-down and research:** workouts now end with stretches matched to the moves (plan approved by the user).
Ordering rules were checked against research (`research/`): evidence is mostly weak, so the original order stays.
28 unit tests, three e2e parts and an axe scan of eight screens pass.

**2026-12-29, three-phase warm-up:** optional foam rolling (off by default), activation matched to the moves, then 5 minutes
of raising the heart rate. Based on an article the user supplied, checked in `research/warm-up.md`. Workouts paused before
this update resume on the same move. Arm circles use a drawing (the two photos were nearly identical). 33 unit tests, three e2e parts and the axe scan pass.

**2026-12-30, Firebase sync:** optional Google sign-in with Firestore sync (user chose Firebase). An independent review found data-loss cases, all fixed and covered by tests. Tested only against the
local emulators by script; the user then set up project `mypersonaltrainer-c0a10` (config in `.env.local`), signed in and saw it sync. Sign-in button moved to the top bar. Committed and pushed (`d9fad0f`).

**2026-12-30, first deployment:** the user created the Vercel project: https://personal-trainer-five-lilac.vercel.app/.
Checked: page loads, security policy present, all moves show their photo or drawing, no console errors. **No sign-in
button:** the build has no `VITE_FIREBASE_*` values (see Deployment in README). Google sign-in on the live site is untested.

**2026-12-30, security review:** three agents (data, live site, repository) found nothing critical or high. Medium items
fixed: malformed records can no longer blank the app, "Delete my cloud data" with a marker other devices respect, photos
pinned to a commit with checksums, dead Vercel links removed. A fourth agent reviewed the fixes; its findings led to
keeping the sign-in account on deletion (deleting it changed the user's id and hid local history).

**2026-12-30, videos:** `moves.md` briefs written; move 1 plays the user's `move-01.mp4` (CC BY 4.0 model, credit shown in
the app; the clip has no band, so a note says so). Offline playback tested in Chrome, not on an iPhone.

All 17 moves now play the user's clips; the user is checking them locally. Move 11 re-rendered and replaced (knee fixed). To re-render:
moves 1 and 3 (no band); check move 8's arm extension. After replacing a clip, update or remove its `videoNote`.

**2026-12-31, video fixes:** three agents compared all 17 clips with the app text. Moves 5, 8, 9, 10, 13, 14 and 17
were re-posed and re-rendered in `D:\ai\OpenMontage\projects`, move 4 got a note, `moves.md` was corrected for 5 and 8.
The user checked them locally and approved the push. Moves 1 and 3 still have no band.

**2026-12-31, character trial (dropped):** tried MakeHuman II characters to replace the mannequin, with one trial clip
of move 2. The user did not like it. MakeHuman, its characters and the trial folder were removed; the app and its clips
never changed. Passing before the last push: 51 unit tests, build, axe scan, the full e2e suite five times in a row
(`e2e:sync` not re-run: no sync code changed). One `u[v] is not a function` error seen once in the `daily` e2e part
was not reproduced; cause unknown.

**Open**
- Low security items: quota abuse by signed-in users, privacy text (phones contact Google before sign-in), history left on
  shared devices after sign-out, safety notice skipped for a second account, tighter security policy, API key restriction.
- Photo rights: the site is now public and serves the photos.
- 4 moderate `npm audit` advisories in the build-time PWA plugin's dependencies; the offered fix is a downgrade to plugin 1.1.0.
- Code is on GitHub (timothylok/personal-trainer, public). Exercise photos are not committed.

**Next:** see Handoff at the top.

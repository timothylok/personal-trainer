# Session notes

## 2026-12-29

**Status:** version 1 built and tested locally. Waiting for the user to test. **Not deployed; the user asked to hold off on Vercel.**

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
local emulators by script; the user then set up project `mypersonaltrainer-c0a10` (config in `.env.local`), signed in and saw it sync. Sign-in button moved to the top bar. Not yet committed.

**Open**
- Photo rights before any public release.
- 4 moderate `npm audit` advisories in the build-time PWA plugin's dependencies; the offered fix is a downgrade to plugin 1.1.0.
- Code is on GitHub (timothylok/personal-trainer, public). Exercise photos are not committed.

**Next:** user feedback, fixes, then deploy to Vercel only when the user says so.

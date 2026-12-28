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

**Open**
- Photo rights before any public release.
- 4 moderate `npm audit` advisories in the build-time PWA plugin's dependencies; the offered fix is a downgrade to plugin 1.1.0.
- Code is on GitHub (timothylok/personal-trainer, public). Exercise photos are not committed.

**Next:** user feedback, fixes, then deploy to Vercel only when the user says so.

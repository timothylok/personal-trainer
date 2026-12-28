# Ordering the 17 moves

For future reference. Decided 2026-12-29: **the app keeps the original order.**

## Rules, in priority order (revised after research)

| # | Rule | Evidence |
|---|---|---|
| 1 | Put what matters most early, especially technical or explosive moves | Moderate for strength, weak otherwise |
| 2 | Where possible, keep grip-heavy moves apart | Weak; grip itself untested |
| 3 | Keep changeovers short; group shared setups | Weak; a convenience rule |
| 4 | Keep floor work together at the end; stand up slowly | Weak; mostly convenience |
| 5 | Finish with an easy cool-down | Weak; no promise of less soreness |

See `research/README.md` for sources and limits. Nothing found justifies changing the original order.
No certified trainer has reviewed these rules.

## Original order against the rules

| Rule | Original order | Result |
|---|---|---|
| 1 | The rotational punch is 10th | Does not follow |
| 2 | Curl (#1), side bend (#3) and carry (#4) fall in the first four | Does not follow |
| 3 | Band moves #7–10 together; half-kneeling #11–12 together | Follows |
| 4 | #13–17 are all on the floor | Follows |
| 5 | Finishes with the dead bug | Follows |

## Alternative order (not used)

Numbers are the original ones: 10, 9, 11, 12, 5, 6, 7, 8, 1, 3, 2, 4, 13, 15, 16, 14, 17.

If grip gives out early in the original order, the smallest fix is to move the carry (#4) to after #12.

## The optional goblet squat

Not part of the 17. It goes first in each round (rule 1: the biggest movement while fresh), which leaves the original order untouched.

## Sources checked

- [T3, August 2026](https://www.t3.com/active/workouts/chris-hemsworth-no-gym-holiday-workout-0826): same 17 moves in the same order. Gives no reason for the order.
  It lists #14 as a kettlebell jackknife and 10 reps for #15; the app follows the user's text (tuck crunch, 12 reps).
- NDTV article (text pasted by the user): covers his *Avengers: Doomsday* programme. It does not mention this circuit or any ordering,
  so it neither confirms nor contradicts the rules. It does say his trainer adjusts sessions to how he feels, which prompted the daily feel check,
  and that his programme includes squats, which prompted the optional squat.

## If you change the order

The order is the `moveIds` of each level in `src/lib/plan.ts`. The numbers shown in the 動作 tab are the move ids from the original routine.

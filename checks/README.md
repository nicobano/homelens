# Browser checks

These scripts repeat the checks reported in the portfolio (section 4 and Appendix D). HomeLens does not need them to run.

1. Start a local server in the folder that holds `index.html`: `python3 -m http.server 8000`
2. In another terminal, in `checks/`: `npm install`
3. Run a check. Chrome must be installed. If it is not found, set `CHROME` to its path.

| Command | What it does | Result on v1.6, 24 and 25 December 2026 (v3.6 to v3.12: `docs/iteration/v3.6-check-log.md`, `v3.7-check-log.md`, `v3.8-check-log.md`, `v3.9-check-log.md`, `v3.10-check-log.md`, `v3.11-check-log.md`, `v3.12-check-log.md`) |
|---|---|---|
| `node v1.6/cases.js` | Walks the scripted cases (TC) and prints what each page said. Add an address, width and height to change them | matches Table D3 at 320, 390 and 1280 px. It opens the folded question before TC-04, TC-09 and TC-29. TC-18 also covers TC-20. TC-06 is in `states.js` and TC-26 in `touch.js` |
| `node v1.6/risks.js` | Runs TC-32 to TC-41, the ten cases written from the risks | 10 of 10 pass; the older versions fail TC-33, TC-35 or TC-40 (Table D12) |
| `node v1.6/independent.js` | Runs NT-01 to NT-14, written from the requirements only | 13 of 14 on the first run, 14 after the fix of I-94 (Table D15) |
| `node combinations.js` | Tries every combination (288 on v1.6, 388 from v3.6 on) of device, ticked steps, answer and later change, against seven rules, and the line of that device in the home record | 0 with a fault |
| `node mutants.js <address> <how many> <seed> <parallel>` | Plants small faults in `app.js`, one at a time, and runs `tests.html` on each, to see what the tests miss | 60 faults, seed 2026: 33 caught by the first 111 tests, 50 by 124. 40 others, seed 99: 29. 60 others, seed 7, by 128 tests: 43. 60 others, seed 11, by 135 tests: 47. 60 others, seed 31, by 138 tests: 45 (Table D13). On v2.2, 181 tests: 49 of 60 (seed 31) and 47 of 60 (seed 2228). On v3.6, 215 tests: 51 of 60. |
| `node second-step.js` | Tries every way to report (79 on v1.6, 108 from v3.6 on) one or more impossible steps: each step left is named once, in a message for the right place | 0 faults |
| `node touch.js` | TC-26: corrects a refused name, then presses Save once at its real position | ok at four sizes |
| `node states.js` | 28 page states at five widths (32 at six on v3.6, 36 on v3.7, 37 on v3.8 to v3.11, 39 on v3.12): axe-core, sideways scroll at normal and double text size, requests to other sites, keyboard-only journey | nothing found |
| `node contrast.js` | Measures the contrast of every visible text in 12 page states (16 on v3.6, 18 on v3.7, 20 on v3.8 to v3.11, 22 on v3.12) | lowest 5.98:1, limit 4.5:1 |
| `node worked.js` | "Did it work?": every device and answer, two widths, with and without storage | new in v3.6: 128 combinations, 0 faults |
| `node which.js` | The page for a message that names no device: every answer to its two questions, no storage, keyboard only | new in v3.7: 765 combinations, 0 faults; the same on v3.8 to v3.12 |
| `node targets.js` | Size of every control, contrast of borders and of the focus ring | new in v3.6: nothing under the limits |

`combinations.js` takes a few minutes. For one device only: `node combinations.js http://127.0.0.1:8000/ cam1`.
To check another version, give its address, for example `node v1.6/cases.js http://127.0.0.1:8000/v1.1/`.

The author has not repeated these runs yet.

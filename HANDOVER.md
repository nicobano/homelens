# Handover: HomeLens

*M40707 Week 5 template. Written for someone who has never seen HomeLens and cannot ask me anything.*
*This file describes the build. The research and its limits are in the portfolio.*

## 1. What it is

People who look after a home Wi-Fi without technical training cannot tell whether a device that behaves
oddly is a real risk, or what to do about it (evidence: portfolio, section 1). HomeLens, offered by the
fictional Brightline Broadband, opens on a message about one sample home, shows which devices need attention, gives a
plain-language explanation and one optional check question, lists the fix steps, asks "Did it work?" and gives a dated record with a reference, or a message to send if they cannot do a step.
It does **not** scan real networks, read anyone's browsing, call a real AI, or block devices.
Traffic, detection and the AI explanation are simulated with sample data.

## 2. Where things are

| What | Where |
|---|---|
| Live site | https://nicobano.github.io/homelens/ |
| Repository | https://github.com/nicobano/homelens |
| Latest version | v3.12, see `CHANGELOG.md` |
| Acceptance tests | `tests.html` (open from the live site or Live Preview) |

## 3. How to run, test and publish it

1. Download or clone the repository.
2. Open the folder in VS Code; start Live Preview (or double-click `index.html`).
3. Run the tests: open `tests.html` from Live Preview and press **Run all tests**. Expected: 252 passed, 0 failed. For the longer browser checks, see `checks/README.md`.
4. To publish a change: push or upload the changed files; GitHub Pages updates in about a minute.
5. Before each tester: use **Reset the demo** in the footer, then **Yes, delete them** if it asks.
6. To change wording or sample devices: edit `data.js` only. Tests read their expected values from it.
   Every flagged device needs `seen[].type`, `explanation`, at least one required step and a `teachBack` with 3 options
   (test T-38 checks this), every flagged device needs a `worked` question (test T-189), every required step needs a `short` text for the "can't do it" message, and every step needs a `basis` (test T-49). Its `risk` must follow the rule in `riskFromAnomalies()` (test T-33).
7. To show the error states: `index.html?simulate=error` (failed check) and `done.html?id=cam1&simulate=error` (failed re-check).
   `?fast=1` skips the simulated waits.

## 4. Decisions and why

| Decision | Why (evidence) | Where recorded |
|---|---|---|
| Platform: responsive web | Occasional use, phone first, marker opens a link | ADR-001 |
| Simulated AI explanations | Tests understanding safely; no keys, no wrong advice | ADR-002 |
| Not built: real traffic capture | Privacy of household and guests, consent, brief rules | ADR-003, portfolio 2.6 |
| State schema v2, storage fallback, test-mode timing | Teach-back and scan times need storing; tests must stay fast; private windows must still finish the journey | ADR-004 |
| "Expected" never counts as fixed; only ticked steps close a risk above Low | The page cannot know more than the user told it | `isOpen()` in `app.js`, CHANGELOG v1.3 |
| Teach-back question on the device page | Checks that the explanation is understood (a secondary measure); does not block the fix. The primary measure is whether users can say if the job is finished | FUNCTIONAL_SPEC F-08 |
| The person checks the fix and says what they saw | HomeLens cannot see the devices, so a tick alone proves nothing. Even "done and checked" does not mean that the home is safe, and the page says so | `workedLine()` and `askIfWorked()` in `app.js`, CHANGELOG v3.6 |
| A page for a message that names no device | Providers often cannot tell which device it is. The page gives an order to work in and never says "found" | `WHICH` in `data.js`, `whichList()` in `app.js`, CHANGELOG v3.7 to v3.12 |
| Persevere / pivot / stop | A decision for the author, not taken in this repository | Portfolio 5.4 |

## 5. Known issues and limits

| Issue | Severity (1–4) | Workaround | Plan |
|---|---|---|---|
| No real reminders. Since v1.2 the page says so | 2 | Device stays under "Needs attention" | Deferred (needs notifications, ADR-001) |
| Fix steps were compared with NCSC pages, but the author has not confirmed them yet | 3 | `basis` on each step in `data.js`, links on the fix page | Now: open both pages and confirm |
| Pages are drawn by JavaScript; without it only a message appears | 1 | `<noscript>` message | Accepted |
| This repository holds no record of a user test of the explanations and check questions | 3 | Marked "Draft wording" in `data.js` | Now: try them with people new to HomeLens, then reword |
| This repository holds no record of a user test of `which.html`, and no security expert has checked its steps or its order | 3 | The page says that no expert has checked it | Now: give people a message with no name and see where they start |
| No dark mode | 1 | Browser light mode | Later (DESIGN_SPEC §2.2) |
| Screen reader: the author reports that it works on an iPhone and a Mac, in Safari and Brave (27 December 2026); no step-by-step record yet. That report is about v1.7. Script on v3.12: axe-core 4, 0 violations on 39 page states at six widths | Unknown | Checklist in README | Now: write down what was heard on each page |

## 6. What comes next

- **v1.1 and v3.12 are the before/after pair.** Run the cases that v1.1 did not pass again on v3.12 and record both runs. v1.2 to v1.6 followed reviews and scripted checks, not user tests. v1.7 changes the heading of the result only; its effect has not been confirmed with users. v1.8 adds two optional steps from the NCSC pages. v1.9 fixes four small faults from a review. v2.0 makes the pages shorter on a phone. v2.1 fixes eight faults named by a review of v2.0. v2.2 rewrites the explanations and fixes nine more faults named by a review of v2.1. v3.6 adds the question "Did it work?". v3.7 adds the page for a message that names no device, and the date of the check. v3.8 makes that page ask for each step before the check. v3.9 makes the way to it easier to see. This repository holds no record of a user test of any version from v1.7 on.
- The look is defined in `DESIGN.md`; `docs/specs/DESIGN_SPEC.md` is kept as the v1.0 history.

**Now:** test v3.12, `which.html` included, with people who have not seen HomeLens.
**Next:** explanations in users' own words; a reminder in the user's own calendar.
**Later:** PWA alerts; metadata-only real checks after a privacy impact assessment; dark mode; filter on the device list (F-24)

Proposed hypothesis for the next sprint, for the author to confirm. *We believe that naming the device that is still open, for people who look after a home Wi-Fi, will result in fewer people stopping after the first device. We will know we are right when people new to HomeLens can say, without help, what is left to do.*

## 7. Data and privacy

Only results for **sample** devices (outcome, reference, optional device name, ticked step ids, the step that cannot be done and why, teach-back attempts,
scan and re-check times) are stored,
in the browser's local storage on the user's own device, until *Reset the demo* or clearing site data.
Results are not sent to us. The web host can see which page is opened, as with any site. See `privacy.html`. The repository holds **no** real personal data,
passwords or API keys.

## 8. Stranger test

No stranger test of this file is on record yet. After one, write here the date, where the person got stuck and what was changed.

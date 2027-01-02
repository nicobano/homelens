# HomeLens · M40707 Assessment 1 MVP

**Live site:** https://nicobano.github.io/homelens/ · **Tests:** https://nicobano.github.io/homelens/tests.html

HomeLens helps a person who looks after a home Wi-Fi understand when one of their devices
(camera, TV, speaker, smart plug) behaves unusually, and what to do about it, in plain English.
It looks at **devices, not people**: it never shows what anyone browses.

The organisation is fictional: **Brightline Broadband**, a UK broadband provider that would offer HomeLens to its customers.

**Everything is sample data.** Nothing is scanned, no real traffic is read, and the "AI" explanation
is written in advance to simulate one (see `docs/adr/ADR-002`).

## The primary journey (Find → Check → Act → Confirm)

| Step | Page | The user… |
|---|---|---|
| Entry | `index.html` | reads the message about one sample home and opens its check (simulated; it can be cancelled). Another home, or a check that fails, is under *Demo options* |
| Find | `network.html` | sees every device, the ones that need attention first, highest risk at the top |
| Check | `device.html` | reads what was seen, a labelled simulated AI explanation, and answers one check question (teach-back) |
| Act | `fix.html` | follows the steps, says what they did, can name the device (validated); ticks are kept if they come back later; "I can't do one of the steps" gives a message to pass on |
| Confirm | `done.html` | looks at the device and answers "Did it work?" (yes, no or later), then gets a result that depends on the answer, a dated record of the home to copy, a reference for their own notes (HL-12345) and what happens next |

## Simulated, operational, out of scope

| Simulated | Operational | Out of scope |
|---|---|---|
| Sample households and devices, the check and its progress, traffic log and anomaly detection, the AI explanation, the risk level (fixed rule), the re-check by Brightline, the failed check | Household choice, validation and error messages, scan cancel/retry, device list, teach-back question, fix checklist, the "Did it work?" question, saving in this browser (with a fallback when storage is blocked), reference, reset, privacy page, tests | Real traffic capture, router integration, real AI, accounts, notifications, automatic blocking, showing what people browse |

The same table is shown in the app (*About this demo* on the start page). Everything simulated is labelled where it appears.

### Demo URLs (for markers and testers)

| URL | Shows |
|---|---|
| `index.html?simulate=error` | the check fails at step 3 (error state, *Try again*) |
| `index.html?fast=1` | the check runs instantly |
| `index.html?h=h1&autostart=1` | starts the check for one household (*Check again*) |
| `network.html?h=h3` | the all-clear household |
| `device.html?id=lap1` | a device that looks normal |
| `which.html` | what to do when a message names no device. General advice for real devices, not sample data |
| `done.html?id=cam1&simulate=error` | the re-check fails (after saving a fix for cam1) |

## Run it

1. Open the folder in VS Code and start **Live Preview** (or double-click `index.html`).
2. Tests: open `tests.html` from Live Preview or the live site and press **Run all tests**. Expected: 252 passed, 0 failed
   (13 acceptance tests from v0.1, T-14 to T-29 acceptance tests and T-30 to T-39 unit tests from v1.0,
   T-40 to T-51 regression tests for v1.2 fixes; the other fixes were checked by script or by reading, see `docs/iteration/v1.2-check-log.md`;
   T-52 to T-60 cover v1.3, see `docs/iteration/v1.3-check-log.md`; T-61 to T-86 cover v1.4, see `docs/iteration/v1.4-check-log.md`; T-87 to T-100 cover v1.5, see `docs/iteration/v1.5-check-log.md`; T-101 to T-149 cover v1.6 (T-112 to T-125 were written for rules that planted faults showed to be untested), see `docs/iteration/v1.6-check-log.md`; T-150 to T-153 cover v1.7, see `docs/iteration/v1.7-check-log.md`; T-154 to T-156 cover v1.8, see `docs/iteration/v1.8-check-log.md`; T-157 to T-161 cover v1.9, see `docs/iteration/v1.9-check-log.md`; T-162 to T-166 cover v2.0, see `docs/iteration/v2.0-check-log.md`; T-167 to T-172 cover v2.1, see `docs/iteration/v2.1-check-log.md`; T-173 to T-181 cover v2.2, see `docs/iteration/v2.2-check-log.md`; T-182 to T-215 cover v3.6, see `docs/iteration/v3.6-check-log.md`; T-216 to T-229 cover v3.7, see `docs/iteration/v3.7-check-log.md`; T-230 to T-236 cover v3.8, see `docs/iteration/v3.8-check-log.md`; T-237 to T-239 cover v3.9, T-240 to T-244 cover v3.10, T-245 to T-248 cover v3.11 and T-249 to T-252 cover v3.12, see the logs in `docs/iteration/`).
   Tests cannot run from a double-clicked file; the app itself works from `file://`.
3. Publish: push to GitHub, then *Settings → Pages → Deploy from a branch → main / (root)*.

## Course accessibility check (tick with evidence before each release)

The boxes are for the author, who ticks each one after checking it by hand. *Script* is what a script found on v3.12 (2 January 2027, `docs/iteration/v3.12-check-log.md`). It does not replace the check by hand.

- [ ] Keyboard only: whole journey with Tab, Enter, Space; focus always visible. *Script:* finishes at 390 and 1280 px, a visible ring at every stop
- [ ] Zoom 200% and 320 px wide: nothing cut off, no sideways scroll (below 40rem the evidence table stacks into one card per row). *Script:* no sideways scroll at 320 px or with text at 200%. Zoom at 400% was last checked on v2.2
- [ ] Contrast ≥ 4.5:1 for every text colour (token pairs verified in DESIGN.md). *Script:* lowest 5.98:1 in 1,155 texts
- [ ] Forced colours (Windows High Contrast) and reduced motion: tags, cards and progress still readable. *Script:* in forced colours every status has words and a border (TC-37, last run on v2.2). Reduced motion is not covered
- [ ] Targets: buttons, choices and folds ≥ 48 px, navigation ≥ 44 px, everything else ≥ 24 px. *Script:* no control under 24 px; folds last measured on v2.0, 48 px or more
- [ ] Every field has a visible label; "Optional" is written. *Script:* every form control on the fix page has a label (`tests.html`)
- [ ] Result announced: focus moves to the result heading; errors focus the error summary. *Script:* focus checked in `tests.html`; what a screen reader says is not

## Where things are

| File | What it holds |
|---|---|
| `data.js` | every piece of wording and all sample data (households, devices, evidence, explanations, teach-back, steps) |
| `app.js` | behaviour only: pure functions (unit-tested) first, then one block per page |
| `styles.css` | design tokens and components (see `DESIGN.md`; v1.0 history in `docs/specs/DESIGN_SPEC.md`) |
| `tests.js` / `runner.js` / `tests.html` | in-browser acceptance and unit tests |
| `checks/` | scripts that repeat the browser checks: combinations, "Did it work?", touch, sizes, states and contrast. See `checks/README.md` |
| `docs/specs/` | design and functional specifications (v1.0 target), with implementation notes at the end |
| `docs/adr/` | architecture decisions ADR-001 to ADR-004 |

## Security and privacy choices

- Sample data only; no personal data is asked for.
- The only free-text field (device name) is allow-list validated and always written with `textContent`.
- A Content Security Policy blocks inline and third-party scripts. No analytics, no external fonts.
- State is kept in `localStorage` on this device only (sample results, teach-back attempts, scan/re-check times); *Reset the demo* clears it. If storage is blocked, a notice says so and the result is passed after the `#` of the link, which a browser never sends to the server (and never the device name). When storage works, a result in the link is ignored.
- Everything read back from storage is checked first, so damaged or edited data cannot break a page.
- URL parameters are only used to look up known ids or allow-listed values, never written to the page as given.
- No API keys or secrets anywhere in the repository.

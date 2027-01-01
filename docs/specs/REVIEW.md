> **History: this reviews v1.0 of 21 December 2026 and is kept as it was.** The `/tmp/...` evidence paths no longer exist. For later versions see `CHANGELOG.md` and `docs/iteration/`.
>
> What has changed since, up to v3.10:
>
> | Open in this review | Now |
> |---|---|
> | Wording marked `// PLACEHOLDER` in `data.js` | Reworded in later versions. It is marked "Draft wording", because this repository holds no record of a user test of it |
> | Not deployed | Live since 27 December 2026: https://nicobano.github.io/homelens/ |
> | No screen-reader pass | The author reports that it works on an iPhone and a Mac, in Safari and Brave (27 December). There is no step-by-step record |
> | Lighthouse not recorded | Accessibility 100 on six pages, run by a script on a local copy of v2.2 |
> | A result in the link could show a false confirmation | Ignored when storage works (ADR-004) |
> | `TODO`s in `HANDOVER.md` | Replaced. The stranger test is still not on record |

# HomeLens v1.0 · Review

*Independent review of the v1.0 build against `DESIGN_SPEC.md`, `FUNCTIONAL_SPEC.md` and the M40707 ASS1 brief minimum.
Reviewed 21 Dec 2026 in headless Chrome (served over `http://` and opened from `file://`).*

## Verdict

**Pass: ready to put in front of testers and to deploy.** The primary journey Find → Check → Act → Confirm works on a
390 px phone viewport and a 1280 px desktop viewport with no access request and no real personal data. Every Must and Should
feature is built, and so are all ten error states (E1–E10). **39 of 39 tests pass** in `tests.html`, and the 13 original
tests are byte-for-byte unchanged. An automated axe-core 4 scan (WCAG 2.0/2.1/2.2 A+AA + best practice) found **0
violations** on every page and error state. One real accessibility bug was found and fixed: focus was lost after a
correct teach-back answer.

The evidence-dependent content is still placeholder (see "What the author must still do"). That is expected at this stage, and
it is labelled.

## Checklist against the brief minimum

| Brief requirement | Result | Evidence |
|---|---|---|
| Responsive web | ✓ Pass | 320 / 390 / 1280 px: no horizontal scroll on any page (`scrollWidth === innerWidth` at 320 px for all 7 pages); 2-column layout ≥ 48rem |
| One primary journey, phone + desktop, no access / no real data | ✓ Pass | Walked at 390×844 and 1280×900: choose household → scan → network → device → teach-back → fix → done → back to list (count 2 → 1). Screenshots `/tmp/review/m-*.png`, `/tmp/review/d-*.png` |
| User input | ✓ Pass | Household radio, demo toggle, teach-back radios, step checkboxes, outcome radios, optional name |
| Response / completion state | ✓ Pass | Done page: title, `HL-nnnnn` reference, simulated re-check, household progress, what next; network page updates |
| Understandable error state | ✓ Pass | E1–E10 all reproduced (table below) |
| Sample data | ✓ Pass | 3 households in `data.js`, "Sample data" pill in header, tags at point of use |
| States what is simulated / operational / out of scope | ✓ Pass | "About this demo" panel (index), footer on every page, privacy page, README |
| `tests.html` | ✓ Pass | 39 passed, 0 failed, 39 tests (13 original + T-14 to T-39) |
| Works offline / from `file://` | ✓ Pass | Journey completes from `file:///…/index.html` (scan → network → fix → done with re-check); zero network requests outside the site's own files. The test runner itself needs `http(s)` (by design; it says so) |
| GitHub Pages ready | ✓ Pass (not deployed) | Relative links only, `.nojekyll` present, all linked files exist, no build step |
| WCAG 2.2 AA | ✓ Pass (automated + manual keyboard checks); **manual screen reader test still needed** | axe-core: 0 violations on 18 page/state combinations; keyboard tab order checked; focus visible (amber + ink ring); reduced motion and forced-colours rules present |

## Feature and error-state check

All Must/Should features F-01 to F-23 and F-26 are present and behave to their acceptance criteria. F-25 (Could) is
built. F-24 (Could) is not built, and that is a documented choice. The deviations in both specs' "Implementation notes"
are reasonable and documented, and none of them breaks the brief.

| Error | Checked how | Result |
|---|---|---|
| E1 no household | submit empty | summary focused, title "Error: …" ✓ |
| E2 scan fails | `?simulate=error` and the toggle | `#scan-error` focused, `role=alert`, Try again turns the toggle off ✓ |
| E3 not found | `device.html?id=nope`, no id, `done.html?id=cam1` with nothing saved | "We could not find that …", title "Not found · HomeLens", h1 focused ✓ |
| E3b ok device | `device.html?id=lap1`, `fix.html?id=lap1` | "Laptop (Sam) looks normal" ✓ |
| E4 teach-back | none / wrong | summary / hint + "Read the explanation again" ✓ |
| E5–E7 fix form | no outcome; fixed + unticked; `<b>x</b>` name | combined summary, inline messages, `aria-invalid`, nothing injected ✓ |
| E8 storage blocked | `localStorage` getter made to throw | notice on page; done page rendered from `?outcome&ref`, name **not** in URL ✓ |
| E9 no JS | `<noscript>` on all pages | ✓ (presence, T-26) |
| E10 re-check fails | `done.html?id=cam1&simulate=error` | message + "Re-check again", fix stays saved ✓ |

Security and CSP: no `style=` attributes, `<style>` blocks, inline scripts or `on…=` handlers in app pages (`tests.html`
keeps its own inline style, as the spec allows). No `innerHTML`, no `element.style`, no `fetch`. No external URLs. CSP meta
and `no-referrer` are on every app page.

Design: there is one token set, and the contrast pairs in DESIGN_SPEC §2.1 were re-verified with a script. The design
spec's other parts are all built: mobile nav, journey progress indicator with text plus shape, device cards with icon and
risk meter (text always present), stacked evidence table with ARIA roles, Simulated AI panel, checklist card with live
counter, and the done panel with reference box and progress bar. The header is not sticky.

## Issues found and fixed in this review

| # | Issue | Severity | Fix |
|---|---|---|---|
| 1 | After a **correct** teach-back answer, the "Check my answer" button is hidden while it has focus, so keyboard focus fell back to `<body>` (WCAG 2.4.3 Focus Order). A keyboard user would start again from the top of the page. | High (a11y) | `#teachback-result` gets `tabindex="-1"` and receives focus on a right answer (`app.js`, `renderTeachBack`). Verified with a real Enter keypress: focus now lands on `#teachback-result`. |
| 2 | Privacy page link "About this demo" pointed at `index.html`, not the panel | Low | Now `index.html#about-demo` |
| 3 | Fix page `<title>` used the sample name ("Fix Hallway camera") even when the user had renamed the device, and had no colon unlike the h1 | Low | `setTitle("Fix: " + displayName(d))` |
| 4 | README accessibility checklist said the evidence table "scrolls inside its box". Below 40rem it stacks. | Low (docs) | Wording corrected |
| 5 | HANDOVER §5 said axe had not been run | Low (docs) | Updated to record the 0-violation axe scan; screen reader and Lighthouse are still open |

After the fixes: 39/39 tests still pass, and no test was changed.

## Remaining issues (not fixed)

| Issue | Severity | Note |
|---|---|---|
| Explanations, teach-back questions/options and fix-step wording are placeholders | **High for the assessment** (not a code bug) | Marked `// PLACEHOLDER` in `data.js`. They must not be presented as evidence |
| No manual screen-reader pass yet (VoiceOver / TalkBack / NVDA) | Medium | axe cannot judge how announcements sound. Check in particular: scan progress (`aria-live`), teach-back result, re-check result, and how verbose the device-card link names are (whole card = one link with tag, type, risk and CTA) |
| Lighthouse accessibility score not recorded | Low | The target in the spec is ≥ 95. Run it on the deployed site and screenshot it for the portfolio |
| Done page shows a result from URL params whenever nothing is saved (not only when storage is blocked) | Low | Documented deviation (ADR-004); values are allow-listed, so it is a cosmetic "fake confirmation" link, not an injection risk |
| On phones, the stacked evidence label "Usual for this device" wraps onto two lines | Cosmetic | Could shorten `APP.seenColumns.usual` to "Usual" if testers find it noisy |
| After a correct answer the disabled radios are faded | Cosmetic | The right answer is still ticked and the feedback text says "Correct:", so meaning is not lost |
| F-24 filter (Could) not built | None | Documented; build only if testing shows long lists are a problem |
| The test runner cannot run from `file://` | None | Browser security; `tests.html` says so. Use Live Preview or Pages |

## What the author had to do after v1.0

1. **Replace the placeholder wording** in `data.js` (explanations, teach-back questions/options/why/hint, fix steps) with
   wording based on the author's real interviews (P1–P5). Fill the `TODO`s in `HANDOVER.md` (problem evidence, deferred issue,
   persevere/pivot, stranger test).
2. **Run usability round 1**, make the v1.1 change from real evidence, and log it in `CHANGELOG.md` using the Observed →
   Evidence → Severity → Change → Linked to → Next test format. Bump `APP.version` to "1.1" so screenshots are dated.
3. **Deploy to GitHub Pages** (Settings → Pages → main / root). Put the live URL and repository URL in `HANDOVER.md` §2.
   Then run `tests.html` on the live site and screenshot the "39 passed" result with the date.
4. **Manual accessibility checks**: a 2-minute screen-reader walk (VoiceOver on iPhone or TalkBack, plus NVDA or VoiceOver
   on desktop); 200 % and 400 % zoom; Windows forced colours; Lighthouse ≥ 95. Tick the course checklist in the README with
   evidence.
5. **Walk the journey on a real phone** from the live link, as the marker will.

## How this review was run

- Static server: `python3 -m http.server 8765` in the project folder. CDP drivers (Node 22 + `/usr/bin/google-chrome --headless=new`)
  are kept outside the project in `/tmp/revtools/`: `walk.mjs` walks the journey and takes screenshots, `axe.mjs` runs axe-core 4
  (installed in `/tmp/revtools/axe`, not shipped), and `tab.mjs` sends real keyboard events.
- Tests: `/tmp/hlgen/cdp.mjs` clicks **Run all tests** and reads `#summary`.
- Screenshots: `/tmp/review/` (`m-*` = 390×844, `d-*` = 1280×900, plus states for storage blocked, all resolved and handled device).

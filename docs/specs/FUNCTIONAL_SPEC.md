> **History (v1.0).** v1.2 changed some wording and behaviour described here: "Marked safe" is now "Steps done", "Reminder kept/set" is now "Not fixed yet", a result in the link counts only when storage is blocked, and saved ticks are restored. v1.3 added the message on the start page and the answer "I can't do one of the steps". `CHANGELOG.md` and the code are current.

# HomeLens · Functional specification and screen mockups (v1.0 target)

*M40707 ASS1 · fictional organisation: Brightline Broadband · status: ready for build · written 21 Dec 2026*

This spec turns the v0.1 scaffold into the v1.0 MVP. It is based on what already exists in
`index.html`, `network.html`, `device.html`, `fix.html`, `done.html`, `privacy.html`, `app.js`,
`data.js`, `tests.js`, `runner.js`, the three ADRs and the portfolio plan (`ASS1_Portfolio_MVP_Skeleton.md`).
Every item is marked **[EXISTING]** (already built in v0.1, keep it), **[CHANGED]** (exists, behaviour
changes) or **[NEW]** (to build).

**Ground rules (do not break):**

1. Static HTML/CSS/JS only. No backend, no fetch, no third-party script, no API key. CSP stays as it is.
2. All text and sample data live in `data.js`. `app.js` holds behaviour only. Tests read expected values from `data.js`.
3. User-visible strings are written with `textContent` / the `el()` helper, never `innerHTML`.
4. Nothing real is scanned or captured; every simulated element is labelled *simulated* on screen.
5. The 13 existing tests in `tests.js` must still pass unchanged (section 9.1).
6. The marker completes the primary journey on a phone and on a desktop from a link, with no access request and no real personal data.
7. Evidence-dependent content (wording of explanations, teach-back questions, the iteration, the deferred issue) is a
   placeholder until the author's real interviews and tests exist. Do not present it as evidence.

---

## 1. Scope

| Simulated (labelled on screen) | Operational (really works) | Out of scope (not built, stated) |
|---|---|---|
| The household network and its devices (sample data in `data.js`) | Choosing a sample household; input validation with error summary + inline messages | Real traffic capture or packet inspection (ADR-003) |
| The "Check my network" scan: progress stages and timing | Scan progress UI, cancel, failure + retry state machine | Router integration (reading the real device list, changing settings) |
| Traffic log rows ("What HomeLens saw") and anomaly detection | Device list sorted by status, counts, all-clear zero case | Live AI model or chatbot (ADR-002) |
| The AI explanation (pre-written, reviewed text) | Teach-back question with right/wrong feedback, attempts recorded | Automatic blocking or quarantining of devices |
| The risk level (fixed rule over sample anomalies, section 4.4) | Fix checklist validation, outcome choice, optional device name (allow-list) | Accounts, login, sync between devices |
| The re-check after a fix | Confirmation with reference `HL-12345`, focus management | Notifications / real reminders ("I'll do it later" does not remind) |
| A scan failure (only when the demo toggle or `?simulate=error` is used) | State saved in `localStorage` (sample results only), reset demo, storage-unavailable fallback | Monitoring what people browse, per-person reports, parental controls |
| | Privacy page, noscript message, `tests.html` acceptance + unit tests | Native app / PWA push alerts (deferred, ADR-001) |

**Where the scope is stated in the product:** index "About this demo" panel (F-20), the badge next to every
simulated element, the footer on every page, and `privacy.html`.

---

## 2. Users, needs and source stories

| Need ID | Need (to be confirmed with interview evidence P1–P5) | Source story |
|---|---|---|
| N-1 | Know which device needs attention without reading a technical log | HL-01 |
| N-2 | Understand in plain language why a device was flagged and whether it is a real risk | HL-02 |
| N-3 | Know exactly what to do, and know when it is done | HL-03 |
| N-4 | Proof that it is dealt with, without calling support (business: fewer calls) | HL-04 |
| N-5 | Use it by keyboard / screen reader / on a small screen | HL-05 |
| N-6 | Household members and guests are not watched | HL-06 |
| N-7 | Dismiss a false alarm I can explain (e.g. camera backup) | HL-07 |
| N-8 | Trust the demo: know what is real and what is simulated; recover from errors | brief minimum |

**Success metric (primary):** teach-back ≥ 4 of 5 testers correct (in the usability session: verbal; in the app:
the teach-back question F-08 is a proxy and gives a measurable, repeatable number). Secondary: task completion
≥ 4/5 on phone and desktop, median time ≤ 2 min, SEQ ≥ 5.5, Lighthouse a11y ≥ 95.

---

## 3. Feature list

Priority: **M**ust / **S**hould / **C**ould / **W**on't (this release). AC = acceptance criteria.

### F-01 Choose a sample household [EXISTING] · Must · HL-01
*As a householder, I want to pick which (sample) home to check, so that I see devices relevant to that home.*
- AC1 Given I open `index.html`, when the page loads, then I see one radio option per entry in `HOUSEHOLDS` with `name` and `summary`.
- AC2 Given no option is chosen, when I press **Check this network**, then I stay on the page, an error summary "Choose a household to check" appears, it has focus, the fieldset is marked in error, and the title starts with "Error:".
- AC3 Given I chose a household, when I press the button, then the scan starts (F-02).

### F-02 Simulated scan with progress [NEW] · Must · HL-01, N-8
*As a householder, I want to see the check happening, so that I trust that something was looked at and know how long to wait.*
- AC1 Given a valid household, when I submit, then the form is replaced by a scan panel with the badge "Simulated check", a `<progress max="4">`, and a live text "Step 1 of 4: Finding devices on the sample network".
- AC2 Given the scan is running, then it advances through the 4 stages in `APP.scanStages`, one every `APP.scanStepMs` (default 600 ms, total ≈ 2.4 s), and the submit button is not available (no double submit).
- AC3 Given the scan finishes, then the browser goes to `network.html?h=<id>` and the scan time is saved (`state.scans[h] = ISO time`).
- AC4 Given the scan is running, when I press **Cancel check**, then the timers stop, the form returns with my choice kept, and focus returns to the submit button.
- AC5 Given I am in the test runner (`window.parent.HL_TEST.fastScan === true`) or the URL has `fast=1`, then each stage takes 0 ms (keeps existing tests T-03 green).

### F-03 Scan failure and retry [NEW] · Must (error state) · N-8
*As a marker, I want to see what happens when the check fails, so that I can assess the error state.*
- AC1 Given `index.html?simulate=error` **or** the demo toggle "Make the next check fail" is ticked, when I start a scan, then it stops at stage 3 and shows an error panel: heading "The check could not finish", text "This is a simulated error to show what happens. Nothing was changed.", buttons **Try again** and **Choose another household**.
- AC2 The error panel has `role="alert"`, receives focus, and the document title starts with "Error:".
- AC3 Given the error panel, when I press **Try again**, then the scan runs again **without** the simulated failure (the toggle is unticked and its hint says "Simulated error turned off") and completes normally.
- AC4 Given the error panel, when I press **Choose another household**, then the form returns, no household chosen, focus on the fieldset legend.

### F-04 Device list, attention first [EXISTING + CHANGED] · Must · HL-01
*As a householder, I want devices that need attention at the top, so that I don't have to read everything.*
- AC1 [EXISTING] Given `network.html?h=h1` with no saved results, then `#attention-count` reads "2 of 9 devices need attention" and `#flagged` has 2 `.device` cards.
- AC2 [EXISTING] Each flagged card shows status tag (text, not colour only), display name, `type · room`, and "Likely risk: <risk>" while it still needs attention; cards still needing attention come first.
- AC3 [EXISTING] Normal devices are in a collapsed `<details>` "N devices look normal", each with a "Looks normal" tag.
- AC4 [NEW] Given a scan time exists for this household, then a line under the title reads "Checked <HH:MM> today · simulated check of sample data".
- AC5 [NEW] Given every flagged device is now `fixed` or `expected`, then a success panel `#all-resolved` reads "All issues resolved in <household>" above the list, and `#attention-count` reads "0 of N devices need attention".

### F-05 All-clear zero case [EXISTING] · Must · HL-01
- AC1 Given `network.html?h=h3`, then `#all-clear` shows `APP.allClearTitle` and the normal-device list is open.

### F-06 Evidence log with anomaly types [EXISTING + CHANGED] · Must · HL-02
*As a householder, I want to see what was observed compared with what is usual, so that I can judge it myself.*
- AC1 [EXISTING] Given a flagged device, then `#seen` shows a table (When / What happened / Usual) with one row per `device.seen[]`, a caption, scrolling inside `.table-wrap` at 320 px.
- AC2 [NEW] Each row starts with a short text label for its anomaly type from `APP.anomalyTypes[seen.type].label` (e.g. "Unusual upload").
- AC3 [NEW] A one-sentence summary above the table: "<n> unusual things seen. Likely risk: <risk>." so screen-reader users get the gist before the table (candidate fix for the "verbose table" deferred issue).

### F-07 Simulated AI explanation [EXISTING] · Must · HL-02, ADR-002
- AC1 Given a flagged device, then `#explanation` shows heading "Explanation" with badge `#ai-label` "Simulated AI: written in advance for this sample", "Likely risk: <risk>", and three sub-sections What happened / Why it matters / What else it could be from `device.explanation`.
- AC2 The explanation is shown immediately (no fake typing). The word "AI" never appears without "Simulated" next to it.

### F-08 Teach-back check [NEW] · Must · success metric
*As a householder, I want to check that I understood the explanation, so that I fix the right thing with confidence.*
- AC1 Given a flagged device, then below the explanation there is a form `#teachback-form` with fieldset legend `device.teachBack.question`, 3 radio options (`device.teachBack.options`), and button **Check my answer**.
- AC2 Given no option chosen, when I press the button, then error summary "Choose an answer" appears and gets focus.
- AC3 Given a wrong option, when I press the button, then an inline message `#teachback-result` (class `feedback-wrong`) shows `APP.teachBackWrong` + `device.teachBack.hint`, a link "Read the explanation again" to `#explanation`, the answer can be changed and checked again, and `attempts` increments.
- AC4 Given the correct option, then `#teachback-result` (class `feedback-right`, `role="status"`) shows "Correct: " + `device.teachBack.why`, the radios are disabled, and the state saves `teachBack: { attempts, correct: true, firstTry: attempts === 1 }`.
- AC5 The check does **not** block the fix (fix links are deep-linkable and existing tests open `fix.html` directly). On revisit, a correct answer is shown as already answered.

### F-09 Fix checklist: all steps required [CHANGED] · Must · HL-03
*As a householder, I want a short numbered checklist, so that I know when I have done everything.*
- AC1 Given `fix.html?id=<id>`, then every step in `device.steps` with `required: true` is a numbered checkbox "Step n: …"; steps with `required: false` are **not** checkboxes but a bullet list "Also worth doing (optional)" below the checklist. (Change from v0.1, where optional steps were unlabelled checkboxes among required ones.)
- AC2 A live counter `#steps-progress` ("1 of 2 steps done", `aria-live="polite"`) updates on each `change` event.
- AC3 Given outcome "I've done the steps" and any checklist step unticked, when I press **Save**, then I stay on the page and the error names the **first** unticked step: "Tick step n if you have done it, or choose 'I'll do it later'".
- AC4 Given outcome "expected" or "later", then steps are not required.

### F-10 Outcome choice [EXISTING] · Must · HL-03, HL-07
- AC1 Three radios from `APP.outcomes`: fixed / expected (with hint) / later. No choice → "Choose what you did with this device".
- AC2 **No, go back** (`#cancel`) returns to `device.html?id=` and saves nothing.

### F-11 Optional device name [EXISTING] · Should (keep only if evidence shows router names confuse people) · HL-03
- AC1 Empty is valid. Non-empty must match `^[A-Za-z0-9 '\-]{1,30}$` after trim, else `APP.errorName`, `aria-invalid="true"`.
- AC2 An HTML string is rejected and never parsed as HTML anywhere (lists, titles, done page).

### F-12 Confirmation with reference [EXISTING] · Must · HL-04, HL-05
- AC1 Given a saved result, `done.html?id=` shows title from `APP.doneTitles[outcome]`, reference `^HL-\d{5}$`, household progress "n of m issues resolved in <household>", "What happens next" list, **Back to my devices**.
- AC2 Focus moves to `#done-title` on load.
- AC3 [NEW] Given `teachBack.correct`, a line reads "You answered the check question correctly" (first try / after n tries).

### F-13 Simulated re-check [CHANGED] · Must · HL-04
*As a householder, I want HomeLens to check the device again, so that I can see it is now safe.*
- AC1 Given outcome `fixed`, then `#recheck` starts in a loading state "Re-checking <name> (simulated)…" with `aria-busy="true"`, then after `APP.recheckMs` (default 1200 ms, 0 in test mode) shows "Re-check (simulated): no unusual activity from this device." and a "Looks normal" tag; `record.recheckedAt` is saved.
- AC2 Given outcome `expected` or `later`, no re-check runs; `APP.recheck[outcome]` text is shown (existing).
- AC3 The re-check result is announced via `aria-live="polite"`; focus stays on `#done-title`.
- AC4 Given `done.html?…&simulate=error`, the re-check shows "Re-check could not finish (simulated). Your fix is saved." + **Re-check again** button.

### F-14 Saved state [EXISTING + CHANGED] · Must · HL-04
- AC1 [EXISTING] After saving a fix, `network.html` shows the new tag and the count decreases by one.
- AC2 [CHANGED] State schema (key `m40707-homelens`, section 4.6) adds `version`, `scans`, `teachBack`, `recheckedAt`; `loadState()` accepts v0.1 records without crashing.

### F-15 Reset the demo [EXISTING + CHANGED] · Must
- AC1 [EXISTING] Footer link `#reset` on every page removes the key and goes to `index.html`.
- AC2 [NEW] It goes to `index.html?reset=1`, which shows a dismissible notice `#reset-notice` "Demo reset. All sample results were cleared." (`role="status"`).

### F-16 Storage unavailable [NEW] · Should · N-8
- AC1 Given `localStorage` throws (private mode, blocked), then every page shows a notice `#storage-notice`: "This browser is not saving your progress. You can still finish the check, but your device list will not remember it."
- AC2 Given storage is unavailable and I save a fix, then I go to `done.html?id=<id>&outcome=<o>&ref=<HL-nnnnn>` (no name in the URL) and the done page renders from the URL **only if** `outcome` is in `APP.outcomes` and `ref` matches `^HL-\d{5}$`; otherwise "We could not find that result".

### F-17 Wrong or missing links [EXISTING + CHANGED] · Must · N-8
- AC1 [EXISTING] Unknown `h` or `id` → h1 "We could not find that household/device/result", "The link may be out of date", link "Start a new check".
- AC2 [NEW] Missing parameter (`device.html` with no `id`) → same page; title "Not found · HomeLens".
- AC3 [NEW] `device.html?id=` of a device with `state: "ok"` → h1 "<name> looks normal", text "HomeLens did not see anything unusual from this device", link back to its household (instead of "not found").
- AC4 [NEW] `fix.html?id=` of an "ok" device → same "looks normal" page (nothing to fix).

### F-18 JavaScript disabled [NEW] · Should · N-8
- AC1 Every page has `<noscript><div class="notice notice-warning">HomeLens needs JavaScript to run the sample check. Turn on JavaScript, or open it in another browser. Nothing on your network is affected.</div></noscript>` as the first child of `<main>`.
- AC2 Static placeholder content (`<h1>Device</h1>`, empty `#summary`) is replaced by a neutral "Loading…" text that JS removes, so the no-JS page never looks broken.

### F-19 Privacy page [EXISTING + CHANGED] · Must · HL-06 (content in section 7)

### F-20 "About this demo" scope panel [NEW] · Must · brief minimum
- AC1 On `index.html`, a `<details class="card" id="about-demo">` "About this demo: what is real and what is simulated" contains the three-column scope list from section 1 (as three short lists on mobile), plus link to Privacy. Closed by default, opens with Enter/Space.
- AC2 Footer on every page: "Student MVP for M40707 · v<APP.version> · Sample data only: nothing is scanned and nothing leaves this browser. Privacy · Reset the demo".

### F-21 In-browser tests [EXISTING + CHANGED] · Must
- AC1 `tests.html` → **Run all tests** → all pass, summary "n passed, 0 failed". Existing 13 tests unchanged; new tests in section 9.
- AC2 Unit tests call pure functions of `app.js` through the app frame: `app.doc.defaultView.<fn>`.

### F-22 Accessibility baseline [EXISTING, cross-cutting] · Must · HL-05
Keyboard-only journey; visible focus (`--focus #ffbf47`); 48 px targets; reflow at 320 px / 200 % zoom; contrast ≥ 4.5:1;
every control labelled; status never by colour alone; errors focus the summary; results focus the heading or use a
live region; `prefers-reduced-motion` disables the progress bar animation (timing still runs).

### F-23 Security baseline [EXISTING] · Must · HL-06
CSP meta unchanged; no inline script or `on…` attributes; allow-list validation; URL params are only used to look up
ids in `HOUSEHOLDS` (never written to the page as given); `referrer: no-referrer`; no analytics.

### F-24 Filter the list [NEW] · Could · HL-01
Two-option segmented radio "Show: All / Needs attention" above the list on `network.html`; filters client-side; default All. Only if testing shows long lists are a problem.

### F-25 Check again from the device list [NEW] · Could
Button **Check again** on `network.html` → `index.html?h=<id>&autostart=1` runs F-02 for the same household. Skip if time is short.

### F-26 Version label [NEW] · Should · portfolio evidence
`APP.version` ("1.0", "1.1"…) shown in the footer so before/after screenshots of the iteration are dated and identifiable.

### Won't (stakeholder requests judged not viable)

| ID | Request (who) | Decision | Rationale | Revisit when |
|---|---|---|---|---|
| W-01 | Live capture of real household traffic sent to an AI API (sponsor, Brightline product lead) | **Rejected** (ADR-003) | Captures every member's and guest's traffic without consent; UK GDPR data minimisation; needs a router agent; API keys cannot be hidden in a static site; brief forbids requiring access or real data | Privacy impact assessment + metadata-only design with consenting households |
| W-02 | Auto-block suspicious devices on the router (sponsor) | **Rejected** | Blocking a baby monitor, alarm or medical device can cause harm; removes user control (Nielsen heuristic 3); needs router write access | Never automatic; possibly "suggest block, user confirms" after router integration |
| W-03 | Show what each family member browses / parental monitoring (parent, sponsor) | **Rejected** | Breaks the product principle "devices, not people"; surveillance harms teenagers and guests | Not planned |
| W-04 | Free-text AI chatbot for any question (sponsor) | **Deferred** (ADR-002) | Hallucinated security advice; cost per call; key exposure | After comparing real model output with reviewed explanations, with guardrails |
| W-05 | Change the router password from inside HomeLens (support team) | **Rejected** | Collecting router credentials creates a high-value secret | Link to the router's own settings instead |
| W-06 | Native app with push alerts / real reminders for "later" (sponsor) | **Deferred** (ADR-001) | Two codebases; push needs a backend | "Later" roadmap: PWA after validation |
| W-07 | Accounts and history across devices | **Won't** | Personal data, backend, no user need found | If repeat use is evidenced |

---

## 4. The scan flow and sample data

### 4.1 Flow (happy path + unhappy paths)

```
index.html ──(no choice)──────────────► E1 error summary "Choose a household to check"
    │ choose household + submit
    ▼
SCANNING (4 stages × scanStepMs) ──(Cancel)──► back to form, choice kept
    │                         └──(simulate error at stage 3)──► E2 "The check could not finish" ─(Try again)─► SCANNING
    ▼
network.html?h=ID ──(unknown h)──► E3 not found
    │ all clear (h3) ──► "Everything looks normal" (end, no action needed)
    │ open flagged card
    ▼
device.html?id=ID ──(unknown/missing id)──► E3 · (ok device) ──► "looks normal"
    │ evidence + Simulated AI explanation
    │ teach-back ──(wrong)──► E4 hint, try again
    │ "See how to fix it"
    ▼
fix.html?id=ID ──(no outcome)──► E5 · (fixed + step unticked)──► E6 "Tick step n" · (bad name)──► E7
    │ Save                       └─(No, go back)──► device.html, nothing saved
    ▼
done.html?id=ID  title + HL-nnnnn + re-check (simulated) ──► "Back to my devices" ──► network.html (new status)
```

### 4.2 Scan stages (`APP.scanStages`, new in `data.js`)

| # | Live text | Notes |
|---|---|---|
| 1 | "Finding devices on the sample network" | shows "Found <n> devices" when the stage ends (n = `devices.length`) |
| 2 | "Reading the sample traffic log" | |
| 3 | "Comparing each device with its usual behaviour" | failure point for F-03 |
| 4 | "Preparing plain-English explanations" | then navigate |

Durations: `APP.scanStepMs = 600`, `APP.recheckMs = 1200`. Implementation: one `setTimeout` chain held in a variable
so **Cancel** can `clearTimeout`. Function `scanDelay()` returns 0 when `fast=1` is in the URL or
`window.parent.HL_TEST?.fastScan` is true (wrapped in `try`), else `APP.scanStepMs`.

### 4.3 Sample households and devices [EXISTING data, no change to ids]

| Household | id | Devices | Flagged (`state: "attention"`) | Risk |
|---|---|---|---|---|
| Flat share | `h1` | 9 | `cam1` Hallway camera (IPCam-3A1F) · `tv1` Living room TV (SMART-TV-55X) | Medium · Low |
| Family home | `h2` | 12 | `spk2` Kitchen speaker (ECHO-4F2) · `plg2` Bedroom plug (ESP_9C21) | High · Medium |
| Retired couple | `h3` | 6 | none → all-clear case | – |

Normal devices keep `{ id, name, techName, type, room, state: "ok" }`. Note: device names like "Phone (Alex)" are
fictional labels, not personal data; keep them first-name-only and invented.

### 4.4 Anomaly types (new field `seen[].type`, labels in `APP.anomalyTypes`)

| type | Label | Weight | Used by |
|---|---|---|---|
| `unusual-upload` | Unusual upload | medium | cam1 row 1 |
| `new-destination` | New or foreign server | low | cam1 row 2 |
| `default-password` | Default password | medium | cam1 row 3, plg2 row 1 |
| `excessive-connections` | Many repeated connections | low | tv1 row 1 |
| `outdated-software` | Old software | low | tv1 row 2, plg2 row 2 |
| `open-port` | Open door to the internet | high-if-combined | spk2 row 1 |
| `login-attempts` | Log-in attempts from strangers | high-if-combined | spk2 row 2 |

**Risk rule** (pure function `riskFromAnomalies(types)`; stated in the portfolio so levels are not arbitrary):
`open-port` **and** `login-attempts` → **High**; else any `default-password` or `unusual-upload` → **Medium**;
else → **Low**. A unit test checks that every flagged device's `risk` in `data.js` equals the rule's output
(cam1 Medium, tv1 Low, spk2 High, plg2 Medium).

### 4.5 Teach-back content (new field `device.teachBack`; placeholder wording, rewrite from evidence)

```js
teachBack: {
  question: "What is the main problem with the hallway camera?",
  options: [
    { value: "a", label: "It still uses the password it came with, so a stranger could get in" },
    { value: "b", label: "Someone in the house is watching too much video" },
    { value: "c", label: "The Wi-Fi is too slow for the camera" }
  ],
  answer: "a",
  why: "Changing the password it came with is the most important step.",
  hint: "Look at 'Why it matters' in the explanation."
}
```

| Device | Question | Correct option (gist) | Distractors (gist) |
|---|---|---|---|
| cam1 | Main problem with the hallway camera? | Default password, stranger could get in | Someone watching too much; Wi-Fi too slow |
| tv1 | Why is the TV worth fixing? | Old software can have known security holes | The TV is broken; someone is using it at night |
| spk2 | What has the kitchen speaker done? | Opened a way in from the internet; strangers tried to log in | Recorded conversations; used too much electricity |
| plg2 | Why is the bedroom plug a risk? | Default password + no updates since 2021 | It is switched on too often; the child uses it |

Distractors must never accuse a person (product principle). `APP.teachBackWrong = "Not quite."`,
`APP.teachBackRight = "Correct:"`, `APP.teachBackButton = "Check my answer"`, `APP.errorChooseAnswer = "Choose an answer"`.

### 4.6 Saved state (`localStorage["m40707-homelens"]`, sample results only)

```json
{
  "version": 2,
  "scans":   { "h1": "2026-12-21T10:02:11.000Z" },
  "devices": {
    "cam1": {
      "outcome": "fixed", "ref": "HL-48213", "name": null, "steps": ["s1","s2"],
      "at": "2026-12-21T10:04:30.000Z",
      "teachBack": { "attempts": 1, "correct": true, "firstTry": true },
      "recheckedAt": "2026-12-21T10:04:32.000Z"
    }
  }
}
```

- Teach-back before a fix creates `devices[id] = { teachBack: {...} }` with **no** `outcome`. Therefore `statusOf()`
  must use `r && r.outcome ? r.outcome : "attention"` and `done.html` treats a record without `outcome` as "not found".
- Key prefix `m40707-` stays so `runner.js` clears it between tests.
- `saveState()` returns `true/false`; callers use the URL fallback (F-16) on `false`.

---

## 5. Screen-by-screen mockups

Shared frame on every page **[EXISTING]**: skip link → header (logo "HL", service name link, nav New check /
Privacy / Help, nav hidden < 48rem) → `<main id="content">` → aside "Need help?" (`APP.helpText`, fictional
support) → footer (F-20 AC2, `#reset`). **[NEW]** on every page: `<noscript>` (F-18) and `#storage-notice` slot (F-16).
Desktop ≥ 48rem: two columns, main + 18rem aside. Mobile: one column, aside after main.

### 5.1 `index.html` · Entry (body `data-page="start"`)

**Purpose:** say what HomeLens is, what is simulated, choose one household, run the simulated check.
**Entry:** direct link, header logo, "New check", "Start a new check", reset. **Exit:** `network.html?h=<id>`.
**URL params:** `simulate=error` (F-03), `fast=1` (test/demo speed), `reset=1` (F-15), `h=<id>&autostart=1` (F-25, Could).

Mobile wireframe (390 px):
```
┌──────────────────────────────────┐
│ [HL] HomeLens                    │
├──────────────────────────────────┤
│ (✓ Demo reset…)  ← only ?reset=1 │
│ Check the devices on your home   │
│ network                       h1 │
│ HomeLens looks at what your      │
│ devices do on your Wi-Fi…   lead │
│ ▌This is a demo with sample      │
│ ▌households. Nothing is scanned… │
│ ▸ About this demo: what is real  │
│   and what is simulated  details │
│ Which sample household do you    │
│ want to check?            legend │
│ ( ) Flat share                   │
│     Four people, nine devices    │
│ ( ) Family home                  │
│ ( ) Retired couple               │
│ ▸ Demo controls          details │
│   [ ] Make the next check fail   │
│       (shows the error state)    │
│ [   Check this network   ]       │
├──────────────────────────────────┤
│ Need help? …                     │
│ footer · v1.0 · Privacy · Reset  │
└──────────────────────────────────┘
```

| Element | id / source | Notes |
|---|---|---|
| Reset notice | `#reset-notice`, text `APP.resetNotice` | only when `reset=1`; `role="status"` [NEW] |
| Title, intro, sample notice | `APP.startTitle`, `startIntro`, `sampleNotice` | [EXISTING] |
| About this demo | `#about-demo`, `APP.scope.{simulated,operational,outOfScope}[]` | [NEW] F-20 |
| Household radios | `#households`, `#household-<id>`, hint `#hh-hint-<id>` = `summary` | [EXISTING] |
| Demo controls | `<details id="demo-controls">`, checkbox `#simulate-error` label `APP.simulateErrorLabel` | [NEW]; pre-ticked and open when `simulate=error` |
| Submit | `button[type=submit]` text `APP.startButton` ("Check this network") | [EXISTING]; label kept because the network is a sample, not "my" network |
| Scan panel | `#scan` (hidden until scanning): h2 `#scan-title` "Checking <household>", badge "Simulated check", `<progress id="scan-progress" max="4">`, `<p id="scan-status" aria-live="polite">`, button `#scan-cancel` "Cancel check" | [NEW] F-02 |
| Scan error panel | `#scan-error` `role="alert"` `tabindex="-1"`: h2, text, `#scan-retry`, `#scan-choose-other` | [NEW] F-03 |

**Inputs:** radio (required), checkbox (optional), buttons.

| State | Shown | Trigger → next |
|---|---|---|
| initial | form, nothing chosen, scan panels hidden | submit empty → **error**; submit valid → **loading** |
| error (validation) | error summary on top, fieldset `.field-error`, focus on summary | choose + submit → **loading** |
| loading (scanning) | form hidden; scan panel, progress n/4, cancel | cancel → **initial** (choice kept); stage 3 with simulate → **error (scan)**; stage 4 done → **completed** |
| error (scan) | `#scan-error` focused | retry → **loading** (simulate off); choose other → **initial** |
| completed | navigates to `network.html?h=` | – |
| empty | `HOUSEHOLDS.length === 0` → "No sample households are set up" (defensive only) | – |

### 5.2 `network.html` · Find (`data-page="network"`)

**Purpose:** whole network for one household, attention first. **Entry:** scan completion, "Back to my devices",
"Back to all devices". **Exit:** `device.html?id=`, `index.html`. **URL:** `h` (required).

```
┌──────────────────────────────────┐
│ ← Choose another household       │
│ Flat share: your devices      h1 │
│ Checked 10:02 today · simulated  │
│ check of sample data             │
│ (✓ All issues resolved…) ← F-04.5│
│ 2 of 9 devices need attention    │
│ Needs attention               h2 │
│ ┌──────────────────────────────┐ │
│ │[Needs attention]             │ │
│ │Hallway camera  (link)        │ │
│ │Camera · Hallway              │ │
│ │Likely risk: Medium           │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │[Needs attention] Living room │ │
│ │TV · Smart TV · Living room   │ │
│ │Likely risk: Low              │ │
│ └──────────────────────────────┘ │
│ ▸ 7 devices look normal          │
│   • Laptop (Sam) (Laptop) [Looks │
│     normal] …                    │
└──────────────────────────────────┘
```

| Element | id | Data |
|---|---|---|
| Back link | `.back` → `index.html` | [EXISTING] |
| Title | `#page-title` | `household.name + ": your devices"` |
| Scan line | `#scan-time` [NEW] | `state.scans[h]` formatted `HH:MM`; hidden if none (direct link) |
| All resolved panel | `#all-resolved` [NEW] | shown when open count is 0 and flagged > 0 |
| Count | `#attention-count` | `open + " of " + devices.length + " devices need attention"` (exact text, tested) |
| Flagged cards | `#flagged > a.card.device` → `device.html?id=` | `tag(status)`, `displayName`, `type · room`, `risk` |
| All-clear | `#all-clear` in `.panel-success` | `APP.allClearTitle/Text` |
| Normal list | `#normal details > ul.normal-list` | `name (type)` + "Looks normal" |
| Check again | `#check-again` [NEW, Could] | F-25 |

| State | Condition | Shown |
|---|---|---|
| loading | before JS runs | "Loading…" placeholder (F-18) |
| error | `h` missing/unknown | not-found page (F-17) |
| empty / zero | no flagged devices (h3) | all-clear panel, details open |
| loaded | flagged > 0, some open | count + cards, open first |
| completed | flagged > 0, all fixed/expected | `#all-resolved` + cards with "Marked safe"/"Expected" tags |

### 5.3 `device.html` · Check (`data-page="device"`)

**Purpose:** what was seen, simulated explanation, teach-back. **Entry:** card on network page, "No, go back",
deep link. **Exit:** `fix.html?id=`, back to `network.html?h=`. **URL:** `id` (required, flagged device).

```
┌──────────────────────────────────┐
│ ← Back to all devices            │
│ Hallway camera                h1 │
│ [Needs attention] Camera ·       │
│ Hallway · shown on the router as │
│ IPCam-3A1F                       │
│ ┌ What HomeLens saw (sample) ──┐ │
│ │ 3 unusual things seen.       │ │
│ │ Likely risk: Medium.         │ │
│ │ When │ What happened │ Usual │ │
│ │ 03:12│ Unusual upload: Sent… │ │
│ └──────────────────────────────┘ │
│ ┌ Explanation [Simulated AI: …]┐ │
│ │ Likely risk: Medium          │ │
│ │ What happened / Why it       │ │
│ │ matters / What else it could │ │
│ │ be                           │ │
│ └──────────────────────────────┘ │
│ ┌ Check your understanding ────┐ │
│ │ What is the main problem…?   │ │
│ │ ( ) It still uses the pass…  │ │
│ │ ( ) Someone in the house…    │ │
│ │ ( ) The Wi-Fi is too slow…   │ │
│ │ [ Check my answer ] (second.)│ │
│ │ ✓ Correct: Changing the…     │ │
│ └──────────────────────────────┘ │
│ [   See how to fix it   ]        │
└──────────────────────────────────┘
```

| Element | id | Data |
|---|---|---|
| Back | `#back` → `network.html?h=<household>` | [EXISTING] |
| Title | `#page-title` | `displayName(d)` |
| Meta | `#meta` | `tag(status)`, `type · room · techName` |
| Evidence | `#seen` (summary `#seen-summary` [NEW], table) | `seen[].time/what/usual/type` |
| Explanation | `#explanation`, badge `#ai-label` | `risk`, `explanation.what/why/other` |
| Teach-back | `#teachback` section, `#teachback-form`, radios `#tb-<value>` name `teachback`, `#teachback-result` | `teachBack.*` [NEW] |
| Action | `#action > #fix-link` → `fix.html?id=` | [EXISTING]; if result saved and not "later": success panel with status + ref |

| State | Condition | Shown |
|---|---|---|
| loading | pre-JS | placeholder |
| error | id missing/unknown | not-found (F-17) |
| empty | device is "ok" | "<name> looks normal" (F-17 AC3) |
| loaded | flagged, no result | evidence, explanation, teach-back unanswered, fix button |
| error (input) | teach-back unanswered or wrong | summary / wrong feedback (F-08) |
| completed | teach-back correct | radios disabled, feedback right |
| completed (fixed) | outcome fixed/expected | success panel replaces fix button (existing) |

### 5.4 `fix.html` · Act (`data-page="fix"`)

**Purpose:** do the steps, record what you did. **Entry:** `#fix-link`. **Exit:** Save → `done.html?id=`;
**No, go back** / back → `device.html?id=`. **URL:** `id`.

```
┌──────────────────────────────────┐
│ ← Back                           │
│ Fix: Hallway camera           h1 │
│ Steps to make this device safer  │
│ Tick each step when you have     │
│ done it.                         │
│ [ ] Step 1: Change the camera's  │
│     password…                    │
│ [ ] Step 2: Install any software │
│     update…                      │
│ 0 of 2 steps done  (live)        │
│ Also worth doing (optional)      │
│ • Turn off remote viewing if…    │
│ What did you do?          legend │
│ ( ) I've done the steps          │
│ ( ) This is expected, mark it as │
│     normal  (hint)               │
│ ( ) I'll do it later             │
│ Give this device a name you      │
│ recognise                        │
│ Optional. Up to 30 letters…      │
│ [______________________]         │
│ [        Save        ]           │
│ [    No, go back     ] secondary │
└──────────────────────────────────┘
```

| Element | id | Notes |
|---|---|---|
| Steps fieldset | `#steps-group`, checkboxes `#step-<s.id>` name `step` | required steps only [CHANGED] |
| Progress | `#steps-progress` `aria-live="polite"` | [NEW] |
| Optional tips | `#extra-steps` `<ul>` | `required:false` steps [NEW] |
| Outcomes | `#outcome-group`, `#outcome-<value>` | [EXISTING] |
| Name | `#device-name` (maxlength 60, validated to 30) | [EXISTING] |
| Save / cancel | `button[type=submit]`, `#cancel` | [EXISTING] |

| State | Shown |
|---|---|
| loading / error (id) / empty (ok device) | as F-17/F-18 |
| loaded | form, nothing ticked; previously saved "later" result pre-selects "I'll do it later" |
| error (validation) | summary with one link per error (E5 outcome, E6 step n, E7 name), inline messages, focus summary, title "Error: …" |
| completed | save → navigate to done (storage) or done-with-params (no storage) |

Validation order (pure `validateFix(device, outcome, tickedIds, name)` returns `[{field, text}]`):
1. outcome missing/invalid → `outcome-group`; 2. outcome `fixed` and `firstMissingStep(device, ticked) >= 0` →
`steps-group` with step n; 3. name invalid → `device-name`. Errors 1–2 are exclusive; 3 can combine with either.

### 5.5 `done.html` · Confirm (`data-page="done"`)

**Purpose:** proof and status, re-check, what next. **Entry:** Save on fix page. **Exit:** **Back to my devices** →
`network.html?h=`. **URL:** `id` (+ `outcome`, `ref` only in storage fallback; `simulate=error` for re-check failure).

```
┌──────────────────────────────────┐
│ ┌ ✓ ───────────────────────────┐ │
│ │ Hallway camera marked safe h1│ │
│ │ Your reference               │ │
│ │ HL-48213                     │ │
│ └──────────────────────────────┘ │
│ ┌ Re-check (simulated) ────────┐ │
│ │ ⟳ Re-checking… → [Looks      │ │
│ │ normal] No unusual activity  │ │
│ │ from this device.            │ │
│ └──────────────────────────────┘ │
│ You answered the check question  │
│ correctly first time.            │
│ 1 of 2 issues resolved in Flat   │
│ share                       lead │
│ What happens next             h2 │
│ • Your device list now shows…    │
│ [   Back to my devices   ]       │
└──────────────────────────────────┘
```

| Element | id | Data |
|---|---|---|
| Result panel | `#result` (`.panel-neutral` for later) | [EXISTING] |
| Title | `#done-title` focused | `APP.doneTitles[outcome]` with `{name}` |
| Reference | `#reference` | `record.ref` |
| Re-check | `#recheck` `aria-live="polite"` | F-13 [CHANGED] |
| Teach-back line | `#teachback-summary` | F-12 AC3 [NEW] |
| Progress | `#household-progress` | resolved/flagged |
| Next steps | `#next` | `APP.nextSteps` |
| Back | `#back-network` | `network.html?h=` |

| State | Shown |
|---|---|
| error | no id / no record / record without outcome / invalid fallback params → not found "result" |
| loading | re-check running (`aria-busy`) |
| completed | title, ref, re-check result |
| error (re-check) | `simulate=error`: message + **Re-check again** |

### 5.6 `privacy.html` (`data-page="privacy"`) — content in section 7. States: loaded only (static); no JS needed except footer reset and storage notice.

### 5.7 `tests.html` · Test runner (no `data-page`; not part of the user journey)

**Purpose:** marker/tester runs acceptance + unit tests. Elements (existing): h1, intro, **Run all tests** (`#run`),
`#summary` (`role="status"`, focus after run), `#results` list (✓/✗ + reason), iframe `#app` (390 px wide = phone).
**[NEW]:** `window.HL_TEST = { fastScan: true, scanStepMs: 0 }` is set at the top of `tests.js` (no inline script);
the app frame reads it through `window.parent` inside a `try`. Add a line under the intro:
"Tests run against sample data only. Unit tests call functions in app.js through the frame."
States: initial "Not run yet" · running (each item "… running") · completed (pass/fail summary) · error ("Open this page from
a web address…" on `file:`).

---

## 6. Error states (complete list)

| ID | Where | Trigger | Message (data.js key) | Behaviour | Test |
|---|---|---|---|---|---|
| E1 | index | submit, no household | `errorChooseHousehold` | summary + inline, focus summary, "Error:" title | T-02 |
| E2 | index | scan with `simulate=error` / toggle | `scanErrorTitle`, `scanErrorText` | `role=alert`, focus, Try again / Choose another | T-15, T-16 |
| E3 | network/device/fix/done | missing or unknown `h`/`id`, no record | "We could not find that <thing>" | h1 focusable, link "Start a new check" | T-12, T-23, T-24 |
| E3b | device/fix | `id` of an "ok" device | "<name> looks normal" | link back to household | T-23 |
| E4 | device | teach-back none / wrong | `errorChooseAnswer` / `teachBackWrong` + hint | summary / inline, retry allowed | T-17 |
| E5 | fix | no outcome | `errorChooseOutcome` | summary | T-06 |
| E6 | fix | fixed + step unticked | `errorStepsMissing` with n | names first missing step | T-07, T-19 |
| E7 | fix | invalid name | `errorName` | `aria-invalid`, nothing injected | T-08 |
| E8 | all | localStorage unavailable | `storageNotice` | notice; done page via URL fallback | T-25 |
| E9 | all | JS disabled | noscript text | static notice | T-26 (presence) + manual |
| E10 | done | re-check `simulate=error` | `recheckError` | retry button, fix stays saved | T-20b |

Error message rules: say what happened and what to do, in the user's words, never blame, never only colour,
"Error:" prefix for screen readers (existing `visually-hidden`).

---

## 7. Privacy page content requirements

`privacy.html` must contain, in plain English (reading age ~9–11), these h2 sections in this order:

1. **What HomeLens is** — a student demo by a fictional broadband company; sample households only. [CHANGED: add]
2. **What we collect** — nothing about you or your network; no scan, no browsing, no server, no cookies, no analytics. [EXISTING]
3. **What is stored, and where** — list exactly: outcome, reference, optional device name, ticked step ids, teach-back attempts, scan and re-check times; `localStorage` on this device only. [CHANGED: complete the list]
4. **How long and how to delete it** — until *Reset the demo* or clearing site data; nothing to request from anyone. [EXISTING]
5. **Please do not enter real information** — the device name is for the sample device; don't type real names, addresses or passwords. [NEW]
6. **What is simulated** — scan, traffic log, AI explanation, re-check, scan error (link to index "About this demo"). [NEW]
7. **Devices, not people** — HomeLens never shows what any person browses; why monitoring was rejected (ADR-003 summary). [NEW]
8. **A real version** — metadata only, consent of household members, privacy impact assessment, UK GDPR data minimisation, ICO guidance. [EXISTING, extend]
9. Link "Back to the start". [EXISTING]

---

## 8. Pure functions required in `app.js` (unit-testable)

Declare as top-level `function` declarations (so they become `window` properties in the frame), **no DOM access**,
input → output only. Existing DOM code calls them.

| Function | Signature → result | Status |
|---|---|---|
| `fill` | `(tpl, vals) → string` | EXISTING (convert `const` arrow to `function`) |
| `findHousehold` / `findDevice` | `(id) → object \| undefined/null` | EXISTING |
| `isValidDeviceName` | `(name) → boolean` (trim; empty → true) | NEW (extract regex) |
| `firstMissingStep` | `(device, tickedIds) → index \| -1` (required steps only) | NEW (extract) |
| `validateFix` | `(device, outcome, tickedIds, name) → [{field,text}]` | NEW (extract) |
| `statusFromRecord` | `(device, record) → "ok"\|"attention"\|"fixed"\|"expected"\|"later"` | NEW (pure core of `statusOf`) |
| `householdSummary` | `(household, devicesState) → {total, flagged, open, resolved}` | NEW |
| `riskFromAnomalies` | `(types[]) → "High"\|"Medium"\|"Low"` | NEW |
| `checkTeachBack` | `(device, answer) → "missing"\|"right"\|"wrong"` | NEW |
| `makeReference` | `(rand = Math.random) → "HL-nnnnn"` | CHANGED (injectable random) |
| `isValidReference` | `(ref) → boolean` | NEW |
| `parseFallbackResult` | `(searchString) → {outcome, ref} \| null` | NEW (F-16) |
| `wantsSimulatedError` | `(searchString) → boolean` | NEW |
| `storageAvailable` | `(storage) → boolean` (try set/remove test key) | NEW |
| `scanDelay` | `() → ms` | NEW (reads URL/parent; not pure, tested via behaviour) |

---

## 9. Test plan for `tests.html`

Runner notes: `app.choose()` sets `.checked` without firing `change` (fine, validation reads `FormData`);
`app.click()` waits up to 800 ms, so scans in tests must use `HL_TEST.fastScan`; to observe the progress state,
call `app.find(sel).click()` directly, assert, then `await loaded()` (global in `runner.js`).
Each test starts with storage cleared. Helper to add in `tests.js`: `const W = () => app.doc.defaultView;`.

### 9.1 Existing tests (keep unchanged, all must pass)

| ID | Name in `tests.js` | Feature |
|---|---|---|
| T-01 | Entry: every sample household can be chosen | F-01 |
| T-02 | Error: checking without choosing a household shows an error and moves focus to it | F-01, E1 |
| T-03 | Find: the household I choose decides what I see | F-01, F-02 (fast), F-04 |
| T-04 | Find: a household with no issues says everything looks normal | F-05 |
| T-05 | Check: a flagged device shows what was seen and a labelled simulated explanation | F-06, F-07 |
| T-06 | Error: saving without choosing what I did shows an error | F-10, E5 |
| T-07 | Error: 'I've done the steps' without ticking a required step names the missing step | F-09, E6 |
| T-08 | Security: a device name containing HTML is rejected and never added to the page | F-11, F-23, E7 |
| T-09 | Act: doing the steps gives me a confirmation and a reference, and focus moves to it | F-12 |
| T-10 | Confirm: my device list remembers what I did | F-14 |
| T-11 | Way out: 'No, go back' changes nothing | F-10 |
| T-12 | Robust: a wrong link gives a helpful message | F-17, E3 |
| T-13 | Accessible: every form control on the fix page has a label | F-22 |

Compatibility checks for the build: T-03 needs fast scan (F-02 AC5); T-05 clicks the first `#flagged .device`
(must stay cam1); T-07 expects "Tick step 1" (cam1 step 1 is required); T-13 means the new fix-page controls all have labels;
T-09 checks `#done-title` contains "marked safe" immediately (re-check must not change the title).

### 9.2 New acceptance tests

| ID | Given / When / Then (short) | Feature |
|---|---|---|
| T-14 | Given h1 chosen and `HL_TEST.fastScan=false`, `HL_TEST.scanStepMs=150`, when I click submit, then `#scan` is visible, `#scan-status` contains "Step 1 of 4", `#scan-progress` exists, text contains "Simulated"; after `loaded()` page is network.html | F-02 |
| T-15 | Given `index.html?simulate=error`, when I choose h1 and submit, then `#scan-error` contains `APP.scanErrorTitle`, is focused; when I click `#scan-retry`, then page becomes network.html | F-03, E2 |
| T-16 | Given the toggle `#simulate-error` ticked, when I submit, then `#scan-error` appears; and `#simulate-error` is unticked after retry | F-03 |
| T-17 | Given cam1 device page, when I check with no answer then `#error-summary` contains `APP.errorChooseAnswer`; when I choose a wrong option and check, then `#teachback-result` has class `feedback-wrong` and contains `teachBack.hint` | F-08, E4 |
| T-18 | Given cam1, when I choose `teachBack.answer` and check, then `#teachback-result` contains "Correct"; after reopening the page the answer shows as answered; stored `teachBack.correct === true` | F-08, F-14 |
| T-19 | Given a flagged device whose last required step is n, when I tick all but step n and choose fixed, then error contains "Tick step n"; optional steps are not checkboxes (`#extra-steps li` count = optional count) | F-09, E6 |
| T-20 | Given cam1 fixed, when done loads (fast), then `#recheck` contains "no unusual activity" and a `.tag-ok`; (T-20b) with `&simulate=error` it contains `APP.recheckError` and a button | F-13, E10 |
| T-21 | Given both flagged h1 devices saved as fixed/expected, when I open `network.html?h=h1`, then `#all-resolved` exists and `#attention-count` is "0 of 9 devices need attention" | F-04 AC5 |
| T-22 | Given a saved result, when I click `#reset`, then page is index.html with `#reset-notice` and network h1 shows all flagged as "Needs attention" | F-15 |
| T-23 | `device.html` (no id) → h1 matches /could not find/; `device.html?id=lap1` → h1 contains "looks normal"; `fix.html?id=lap1` → no `#fix-form` | F-17, E3, E3b |
| T-24 | `done.html?id=cam1` with no saved record → /could not find/; `done.html?id=cam1&outcome=fixed&ref=<b>x</b>` → /could not find/ and no `main b` | F-17, F-16, F-23 |
| T-25 | Unit: `storageAvailable({setItem(){throw 1}, removeItem(){}})` → false; real `localStorage` → true; `parseFallbackResult("?id=cam1&outcome=fixed&ref=HL-12345")` → `{outcome:"fixed", ref:"HL-12345"}` | F-16 |
| T-26 | For each of the 6 pages: a `noscript` element exists and the footer contains "Sample data only" | F-18, F-20 |
| T-27 | `index.html`: `#about-demo` contains each of "Simulated", "Operational"/"Works", "Out of scope" headings and "real traffic" | F-20 |
| T-28 | `privacy.html`: h2 texts include "What we collect", "What is stored", "Devices, not people", "A real version" | F-19 |
| T-29 | `device.html?id=cam1`: every `#seen tbody tr` first cell text starts with a label from `APP.anomalyTypes` and `#seen-summary` contains `cam1.risk` | F-06 |

### 9.3 New unit tests (pure functions via `W()`; open `index.html` first)

| ID | Assertion | Function |
|---|---|---|
| T-30 | `isValidDeviceName("")`, `("Hall cam 2")`, `("Jo's plug")` true; `("<img>")`, `("a".repeat(31))`, `("café")` false | `isValidDeviceName` |
| T-31 | `firstMissingStep(CAM, [])` = 0; `(CAM, ["s1"])` = 1; `(CAM, ["s1","s2"])` = -1 (s3 optional) | `firstMissingStep` |
| T-32 | `validateFix(CAM, null, [], "")` → one error field `outcome-group`; `(CAM,"fixed",[],"<x>")` → fields `steps-group`, `device-name`; `(CAM,"later",[],"")` → [] | `validateFix` |
| T-33 | For every flagged device in `HOUSEHOLDS`: `riskFromAnomalies(d.seen.map(s => s.type)) === d.risk` (data consistency) | `riskFromAnomalies` |
| T-34 | `makeReference(() => 0)` = "HL-10000"; `makeReference(() => 0.99999)` matches `^HL-\d{5}$`; `isValidReference("HL-1234")` false | `makeReference`, `isValidReference` |
| T-35 | `householdSummary(H1, {})` = `{total:9, flagged:2, open:2, resolved:0}`; with `{cam1:{outcome:"fixed"}}` open 1 resolved 1; with `{cam1:{teachBack:{}}}` open 2 | `householdSummary`, `statusFromRecord` |
| T-36 | `checkTeachBack(CAM, null)` "missing"; `(CAM, CAM.teachBack.answer)` "right"; another option "wrong" | `checkTeachBack` |
| T-37 | `wantsSimulatedError("?simulate=error")` true; `("?simulate=other")`, `("")` false | `wantsSimulatedError` |
| T-38 | Data integrity: every flagged device has ≥1 `seen` with a known `type`, `explanation.what/why/other`, ≥1 required step, `teachBack` with 3 options and `answer` among them; all device ids unique | data.js |
| T-39 | `fill("Tick step {n}", {n: 2})` = "Tick step 2"; unknown key left as is | `fill` |

Target total: 39 tests, all passing; screenshot with date for portfolio 4.1.

---

## 10. Portfolio evidence hooks (do not fabricate)

- **Iteration before/after:** choose from round-1 evidence only. The build supports it with `APP.version` in the footer
  (F-26), all wording in `data.js` (cheap to change), and teach-back attempts stored (F-08) as a repeatable metric.
  Candidates *if* testers show them: jargon ("UPnP", "port") in spk2 steps blocks teach-back; explanation skipped;
  "this is expected" not noticed. Log in `CHANGELOG.md` v1.1 with Observed → Evidence → Severity → Change → Linked to → Next test.
- **Deferred issue (example, confirm with evidence):** "I'll do it later" does not remind anyone (sev 2, needs
  notifications, W-06), already in HANDOVER §5; alternative: screen reader reads the evidence table verbosely (F-06 AC3 is a partial mitigation).
- **Rejected feature:** W-01 live traffic capture (ADR-003), plus W-02/W-03 for the non-viable ideas table (portfolio 2.6).

---

## 11. Data additions to `data.js` (summary for the implementer)

`APP.version`, `APP.scope{simulated[],operational[],outOfScope[]}`, `APP.aboutDemoTitle`, `APP.scanStages[4]`,
`APP.scanStepMs`, `APP.recheckMs`, `APP.scanTitle` ("Checking {household}"), `APP.scanBadge` ("Simulated check"),
`APP.scanCancel`, `APP.scanErrorTitle`, `APP.scanErrorText`, `APP.scanRetry`, `APP.scanChooseOther`,
`APP.simulateErrorLabel`, `APP.simulateErrorHint`, `APP.simulateErrorOff`, `APP.resetNotice`, `APP.storageNotice`,
`APP.anomalyTypes{}`, `APP.seenSummary` ("{n} unusual things seen. Likely risk: {risk}."), `APP.teachBackTitle`
("Check your understanding"), `APP.teachBackButton`, `APP.teachBackRight`, `APP.teachBackWrong`,
`APP.teachBackReread`, `APP.errorChooseAnswer`, `APP.teachBackDone` ("You answered the check question correctly {when}"),
`APP.stepsProgress` ("{done} of {total} steps done"), `APP.extraStepsTitle`, `APP.recheckRunning`,
`APP.recheckError`, `APP.recheckAgain`, `APP.allResolvedTitle`, `APP.looksNormalTitle`, `APP.looksNormalText`,
`APP.scanTime` ("Checked {time} today · simulated check of sample data"), `APP.noscript` (mirror text, for tests).
Per flagged device: `seen[].type`, `teachBack{}`. No id changes.

---

## 12. Traceability

| Need | Requirement (story / brief) | Feature | Screen | Tests |
|---|---|---|---|---|
| N-1 see what needs attention | HL-01 | F-01, F-02, F-04, F-05 | index, network | T-01, T-02, T-03, T-04, T-14, T-21, T-35 |
| N-2 understand why | HL-02, teach-back ≥ 4/5 | F-06, F-07, F-08 | device | T-05, T-17, T-18, T-29, T-33, T-36 |
| N-3 know what to do / when done | HL-03 | F-09, F-10, F-11 | fix | T-06, T-07, T-11, T-19, T-31, T-32 |
| N-4 proof without calling support | HL-04 | F-12, F-13, F-14 | done, network | T-09, T-10, T-20, T-34 |
| N-5 accessible | HL-05, WCAG 2.2 AA (no claim) | F-22, focus rules in F-01/F-03/F-12 | all | T-02, T-09, T-13, T-15 + manual (the course checklist) |
| N-6 privacy of people | HL-06, ADR-003 | F-19, F-23, W-01, W-03 | privacy, fix | T-08, T-24, T-28, T-30 |
| N-7 dismiss false alarm | HL-07 | F-10 (expected) | fix, done | T-21, T-32 |
| N-8 trust + recover | Brief: error state, scope stated, sample data, no access | F-03, F-15, F-16, F-17, F-18, F-20 | all | T-12, T-15, T-16, T-22, T-23, T-25, T-26, T-27, T-37 |
| Sponsor request | HL-08 (rejected) | W-01 | – | – (portfolio 2.6, ADR-003) |
| Maintainability | Handover: edit `data.js` only | F-21, data integrity | tests | T-38, T-39 |

---

## 13. Build order (suggested small tasks)

1. data.js additions (section 11) + T-38 data integrity. 2. Extract pure functions (section 8) + T-30–T-39; run the 13 existing tests.
3. Fix page checklist change (F-09). 4. Scan flow + failure (F-02, F-03) with fast mode. 5. Teach-back (F-08).
6. Re-check + done additions (F-12, F-13). 7. Network additions (F-04 AC4–5). 8. Not-found variants, storage fallback, noscript, reset notice (F-15–F-18).
9. About panel, footer version, privacy page (F-19, F-20, F-26). 10. New acceptance tests T-14–T-29; CSS for new
components (`.notice-warning`, `.feedback-right/-wrong`, `#scan`, `progress`) using existing tokens; manual course checklist at 320 px and keyboard.

---

## Implementation notes / deviations (v1.0 build, 21 Dec 2026)

All features F-01 to F-26 are built except **F-24 (filter, Could)**, which was not built: no test evidence yet that long
lists are a problem. F-25 (Check again) is built. All 39 tests (T-01 to T-39) pass in headless Chrome.

| Item | Spec says | Built | Why |
|---|---|---|---|
| F-06 AC2 / T-29 | label at the start of each row; T-29 checks the "first cell" | The anomaly label starts the **"What happened"** cell (`Unusual upload: Sent 2.1 GB…`), as in the §5.3 mockup; T-29 checks that cell | Keeps the When / What happened / Usual table from the design spec; a fourth column would not fit at 320 px |
| F-09 AC2 | counter text "1 of 2 steps done" | "1 of 2 required steps ticked" (`APP.stepsProgress`) | Design spec §4.8 wording; it says the optional tips are not counted |
| F-15 AC1 | footer link `#reset` | `<button id="reset" class="link-button">` | Design spec §3.4 (an action, not navigation); same id and handler, goes to `index.html?reset=1` |
| F-16 | done page renders from URL params when storage is unavailable | Done page uses the URL params whenever **no saved record** exists (and only if `outcome`/`ref` are valid); nothing is saved from them | Simpler and testable; values are allow-listed so it cannot inject anything (ADR-004) |
| F-18 AC1 | `notice notice-warning` | `notice notice-warn notice-warning` | Design spec names the class `.notice-warn`; both are present |
| F-13 | re-check runs on every visit | Runs once per saved fix; later visits show the stored result (`recheckedAt`), unless `simulate=error` | Avoids a fake wait on every revisit |
| §4.6 | `steps: ["s1","s2"]` | unchanged; a new fix also resets `recheckedAt` to `null` and keeps any `teachBack` | So a re-fix gets a fresh re-check |
| T-16 | check toggle unticked "after retry" | checked synchronously right after pressing *Try again*, before the page moves to the device list | The page navigates away when the retry succeeds |
| T-14 | `HL_TEST.fastScan=false`, `scanStepMs=150` | as specified; restored in `finally` | – |
| Teach-back wording | placeholder | marked `// PLACEHOLDER: replace with real interview wording` in `data.js` for each device | Ground rule 7 |

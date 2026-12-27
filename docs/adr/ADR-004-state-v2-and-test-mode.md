# ADR-004 Versioned browser state, URL fallback and a test-mode timing hook

**Status:** Accepted, December 2026 (v1.0)

**Context:** v1.0 adds a simulated check with timed stages, a teach-back answer saved before any fix, a simulated re-check,
and a notice when the browser blocks storage. The v0.1 state (`{ devices }` in `localStorage`) had no version and no
place for scan times or teach-back attempts. The in-browser tests read the page about 50 ms after load and the runner's
`click()` waits at most 800 ms, so real waits (2.4 s scan, 1.2 s re-check) would break them. There is no backend.

**Options:** keep the v0.1 shape and add fields ad hoc · a versioned state object read through one tolerant loader ·
sessionStorage/cookies · real waits in tests

**Decision:**
1. One state object under the same key `m40707-homelens`: `{ version: 2, scans: {}, devices: {} }`. `loadState()` accepts
   v0.1 records and anything malformed without throwing. A record with only `teachBack` (no `outcome`) still counts as
   "needs attention" (`statusFromRecord`).
2. `saveState()` returns `true/false`. When storage is blocked, the fix page sends the result in the done-page URL
   (`outcome`, `ref`, the ticked steps and, for a step the user cannot do, the step and the reason; never the device name), and the done page accepts it only if `outcome` is a known value and
   `ref` matches `^HL-\d{5}$` (`parseFallbackResult`).
3. Timing is read through `scanDelay()` / `recheckDelay()`: 0 ms when the URL has `fast=1` or the test page sets
   `window.HL_TEST.fastScan` (read through `window.parent` inside `try`), otherwise `APP.scanStepMs` / `APP.recheckMs`.
4. Behaviour rules live in top-level pure functions (`validateFix`, `riskFromAnomalies`, `householdSummary`, …) that the
   test page calls through the app frame.

**Consequences:**
+ Old saved results keep working; the schema is documented in one place (FUNCTIONAL_SPEC §4.6).
+ Tests stay fast and deterministic; T-14 still observes the real progress UI by setting a 150 ms step.
+ The journey still finishes in a private window, with an honest notice.
− The test hook is visible in `app.js` (harmless: it only shortens simulated waits).
− A done page could be opened with hand-written `outcome`/`ref` when nothing was saved. It showed only allow-listed values
  and saved nothing, but it looked like a real result.

**Amended in v1.2 (21 December 2026):** the result in the link is read only when storage is blocked. `loadState()` now also checks
every saved field (`cleanRecord`), because damaged data could break the list.
**Amended in v1.3 (23 December 2026):** a fourth outcome, `blocked`, stores a `reason` (person, router or setting). A saved `blocked` without a known reason is ignored.

**Amended in v1.4 (23 December 2026):** a `blocked` record also stores `blockedStep`. A record from v1.3 without it is ignored, so the user is asked again.

**Amended in v1.6 (24 December 2026):** with storage blocked, the result travels after the `#` of the address instead of the `?`. A browser does not send that part, so the company that hosts the site cannot see it.

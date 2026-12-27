> **History (v1.0).** v1.2 changed some wording and behaviour described here: "Marked safe" is now "Steps done", "Reminder kept/set" is now "Not fixed yet", a result in the link counts only when storage is blocked, and saved ticks are restored. `CHANGELOG.md` and the code are current.

> **Superseded for visuals by `DESIGN.md` (v1.1 redesign, 21 Dec 2026).** Colours, shapes and component looks below are the v1.0 history. Constraints (section 0), accessibility rules and microcopy still apply.

# HomeLens · Design specification (v1.0)

*Audience: the developer implementing v1.0 of the HomeLens MVP (M40707 ASS1).
Scope: visual design, layout, components, page wireframes, accessibility and microcopy.
Functional behaviour (validation rules, state, data) is already in `app.js` / `data.js` and is not redesigned here.*

Status of this document: **normative**. "MUST" = required for v1.0, "SHOULD" = do it unless there is a written reason, "MAY" = optional.

---

## 0. Hard constraints (read first)

| Constraint | Consequence for design |
|---|---|
| Static HTML/CSS/JS, no frameworks, no CDN, no web fonts | System font stack only. Icons are **inline SVG** (no icon font, no image requests needed). |
| Works from `file://` and GitHub Pages | Relative links only. No `fetch()`. No ES modules. |
| CSP in every page: `style-src 'self'`, `script-src 'self'` | **No `style="…"` attributes and no `<style>` blocks** in app pages (they are blocked). All styling in `styles.css`. SVG presentation attributes (`fill`, `stroke`, `viewBox`) are fine. JS may toggle classes; do not set `element.style`. |
| `tests.html` reads the DOM ~50 ms after load | **No artificial delays** before content appears. Keep every id/class the tests use (see §0.1). |
| Marker completes the journey on phone and desktop | Mobile-first; one breakpoint at 48rem plus one at 64rem for the widest layout. |
| WCAG 2.2 AA is assessed | Every token pair below has a verified contrast ratio. |

### 0.1 Hooks the tests depend on (MUST NOT rename or remove)

`#page-title`, `#error-summary` (must receive focus), `input[name=household]`, `#household-<id>`,
`#attention-count`, `#flagged .device`, `#flagged .tag-attention`, `#flagged .tag-fixed`, `#all-clear`,
`#seen tbody tr` (the evidence must stay a real `<table>` with `<tbody>`), `#page-title` text on device.html must equal the device name exactly (no tag or icon text inside the h1), `#ai-label`, `#step-<id>`,
`#outcome-fixed`, `#device-name`, `#cancel`, `#done-title` (must receive focus), `#reference`,
`button[type=submit]`. Text produced from `APP.*` keys in `data.js` must keep the same keys.

### 0.2 Keep / change summary

**Keep** (already good): GOV.UK-style error summary + inline errors; status as words not colour; `textContent`-only rendering; skip link; focus moved to result heading; `--tap: 48px`; brand blue `#1d4f91`; amber + ink double focus ring; `.table-wrap`; "Simulated AI" label; the reduced-motion rule; one-thing-per-page flow; `data.js` as the single source of wording.

**Change:**
1. Tokens: consolidate the two `:root` blocks into one, add the full scale below (spacing, type, radii, shadows, status `*-bg`/`*-border`, info and "simulated" accent).
2. Header: nav is currently `display:none` on phones, so "Privacy" and "Help" are only reachable from the footer. Show a compact nav on phones (§3.2). Add a "Sample data" pill to the header.
3. Add the **journey progress indicator** (Find → Check → Act → Confirm) on network, device, fix and done pages.
4. Device cards get an **icon**, a **risk meter** (text + bars) and a clear call to action line.
5. Evidence table becomes a **stacked list below 40rem** (still a `<table>` in the DOM), and gets a visible caption and a one-sentence summary above it.
6. AI explanation becomes a dedicated **"Simulated AI" panel** with its own accent, icon and disclosure line.
7. Fix steps become a numbered **checklist card** with a live "x of y steps ticked" counter.
8. Done page: larger success state with icon, reference "copy" affordance (text, no clipboard requirement), and household progress bar.
9. Footer: two lines, clearer "simulated" notice, fictional-organisation notice, Reset as a `<button>` styled as a link.
10. `tests.html` (§6.7): restyle with its own inline `<style>` (it has no CSP), use brand tokens, fix button colour (`#0f6b73` is off-brand).

---

## 1. Design principles and tone

1. **Calm, not alarming.** Security apps often shout. HomeLens speaks like a helpful neighbour who knows about Wi-Fi. Red is reserved for *errors you must correct* and for *High* risk only. Never use all-caps, exclamation marks, flashing, sirens, skulls, or the word "hacked".
2. **Devices, not people.** Every screen talks about *the device* ("Hallway camera sent…"), never about a person's behaviour. No browsing history, no names beyond the user's own optional device label.
3. **One question per page.** Each page has one primary action. Secondary actions are visually quieter (secondary/ghost buttons, links).
4. **Plain English first, detail on demand.** Lead with a one-sentence summary; technical names (`IPCam-3A1F`, "UPnP") appear second, in muted text, with an explanation.
5. **Honest about simulation.** Anything simulated (traffic, detection, AI, re-check) is labelled where it appears, not only in the footer.
6. **Proof of completion.** The journey ends with a status in words, a reference and "what happens next".
7. **Trustworthy visual language.** Brand blue, generous white space, rounded-but-not-playful cards, consistent iconography, no stock imagery, no dark patterns (no pre-ticked boxes, no "Are you sure you want to stay unsafe?").

Voice: second person ("your devices"), active, short sentences (≤ 20 words), UK English (`en-GB`, "organisation", "colour"), reading age ~9–11.

---

## 2. Design tokens

Replace sections 1 and the second `:root` in `styles.css` with **one** `:root` block. Names below are final; existing names (`--brand`, `--ink`, `--muted`, `--line`, `--bg`, `--card`, `--ok`, `--ok-bg`, `--warn`, `--warn-bg`, `--danger`, `--danger-bg`, `--focus`, `--radius`, `--space`, `--tap`, `--font`) are kept so current rules still work.

### 2.1 Colour

```css
:root {
  color-scheme: light;

  /* Brand */
  --brand:        #1d4f91;  /* links, primary button, header bg */
  --brand-dark:   #143a6b;  /* hover/active of brand */
  --brand-tint:   #eaf1fb;  /* selected option bg, progress current bg */
  --on-brand:     #ffffff;  /* text on --brand / --brand-dark */
  --on-brand-muted: #cdd9ea;/* secondary text in header */

  /* Neutrals */
  --ink:          #1d2433;  /* body text */
  --muted:        #535c6b;  /* secondary text, hints, captions */
  --border-strong:#6b7484;  /* input borders, inactive step circles (non-text ≥3:1) */
  --line:         #d5dae2;  /* decorative dividers, card borders (decorative only) */
  --bg:           #f3f5f8;  /* page background */
  --card:         #ffffff;  /* surfaces */
  --skeleton:     #e2e6ec;  /* loading placeholder blocks */

  /* Status: text colour / background / border */
  --ok:        #1f6b38;  --ok-bg:     #e8f5ec;  --ok-border:     #1f6b38;
  --warn:      #8a4b00;  --warn-bg:   #fff4e0;  --warn-border:   #8a4b00;
  --danger:    #b3261e;  --danger-bg: #fbeaea;  --danger-border: #b3261e;
  --info:      #0b5c7a;  --info-bg:   #e6f3f8;  --info-border:   #0b5c7a;

  /* Simulated AI accent (distinct from status colours on purpose) */
  --sim:       #5c4a9e;  --sim-bg:    #f1eefa;  --sim-border:    #5c4a9e;

  /* Focus */
  --focus:       #ffbf47;  /* amber ring */
  --focus-inner: #1d2433;  /* ink halo so the ring shows on white and on amber */
}
```

**Verified contrast (WCAG 2.x relative luminance, computed for this spec):**

| Foreground | Background | Ratio | Use | AA |
|---|---|---|---|---|
| `--ink` #1d2433 | `--card` #ffffff | 15.53:1 | body text | ✓ text |
| `--ink` | `--bg` #f3f5f8 | 14.22:1 | body text on page | ✓ |
| `--ink` | `--warn-bg` #fff4e0 | 14.25:1 | text in warning panel | ✓ |
| `--ink` | `--info-bg` #e6f3f8 | 13.71:1 | text in info notice | ✓ |
| `--muted` #535c6b | `--card` | 6.75:1 | hints | ✓ |
| `--muted` | `--bg` | 6.18:1 | footer | ✓ |
| `--muted` | `--ok-bg` / `--warn-bg` / `--info-bg` / `--brand-tint` | 6.01 / 6.19 / 5.96 / 5.94 | hints inside panels | ✓ |
| `--brand` #1d4f91 | `--card` | 8.14:1 | links | ✓ |
| `--brand` | `--bg` | 7.45:1 | links on page bg | ✓ |
| `--brand` | `--brand-tint` #eaf1fb | 7.16:1 | current step label | ✓ |
| `--on-brand` #fff | `--brand` | 8.14:1 | header, primary button | ✓ |
| `--on-brand` | `--brand-dark` #143a6b | 11.37:1 | button hover | ✓ |
| `--on-brand-muted` #cdd9ea | `--brand` | 5.70:1 | "by Brightline Broadband" | ✓ |
| `--ok` #1f6b38 | `--ok-bg` #e8f5ec | 5.81:1 | "Marked safe" tag | ✓ |
| `--ok` | `--card` | 6.52:1 | success heading | ✓ |
| `--on-brand` | `--ok` | 6.52:1 | completed step number | ✓ |
| `--warn` #8a4b00 | `--warn-bg` #fff4e0 | 6.24:1 | "Needs attention" tag | ✓ |
| `--warn` | `--card` | 6.80:1 | warning text | ✓ |
| `--danger` #b3261e | `--danger-bg` #fbeaea | 5.62:1 | High risk tag | ✓ |
| `--danger` | `--card` | 6.54:1 | error messages | ✓ |
| `--info` #0b5c7a | `--info-bg` | 6.56:1 | sample notice, Low risk | ✓ |
| `--sim` #5c4a9e | `--sim-bg` #f1eefa | 6.27:1 | "Simulated AI" label | ✓ |
| `--sim` | `--card` | 7.17:1 | AI panel heading | ✓ |
| `--border-strong` #6b7484 | `--card` / `--bg` | 4.71 / 4.31 | input & control borders | ✓ non-text 3:1 |
| `--focus` #ffbf47 | `--focus-inner` #1d2433 | 9.46:1 | focus ring vs halo | ✓ |
| `--focus` | `--brand` | 4.96:1 | focus ring inside header | ✓ non-text |
| `--line` #d5dae2 | `--card` | 1.40:1 | **decorative only** — never the only boundary of a control | n/a |
| `--skeleton` #e2e6ec | `--card` | 1.25:1 | decorative placeholder | n/a |

Rule: status colour is **always** paired with a word and an icon/shape. `--line` must never be the sole visible edge of an interactive control (inputs use `--border-strong` or `--ink`).

### 2.2 Dark mode

**Not included in v1.0.** Rationale: doubles the contrast and screenshot test surface for a 3-week MVP; the brief assesses one complete journey. Set `color-scheme: light` (above) and `<meta name="color-scheme" content="light">` in every page so browsers do not auto-darken form controls inconsistently. Log as "Later" in HANDOVER §6. Do not ship partial `prefers-color-scheme` rules.

### 2.3 Typography

```css
:root {
  --font: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;

  /* Type scale (rem, 1rem = 16px; ratio ~1.2 mobile) */
  --fs-xs:   0.8125rem; /* 13px – tags, badges only (bold) */
  --fs-sm:   0.875rem;  /* 14px – footer, captions, table meta */
  --fs-base: 1rem;      /* 16px – body, inputs (never smaller: avoids iOS zoom) */
  --fs-md:   1.125rem;  /* 18px – lead text, card titles */
  --fs-lg:   1.25rem;   /* 20px – h2 */
  --fs-xl:   1.625rem;  /* 26px – h1 mobile */
  --fs-2xl:  2rem;      /* 32px – h1 ≥48rem, done-page title */
  --fs-ref:  1.5rem;    /* 24px – reference number (mono) */

  --lh-tight: 1.2;   /* headings */
  --lh-base:  1.5;   /* body (WCAG 1.4.12 friendly) */
  --fw-regular: 400; --fw-medium: 500; --fw-semibold: 600; --fw-bold: 700;
}
```

| Element | Size | Weight | Line-height | Colour | Margin |
|---|---|---|---|---|---|
| `h1` | `--fs-xl` → `--fs-2xl` ≥48rem | 700 | tight | `--ink` | 0 0 `--space-4` |
| `h2` | `--fs-lg` | 650 (fallback 600) | tight | `--ink` | `--space-6` 0 `--space-2` (0 when first in card) |
| `h3` | `--fs-md` (in cards) / `--fs-base` (in AI panel) | 600 | tight | `--ink` | `--space-4` 0 `--space-1` |
| `.lead` | `--fs-md` | 400 | base | `--ink` | |
| body / `p` | `--fs-base` | 400 | base | `--ink` | 0 0 `--space-4` |
| `.hint` | `--fs-base` (keep 16px, not .95) | 400 | base | `--muted` | |
| `.tag` | `--fs-xs` | 700 | 1.3 | status | |
| `.reference` | `--fs-ref` mono | 700 | tight, `letter-spacing: .05em` | `--ink` | |

Line length: max `68ch` for text blocks (`.prose { max-width: 68ch; }`). No text in images. No justified text. Text must survive WCAG 1.4.12 spacing overrides (no fixed heights on text containers).

### 2.4 Spacing, radii, shadows, sizes

```css
:root {
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px; --space-12: 48px;
  --space: var(--space-4);            /* legacy alias */

  --radius-sm: 6px;   /* badges, inputs inner */
  --radius:    12px;  /* cards, panels (legacy name kept) */
  --radius-btn:10px;
  --radius-pill: 999px;

  --shadow-1: 0 1px 2px rgba(29,36,51,.08);                       /* resting card */
  --shadow-2: 0 2px 4px rgba(29,36,51,.08), 0 6px 16px rgba(29,36,51,.08); /* hovered card link */

  --tap: 48px;          /* min target height for buttons, links in lists, radios/checkbox rows */
  --tap-min: 24px;      /* absolute floor (WCAG 2.5.8) e.g. inline footer links get padding */
  --icon: 24px;         /* default icon box */
  --container: 64rem;   /* 1024px max content width */
  --measure: 68ch;
}
```

Shadows are decoration only; card edges are also defined by `--line` border plus background contrast with `--bg`.

### 2.5 Breakpoints

| Name | Query | What changes |
|---|---|---|
| base | < 40rem (640px) | single column, evidence table stacks, full-width buttons, compact header |
| `sm` | `min-width: 40rem` | evidence shows as a normal table; actions may sit inline |
| `md` | `min-width: 48rem` (768px) | two-column page (main + aside), device grid 2-up, full nav, h1 32px |
| `lg` | `min-width: 64rem` (1024px) | wider gutters, progress indicator shows step descriptions |

Use `rem` breakpoints so they respond to zoom. Content must reflow at 320 CSS px with no horizontal page scroll (WCAG 1.4.10); only `.table-wrap` may scroll internally, and only as a last resort.

### 2.6 Focus ring

```css
:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
  box-shadow: 0 0 0 6px var(--focus-inner);   /* halo outside the amber */
}
.site-header :focus-visible { box-shadow: 0 0 0 6px var(--focus-inner); } /* same; visible on brand */
[tabindex="-1"]:focus { outline: none; box-shadow: none; }  /* programmatic heading focus */
#error-summary:focus { outline: 3px solid var(--focus); outline-offset: 2px; } /* summary keeps a ring */
```
Focus must never be hidden behind sticky elements (WCAG 2.4.11): the header is **not sticky**.

### 2.7 Motion

`--dur-fast: 120ms; --dur: 200ms; --ease: cubic-bezier(.2,.0,.2,1);` Only `background-color`, `border-color`, `box-shadow`, `transform: translateY(-1px)` on hover, and the skeleton shimmer. All disabled under `prefers-reduced-motion: reduce` (keep the existing rule).

---

## 3. Layout

### 3.1 Grid

- Mobile (base): `.page { max-width: var(--container); margin: 0 auto; padding: var(--space-5) var(--space-4) var(--space-12); }`, single column, aside below main.
- `md`: `.page { display: grid; grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr); gap: var(--space-8); }` (keep). Main first in DOM and visually.
- `lg`: padding inline `var(--space-6)`; gap `var(--space-10)`.
- Device list `.list`: base 1 column; `md` 2 columns, gap `--space-3`.
- Privacy and done pages MAY use `.page--single` (no aside column, main max `48rem`, centred) for focus. If used, the "Need help?" card moves under main.

### 3.2 Header

```
Mobile (<48rem)
┌──────────────────────────────────────────┐ bg --brand
│ [HL] HomeLens            [Sample data]   │ row 1
│      by Brightline Broadband             │
│ New check · Privacy · Help               │ row 2 (compact nav, 48px tall links)
└──────────────────────────────────────────┘
Desktop (≥48rem)
┌──────────────────────────────────────────────────────────────────────┐
│ [HL] HomeLens  by Brightline Broadband  [Sample data]   New check  Privacy  Help │
└──────────────────────────────────────────────────────────────────────┘
```
- Logo: 32×32 rounded square (`--radius-sm`), `rgba(255,255,255,.18)` fill, white "HL" 13px bold, OR the shield-lens SVG in §4.12. `aria-hidden="true"`.
- `.site-name` link: white, 18px, 700, no underline; text "HomeLens". Underline on hover/focus.
- Sub-brand: `<span class="org">by Brightline Broadband</span>` `--on-brand-muted`, `--fs-sm`. On phones it wraps under the name.
- "Sample data" pill: `<span class="pill-sample">Sample data</span>`: white text, 1px solid `rgba(255,255,255,.7)` border, `--radius-pill`, `--fs-xs` 700, padding 2px 10px. Not interactive.
- Nav: `<nav aria-label="Main">`. **Show on all sizes.** Mobile: second row, `display:flex; gap: var(--space-5)`, links `min-height: var(--tap)`, `display:inline-flex; align-items:center`, white, underlined. Current page `aria-current="page"` → `font-weight:700; text-decoration-thickness:3px`. No hamburger (3 links fit at 320px: "New check" "Privacy" "Help" ≈ 230px).
- Header is static (not sticky).

### 3.3 Journey progress indicator

Shown on `network` (Find), `device` (Check), `fix` (Act), `done` (Confirm). Not on index, privacy, not-found states.

Markup (static in each HTML page; set the current step in HTML, not JS):
```html
<nav class="progress" aria-label="Your progress">
  <ol>
    <li class="is-done"><span class="progress-num" aria-hidden="true">✓</span>
        <span class="progress-label">Find<span class="visually-hidden"> (done)</span></span></li>
    <li class="is-current" aria-current="step"><span class="progress-num" aria-hidden="true">2</span>
        <span class="progress-label">Check</span></li>
    <li><span class="progress-num" aria-hidden="true">3</span><span class="progress-label">Act</span></li>
    <li><span class="progress-num" aria-hidden="true">4</span><span class="progress-label">Confirm</span></li>
  </ol>
</nav>
```
- Placed **inside `<main>`**, directly above the back link / `h1` (so the skip link lands before it; it is short).
- Visual: 4 equal columns (`display:grid; grid-template-columns: repeat(4,1fr)`), each a 28px circle + label underneath (mobile) or beside (`lg`). A 2px connector line between circles (`::before`, `--line`, decorative).
  - Upcoming: circle white, 2px `--border-strong` border, number `--muted`; label `--muted`.
  - Current: circle `--brand` fill, white number; label `--brand` 700; cell bg `--brand-tint`, `--radius-sm`.
  - Done: circle `--ok` fill, white ✓ (SVG check, `aria-hidden`); label `--ink`; connector `--ok`.
- State is conveyed by text ("(done)", `aria-current="step"`) and shape (✓ vs number), not colour alone.
- Not links (avoid users jumping into steps without context). On `lg` add a muted description under each label: "See devices", "Understand it", "Fix it", "Get proof".
- On done page: Find, Check, Act are `is-done`; Confirm is `is-current`, for every outcome (including "later"; the panel text explains the device still needs attention).

### 3.4 Footer

```
──────────────────────────────────────────── (1px --line top border)
ⓘ Simulated demo. Nothing on your network is scanned, no real traffic
  is read and the "AI" explanations are written in advance.
Brightline Broadband is a fictional company · Student MVP for M40707
Privacy · Accessibility (anchor on privacy page) · [Reset the demo]
```
- `<footer class="site-footer">`, `--fs-sm`, `--muted`, max `--container`, padding `--space-8 --space-4 --space-10`.
- Notice line has an info icon (16px, `aria-hidden`), `--ink` 600 for "Simulated demo."
- Links: underlined, each with `padding-block: 12px` so targets ≥ 24px (WCAG 2.5.8) — prefer `min-height: var(--tap)` with `inline-flex`.
- **Reset the demo**: change from `<a href="#">` to `<button type="button" id="reset" class="link-button">` (it is an action, not navigation). Style as a link (brand colour, underline, no background, `min-height: var(--tap)`). Keep `id="reset"`; update the `app.js` handler selector unchanged (same id). After reset, navigate to `index.html` (existing behaviour).

---

## 4. Components

### 4.1 Buttons

Base `.button`: `display:inline-flex; align-items:center; justify-content:center; gap: var(--space-2); min-height: var(--tap); padding: 12px 20px; border-radius: var(--radius-btn); font: inherit; font-weight: 650; text-decoration: none; cursor: pointer; border: 2px solid transparent;` Full-width below 40rem; `width:auto` from 40rem.

| Variant | Rest | Hover | Active | Focus | Disabled |
|---|---|---|---|---|---|
| `.button-primary` | bg `--brand`, text white | bg `--brand-dark` | bg `--brand-dark`, `transform: translateY(1px)` | §2.6 ring | **Do not disable** buttons; validate on submit instead |
| `.button-secondary` | bg `--card`, text `--brand`, border `--brand` | bg `--brand-tint` | bg `--brand-tint` | ring | – |
| `.button-ghost` | transparent, text `--brand`, underline | bg `--brand-tint`, no underline change | – | ring | – |
| `.button-danger` | **remove from use** (no destructive actions in v1.0). Keep CSS only if referenced. |

Rules: one primary per view. Button labels are verbs ("Check this network", "See how to fix it", "Save what I did"). Icons inside buttons are `aria-hidden`. Links styled as buttons stay `<a>` when they navigate; `<button>` when they submit or act. `.actions` is a flex column (gap `--space-3`) on mobile; from 40rem a row with primary first (left), secondary after.

### 4.2 Cards

`.card`: bg `--card`, 1px `--line` border, `--radius`, padding `--space-4` (`--space-5` ≥48rem), `--shadow-1`, margin-bottom `--space-3`. Headings inside start with `margin-top:0`.

`.card-link` (whole card is one link): `display:block; color:inherit; text-decoration:none;` hover → border `--brand`, `--shadow-2`. The visible title inside stays underlined `--brand` so it reads as a link. Only **one** link per card; no nested interactive elements.

### 4.3 Device card (`network.html`, `#flagged .device`)

```
┌──────────────────────────────────────────┐
│ ┌────┐  [▲ Needs attention]              │  icon 40px tile + status tag
│ │ 📷 │  Hallway camera                    │  h3, link styled (underlined brand)
│ └────┘  Camera · Hallway                  │  hint
│         Likely risk: Medium  ▮▮▯          │  risk text + 3-bar meter
│         See what happened  →              │  CTA line (decorative arrow)
└──────────────────────────────────────────┘
```
- Element: `<a class="card card-link device" href="device.html?id=…">` (keep classes). Inner layout: `display:grid; grid-template-columns: 40px 1fr; gap: var(--space-3)`.
- Icon tile: 40×40, `--radius-sm`, bg `--bg`, icon 24px stroke `--ink`. `aria-hidden="true"`.
- Status tag first in the DOM order? **Change:** put the `h3` first in DOM for screen-reader scanning, tag positioned visually above with `order:-1` inside a flex column. Accessible name of the link = full text content; keep it concise.
- Risk meter: `<span class="risk">Likely risk: <strong>Medium</strong></span>` + `<span class="meter meter-medium" aria-hidden="true"><i></i><i></i><i></i></span>`: three 6×14px bars, gap 2px; filled bars use risk colour (High: 3 bars `--danger`; Medium: 2 bars `--warn`; Low: 1 bar `--info`), empty bars `--line` with 1px `--border-strong` outline. Text always present.
- Fixed/expected devices (after the user acts): tag `.tag-fixed`/`.tag-expected`, no risk line, CTA text "See details", card bg stays white, icon tile bg `--ok-bg`.
- "Looks normal" devices stay in the `<details>` list (§6.2), not as cards.

### 4.4 Status tag / badge

`.tag`: `display:inline-flex; align-items:center; gap: 6px; font-size: var(--fs-xs); font-weight:700; padding: 2px 10px 2px 8px; border-radius: var(--radius-pill); border:1px solid;` + 12px icon (`aria-hidden`).

| Class | Text (`APP.status`) | Colours | Icon |
|---|---|---|---|
| `.tag-attention` | Needs attention | `--warn` on `--warn-bg`, border `--warn-border` | triangle-alert |
| `.tag-later` | Reminder set | same as attention | clock |
| `.tag-fixed` | Marked safe | `--ok` on `--ok-bg` | check-circle |
| `.tag-expected` | Expected | `--ok` on `--ok-bg` | check |
| `.tag-ok` | Looks normal | `--ok` on `--ok-bg` | check |
| `.tag-risk-high` | High risk | `--danger` on `--danger-bg` | triangle-alert |
| `.tag-risk-medium` | Medium risk | `--warn` on `--warn-bg` | triangle |
| `.tag-risk-low` | Low risk | `--info` on `--info-bg` | info |

`.badge` (the "Simulated AI" label) — see §4.7.

### 4.5 Inline SVG icons

All icons: `<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">`. Colour follows text via `currentColor`. Build in JS with `document.createElementNS("http://www.w3.org/2000/svg", …)` (no `innerHTML`), from a small `ICONS` map in `app.js` keyed by device `type` in `data.js`. Unknown type → `device` icon.

| Key | Path data (24×24, stroke) |
|---|---|
| camera | `M3 7h3l2-2h8l2 2h3v12H3z` + `<circle cx="12" cy="13" r="4"/>` |
| tv (Smart TV) | `<rect x="3" y="5" width="18" height="12" rx="2"/>` + `M8 21h8M12 17v4` |
| speaker | `<rect x="6" y="2" width="12" height="20" rx="3"/>` + `<circle cx="12" cy="14" r="3"/>` + `<circle cx="12" cy="6.5" r="1"/>` |
| plug (Smart plug) | `M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4` |
| phone | `<rect x="7" y="2" width="10" height="20" rx="2"/>` + `M11 18h2` |
| laptop | `M4 5h16v10H4zM2 19h20` |
| tablet | `<rect x="4" y="2" width="16" height="20" rx="2"/>` + `M11 18h2` |
| console | `M6 9h12a4 4 0 0 1 0 8l-2-2H8l-2 2a4 4 0 0 1 0-8zM8 11v3M6.5 12.5h3M15 12h.01M17 14h.01` |
| printer | `M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z` |
| doorbell / thermostat / lights / watch | `<circle cx="12" cy="12" r="9"/>` + `M12 7v5l3 3` (generic "device") |
| check | `M5 12l5 5L20 7` |
| check-circle | `<circle cx="12" cy="12" r="9"/>` + `M8 12l3 3 5-6` |
| triangle-alert | `M12 3l10 18H2zM12 10v4M12 17h.01` |
| info | `<circle cx="12" cy="12" r="9"/>` + `M12 11v5M12 8h.01` |
| clock | `<circle cx="12" cy="12" r="9"/>` + `M12 7v5l3 2` |
| sparkle (AI) | `M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z` + `M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z` |
| shield (logo) | `M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z` + `<circle cx="12" cy="11" r="3"/>` |
| arrow-right | `M5 12h14M13 6l6 6-6 6` |
| arrow-left | `M19 12H5M11 6l-6 6 6 6` |

Icons are never the only carrier of meaning; every icon sits next to text.

### 4.6 Traffic log ("What HomeLens saw", `#seen`)

Structure (keep table semantics, add visible caption and summary):
```html
<section class="card" id="seen" aria-labelledby="seen-title">
  <h2 id="seen-title">What HomeLens saw <span class="tag tag-sim">Sample data</span></h2>
  <p class="lead-sm">In short: it sent much more data than usual, at night, to a new server.</p>  <!-- optional APP/device field -->
  <div class="table-wrap">
    <table class="log">
      <caption class="visually-hidden">Unusual activity for Hallway camera, compared with what is usual</caption>
      <thead><tr><th scope="col">When</th><th scope="col">What happened</th><th scope="col">Usual for this device</th></tr></thead>
      <tbody><tr><td data-label="When">03:12</td><td data-label="What happened">…</td><td data-label="Usual">…</td></tr></tbody>
    </table>
  </div>
</section>
```
- **≥ 40rem (table):** header row `--muted` 600 `--fs-sm`, bottom border 2px `--line`; cells padding `12px 8px`, `vertical-align:top`; "When" column `--font-mono`, `white-space:nowrap`, width 5.5rem; "Usual" column `--muted`. Zebra not needed. Row hover none (not interactive).
- **< 40rem (stacked list):** each `tr` becomes a mini card: `display:block; border:1px solid var(--line); border-radius: var(--radius-sm); padding: var(--space-3); margin-bottom: var(--space-2)`. `thead` visually hidden (use `.visually-hidden` technique, not `display:none`). Each `td` `display:grid; grid-template-columns: 6.5rem 1fr; gap: var(--space-2)` with `td::before { content: attr(data-label); color: var(--muted); font-weight:600; }`.
- Because `display:block` on table parts drops table semantics in some browsers, JS MUST add ARIA roles when building the table: `table role="table"`, `thead/tbody role="rowgroup"`, `tr role="row"`, `th role="columnheader"`, `td role="cell"`. Tests still find `#seen tbody tr`.
- The "What happened" cell text is `--ink` 600; the "Usual" cell keeps the comparison visible next to it (colour not used to mark "unusual").
- Sample-data tag `.tag-sim`: `--info` on `--info-bg` (or `--sim` palette if it is AI-related; here use info).

### 4.7 Simulated AI explanation panel (`#explanation`)

```
┌─ 4px left border --sim ──────────────────────────────┐ bg --sim-bg
│ ✦ Explanation                    [Simulated AI]       │ h2 + badge (#ai-label)
│ Written in advance for this sample. A real AI could   │ --fs-sm --muted
│ be wrong; this text was checked against NCSC advice.  │
│ ─────────────────────────────────────────────────    │
│ Likely risk: [▲ Medium risk]                           │
│ In one sentence: …                                     │ (optional summary, first)
│ What happened                                          │ h3
│ …                                                      │
│ Why it matters                                         │ h3
│ …                                                      │
│ What else it could be                                  │ h3
│ …                                                      │
└──────────────────────────────────────────────────────┘
```
- `<section class="card explanation ai-panel" id="explanation" aria-labelledby="explanation-title">` (replace `aria-label` with `aria-labelledby` pointing at the visible h2).
- Panel: bg `--sim-bg`, border 1px `--sim-border` at 40% (`rgba(92,74,158,.4)`), plus `border-left: 4px solid var(--sim)`.
- h2: `--sim` colour with sparkle icon (aria-hidden). Text from `APP.explanationTitle`.
- Badge `#ai-label.badge`: `--sim` text on `--card`, 1px dashed `--sim` border, `--radius-sm`, `--fs-xs` 700, padding 2px 8px. Text **must** contain "Simulated AI" (from `APP.explanationLabel`). `tests.js` only checks `#ai-label` matches `/simulated/i`, so the visible badge MAY be shortened to "Simulated AI" with "written in advance for this sample" moved into the disclosure line below.
- Disclosure line: `<p class="ai-disclosure">` `--fs-sm`, `--muted`.
- Risk: use `.tag-risk-*` tag after "Likely risk:" text.
- h3s `--fs-base`, 700, `--ink`. Paragraphs max `--measure`.
- No typing animation, no fake "thinking" spinner (would be dishonest and fails reduced-motion expectations).

### 4.8 Fix-steps checklist (`fix.html`)

```
┌──────────────────────────────────────────┐
│ Steps to make this device safer          │ legend (h2 style)
│ Tick each step when you have done it.    │ hint
│ 1 of 2 required steps ticked             │ live counter (role="status")
│ ┌──────────────────────────────────────┐ │
│ │ [☐]  Step 1                           │ │ row ≥48px, whole row clickable via label
│ │      Change the camera's password…    │ │
│ ├──────────────────────────────────────┤ │
│ │ [☑]  Step 2                           │ │ ticked: bg --ok-bg, text stays --ink
│ │      Install any software update…     │ │
│ ├──────────────────────────────────────┤ │
│ │ [☐]  Step 3 (optional)                │ │
│ │      Turn off remote viewing…         │ │
│ └──────────────────────────────────────┘ │
└──────────────────────────────────────────┘
```
- Keep `fieldset#steps-group` > `legend` > `.checkbox` rows with `input#step-<id>`.
- `.checklist` container: card style; rows separated by 1px `--line`; row padding `--space-3`; `label` covers the whole row (`display:block` with padding) so the target is the full row.
- Checkbox: native `input type=checkbox`, 24×24, `accent-color: var(--brand)`. Do not replace with custom-drawn boxes (keeps native semantics and forced-colours support).
- Step label: "Step 1" in 700 on its own line, instruction below in 400. "(optional)" written in words, `--muted`.
- Ticked row: class `is-checked` toggled by JS on `change` → bg `--ok-bg`. Text does not get struck through (readability).
- Counter: `<p id="steps-progress" class="hint" role="status">1 of 2 required steps ticked</p>`, updated on change. Polite live region; do not announce on page load (set text once on load before any change; live regions only announce changes).
- Outcome radio group (`#outcome-group`): same row pattern with radios; each option a bordered tile (`.choice`) 1px `--border-strong`, `--radius`, padding `--space-3 --space-4`, min-height 56px; checked tile → border 2px `--brand`, bg `--brand-tint` (via `:has(input:checked)` with a JS-toggled `.is-checked` fallback). Hints under labels in `--muted`.
- Device name field: label visible; hint says "Optional." first; `input.input` full width up to `24rem`, border 2px `--border-strong` (was `--ink`; both pass), focus ring per §2.6, `aria-invalid="true"` → border `--danger`.
- Actions: primary "Save what I did" (`APP.saveButton` → change text), secondary "No, go back" stays `#cancel`.

### 4.9 Error summary and inline errors (keep pattern)

- `#error-summary.error-summary`: `role="alert"`, `tabindex="-1"`, focused on submit; 4px `--danger` border, bg `--card`, `--radius`, padding `--space-5`; h2 `--danger` "There is a problem"; list of links (`--danger`, 700, underlined) that move focus to the field.
- Inline: `.field-error` left border 5px `--danger` + padding-left `--space-3`; `.error-message` `--danger` 700 with visually hidden "Error:" prefix and a 16px triangle-alert icon (aria-hidden).
- Page title gets "Error: " prefix (keep).
- Never clear what the user entered when showing errors.

### 4.10 Banners / notices

| Class | Use | Style |
|---|---|---|
| `.notice` (info) | sample-data notice on index | bg `--info-bg`, 4px left `--info`, `--radius-sm`, padding `--space-3 --space-4`, info icon 20px `--info`, text `--ink` |
| `.notice-warn` | "This device still needs attention" (later outcome) | `--warn-bg`, left `--warn` |
| `.panel-success` | success state | see §4.11 |
| `.panel-neutral` | "Reminder kept" on done | keep, `--warn-bg` + 2px `--warn` |

Notices are not live regions unless they appear after an action.

### 4.11 Success / confirmation state (`done.html #result`)

```
┌──────────────────────────────────────────┐ bg --ok-bg, 2px --ok border, --radius
│        ( ✓ )                              │ 48px check-circle icon, --ok, aria-hidden
│  Hallway camera marked safe               │ h1#done-title (tabindex -1, focused)
│  Re-check (simulated): no unusual traffic │ p, --ink
│  ┌────────────────────────────┐           │
│  │ Your reference              │           │ --fs-sm --muted
│  │ HL-48213                    │           │ .reference mono 24px, select-all
│  └────────────────────────────┘           │ white inner box, 1px dashed --ok
└──────────────────────────────────────────┘
1 of 2 issues resolved in Flat share         ← .lead + progress bar
[██████████░░░░░░░░░░]                       ← <progress value=1 max=2> styled, label via aria-labelledby
What happens next                             ← h2 + numbered list with check bullets
[ Back to my devices ]  (primary)
```
- Move `#recheck` inside the panel (keep the id). Keep `#reference`, `#done-title`.
- `.reference { user-select: all; }` so one tap selects it. Optional "Copy" button is **not** required (clipboard API is unreliable on `file://`).
- Household progress: native `<progress id="household-bar">` 100% width, 12px tall, `--radius-pill`; style `::-webkit-progress-value`/`::-moz-progress-bar` `--ok`, track `--line` with 1px `--border-strong` border. The text line above carries the meaning.
- `later` outcome: `.panel-neutral`, clock icon, `--warn` heading, no "safe" wording.
- `expected` outcome: same as success with check icon and "marked as expected".

### 4.12 Privacy notice component

- Index page: the `.notice` with info icon + link "How HomeLens uses data" → `privacy.html`.
- Privacy page sections each as `<section aria-labelledby>` with an icon-led h2: "What we collect" (info), "What is stored, and where" (device), "How to delete it" (check), "A real version" (shield).
- A "What is stored" definition list (`.summary` dl, keep) showing: Outcome · Reference · Device name (optional) · Time · Where: this browser only.

### 4.13 Empty states

| Where | Condition | Design |
|---|---|---|
| Network | household with no flagged devices (`#all-clear`) | `.panel-success` with check-circle icon, h2 "Everything looks normal", text, then the normal list **open**. Secondary button "Check another household" → index. |
| Network | all flagged devices fixed/expected | Above the list: `.panel-success` "All issues dealt with" + count; cards remain with "Marked safe" tags. |
| Device/fix/done | unknown id (`notFound`) | h1 "We could not find that device", plain reason, primary button "Start a new check". No progress indicator (JS removes `.progress` or hides it with `hidden`). |
| Any | JS disabled | `<noscript><p class="notice-warn">HomeLens needs JavaScript to show the sample households. Turn it on or open the page in another browser.</p></noscript>` in each page's main. |

### 4.14 Loading skeleton

Data is local, so content renders synchronously; **no fake loading delay** (tests read the DOM 50 ms after load and a delay would misrepresent speed).
- Ship static skeleton markup inside JS-filled containers (`#households`, `#summary`, `#seen`, `#explanation`, `#steps`) as `<div class="skeleton" aria-hidden="true"><span></span><span></span><span class="short"></span></div>`. JS replaces it with `replaceChildren` on run, so users only see it on a slow device.
- Style: blocks `--skeleton`, `--radius-sm`, heights 16px/16px/16px (60% width for `.short`), gap 8px. Shimmer: `background: linear-gradient(90deg, var(--skeleton) 0, #eef1f5 50%, var(--skeleton) 100%)` animated `background-position` 1.2s infinite; none under reduced motion.
- The container gets `aria-busy="true"` in HTML, removed by JS after filling.

### 4.15 Back link

`.back`: inline-flex, arrow-left icon 20px + text, `min-height: var(--tap)`, `--brand`, underlined; margin-bottom `--space-2`. Text names the destination: "Back to all devices", "Back to Hallway camera", "Choose another household".

### 4.16 Help aside

`<aside id="help" aria-labelledby="help-title">` card with info icon, h2 "Need help?", text (fictional support), and on device/fix pages a second card "Words we use" with 2–3 term definitions from data (e.g. "Firmware: the software inside a device."). `md`+: aside sticks to the top of its column? **No** (sticky can obscure focus at zoom). Static.

---

## 5. Accessibility rules (WCAG 2.2 AA)

1. **Language:** `<html lang="en-GB">`. Unique `<title>` per state, format `"<Page purpose> · HomeLens"`, prefixed `"Error: "` when the error summary shows (keep).
2. **Landmarks:** exactly one `header`, `nav[aria-label="Main"]`, `main#content`, `aside` (complementary, labelled), `footer`. Progress uses `nav[aria-label="Your progress"]`. No landmark nested wrongly (progress nav inside main is fine).
3. **Headings:** one `h1` per page (`#page-title` or `#done-title`); h2 for sections; h3 inside cards (device titles are h3 under the "Needs attention" h2). Never skip levels. On the network page add the visually hidden or visible h2 "Looks normal" before `<details>` (or the summary text acts as label; prefer a real h2 "Looks normal" visible).
4. **Skip link:** first focusable element, "Skip to main content" → `#content`. Visible on focus at top-left with white bg, `--brand` text, 2px `--brand` border, `--radius-sm`, padding 8px 12px, z-index above header.
5. **Focus management:**
   - Page load: browser default (top). Do not auto-focus on normal page loads.
   - Form error: focus `#error-summary` (keep).
   - Done page: focus `#done-title` (keep).
   - Not-found: focus the new h1 (`tabindex="-1"`).
   - Error summary links focus the field or the first input in a group (keep).
   - Focus order = visual order; no positive `tabindex`.
6. **Live regions:** steps counter `role="status"` (polite). Error summary `role="alert"`. Do not add live regions for content present at load. Done page relies on focus to the heading, not a live region (avoid double announcement).
7. **Reduced motion:** keep global rule; hover `transform` and shimmer are removed. No auto-playing anything.
8. **Targets:** interactive controls ≥ 48px tall where they are primary (buttons, card links, choice rows, nav links, back link, summary of `<details>`). Absolute minimum 24×24 for any inline link (footer/privacy text) via spacing (WCAG 2.5.8). Native radios/checkboxes 24px, but their full label row is the target.
9. **Colour never alone:** status = word + icon + colour; risk = word + bar count + colour; progress = number/✓ + "(done)" text; errors = "Error:" text + icon + border; links underlined in body text.
10. **Forms:** every input has a visible `<label>`; groups use `fieldset/legend`; "Optional" written in the hint; hints linked by `aria-describedby`; errors linked by `aria-describedby` and `aria-invalid` (keep `showErrors`). Use `autocomplete="off"` for device name (keep), `inputmode` default. No placeholder-only labels. Error messages say what to do ("Choose a household to check").
11. **Tables:** caption, `th scope="col"`, ARIA roles when stacked (§4.6).
12. **Images/icons:** decorative SVG `aria-hidden="true" focusable="false"`. No meaningful image without text.
13. **Reflow & zoom:** no horizontal scroll at 320px / 400% zoom; text spacing overrides don't clip; no fixed heights on text.
14. **Contrast:** use only token pairs from §2.1. Placeholder text not used.
15. **Forced colours (Windows High Contrast):** `@media (forced-colors: active) { .tag, .badge, .card, .choice { border: 1px solid CanvasText; } .progress-num { forced-color-adjust: auto; } }` so shapes stay visible; focus uses `outline` (survives forced colours).
16. **Link purpose:** no "click here"; card link names include device name; footer "Privacy" is unambiguous.
17. **Consistent help (WCAG 3.2.6):** "Need help?" aside and header Help link in the same place on every page.
18. **Redundant entry (3.3.7):** nothing asked twice.
19. **Focus not obscured (2.4.11):** no sticky/fixed elements.
20. **Dragging/gestures:** none required.

---

## 6. Page wireframes

Notation: `[ Button ]` primary, `( Button )` secondary, `‹link›` link, `▢` checkbox, `◯/◉` radio, `▲` warn icon, `✓` ok icon, `✦` AI icon. Header/footer as §3.2/§3.4, abbreviated `HEADER` / `FOOTER`.

### 6.1 `index.html` — Entry

Mobile (360px)
```
HEADER
┌────────────────────────────────┐
│ Check the devices on your      │ h1
│ home network                   │
│ HomeLens looks at what your    │ .lead
│ devices do on your Wi-Fi, not  │
│ what people browse…            │
│┃ⓘ This is a demo with sample   │ .notice (info)
│┃  households. Nothing on your  │
│┃  network is scanned. ‹How we  │
│┃  use data›                    │
│                                │
│ Which sample household do you  │ legend (h2 size)
│ want to check?                 │
│ ┌────────────────────────────┐ │ .choice tile
│ │ ◯ Flat share               │ │
│ │   Four people, nine devices│ │
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ ◯ Family home              │ │
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ ◯ Retired couple           │ │
│ └────────────────────────────┘ │
│ [   Check this network      ] │ full width
│                                │
│ How it works                   │ h2 (new, small)
│ 1 Find  2 Check  3 Act 4 Confirm│ static 4-item list w/ one line each
│ ┌ Need help? ────────────────┐ │ aside
└────────────────────────────────┘
FOOTER
```
Desktop (≥48rem)
```
HEADER ─────────────────────────────────────────────────────────────
┌───────────────── main (2fr) ─────────────────┐ ┌── aside (1fr) ──┐
│ Check the devices on your home network  (h1) │ │ How it works    │
│ lead…                                        │ │ ① Find …        │
│ ┃ⓘ sample notice                             │ │ ② Check …       │
│ Which sample household…                      │ │ ③ Act …         │
│ ┌──────────────┐ ┌──────────────┐            │ │ ④ Confirm …     │
│ │◯ Flat share  │ │◯ Family home │ (2-col     │ ├─────────────────┤
│ └──────────────┘ └──────────────┘  tiles     │ │ Need help?      │
│ ┌──────────────┐                    ≥48rem)  │ └─────────────────┘
│ │◯ Retired cpl │                             │
│ └──────────────┘                             │
│ [ Check this network ]                       │
└──────────────────────────────────────────────┘
FOOTER
```
Error state: error summary above the form ("There is a problem · Choose a household to check"), fieldset gets `.field-error`, inline message under legend. No progress indicator on this page. "How it works" is a plain `<ol class="how">` (number circle + bold word + one muted line), placed in the aside on desktop and below the form on mobile (it is in the aside in DOM order → appears after main on mobile automatically).

### 6.2 `network.html` — Find

Mobile
```
HEADER
[① Find ● ② Check ③ Act ④ Confirm]       progress (Find current)
‹← Choose another household›
Flat share: your devices                   h1
2 of 9 devices need attention              .lead #attention-count (bold numbers)
Needs attention                            h2
┌────────────────────────────────┐
│ [📷] ▲ Needs attention         │  device card (§4.3)
│      Hallway camera            │
│      Camera · Hallway          │
│      Likely risk: Medium ▮▮▯   │
│      See what happened →       │
└────────────────────────────────┘
┌────────────────────────────────┐
│ [📺] ▲ Needs attention         │
│      Living room TV  …         │
└────────────────────────────────┘
Looks normal                               h2
▸ 7 devices look normal                    <details> summary (48px)
   • Laptop (Sam) · Laptop   ✓ Looks normal   (list rows with icon 20px)
FOOTER
```
Desktop: same order; device cards 2-up grid; aside has "Need help?" and a "What the risk levels mean" card: High = open to the internet + sign-in attempts; Medium = default password or unusual upload; Low = old software only (from the portfolio rule — put the text in `data.js` as `APP.riskRules`).

All-clear household: `#all-clear` panel replaces the list (§4.13), details open.

### 6.3 `device.html` — Check

Mobile
```
HEADER
[✓ Find ─ ② Check ● ─ ③ Act ─ ④ Confirm]
‹← Back to all devices›
Hallway camera                              h1
[▲ Needs attention] Camera · Hallway        #meta
Shown on your router as IPCam-3A1F          muted, mono for tech name
┌ What HomeLens saw [Sample data] ──────┐   #seen card
│ In short: …                            │
│ ┌──────────────────────────────────┐   │   stacked rows <40rem
│ │ When          03:12              │   │
│ │ What happened Sent 2.1 GB to a … │   │
│ │ Usual         About 40 MB a day  │   │
│ └──────────────────────────────────┘   │
└────────────────────────────────────────┘
┃✦ Explanation          [Simulated AI]    #explanation panel (§4.7)
┃ Written in advance for this sample…
┃ Likely risk: [▲ Medium risk]
┃ What happened / Why it matters / What else it could be
[      See how to fix it      ]          primary, full width
FOOTER
```
Desktop
```
[progress across the main column]
┌──────────── main ─────────────────────────┐ ┌─ aside ───────────┐
│ ‹← Back to all devices›                   │ │ Need help?        │
│ Hallway camera (h1, name only)            │
│ [▲ Needs attention] (in #meta, not in h1) │ ├───────────────────┤
│ Camera · Hallway · router name IPCam-3A1F │ │ Words we use      │
│ ┌ What HomeLens saw ───────────────────┐  │ │ Firmware: …       │
│ │ When │ What happened      │ Usual     │  │ │ Server: …         │
│ │ 03:12│ Sent 2.1 GB …      │ ~40 MB/day│  │ └───────────────────┘
│ └──────────────────────────────────────┘  │
│ ┃✦ Explanation [Simulated AI] …           │
│ [ See how to fix it ]                     │
└───────────────────────────────────────────┘
```
Already-handled device: `#action` shows `.panel-success` "Marked safe · Reference HL-48213" plus secondary "( Back to all devices )".

### 6.4 `fix.html` — Act

Mobile
```
HEADER
[✓ Find ─ ✓ Check ─ ③ Act ● ─ ④ Confirm]
‹← Back to Hallway camera›
Fix: Hallway camera                          h1
(error summary appears here when needed)
┌ Steps to make this device safer ──────┐   checklist card (§4.8)
│ Tick each step when you have done it. │
│ 0 of 2 required steps ticked          │   role=status
│ ▢ Step 1  Change the camera's …       │
│ ▢ Step 2  Install any update …        │
│ ▢ Step 3 (optional) Turn off remote … │
└───────────────────────────────────────┘
What did you do?                             legend
┌───────────────────────────────────────┐
│ ◯ I've done the steps                 │   .choice tiles
├───────────────────────────────────────┤
│ ◯ This is expected, mark it as normal │
│   For example, you know the camera…   │
├───────────────────────────────────────┤
│ ◯ I'll do it later                    │
└───────────────────────────────────────┘
Give this device a name you recognise        label
Optional. Up to 30 letters, numbers…         hint
[______________________________]             input
[       Save what I did        ]             primary
(        No, go back           )             secondary (#cancel)
FOOTER
```
Desktop: same single column in main (forms read best narrow, max `40rem`); aside shows "Need help?" and "Words we use" (UPnP, firmware, remote access). Buttons inline: `[ Save what I did ]  ( No, go back )`.

Error states (keep logic): no outcome → summary + inline on `#outcome-group`; "done" without required step → inline on `#steps-group` naming the step number; invalid name → inline on `#device-name` with `aria-invalid`.

### 6.5 `done.html` — Confirm

Mobile
```
HEADER
[✓ Find ─ ✓ Check ─ ✓ Act ─ ④ Confirm ●]
┌────────────────────────────────┐  .panel-success #result
│            (✓)                 │
│ Hallway camera marked safe     │  h1#done-title (focused)
│ Re-check (simulated): no       │  #recheck
│ unusual traffic from this      │
│ device.                        │
│ ┌ Your reference ───────────┐  │
│ │ HL-48213                  │  │  #reference
│ └───────────────────────────┘  │
└────────────────────────────────┘
1 of 2 issues resolved in Flat share   #household-progress (.lead)
[██████████░░░░░░░░░░]                 <progress>
What happens next                      h2
 ✓ Your device list now shows…         .steps (check icon bullets)
 ✓ Keep the reference if you contact…
 ✓ Check again after any new device…
[     Back to my devices      ]        primary #back-network
FOOTER
```
Desktop: panel spans main column; aside "Need help?". If issues remain, add secondary "( Fix the next device )" linking to the next unresolved flagged device (MAY; uses existing data).
"Later": `.panel-neutral`, clock icon, "Reminder kept for Hallway camera", recheck text says it stays at the top of the list.

### 6.6 `privacy.html`

Mobile & desktop (`.page--single` recommended, max 48rem, no progress)
```
HEADER (nav "Privacy" aria-current)
Privacy                                     h1
HomeLens is a student demo. It uses made-up sample households only.  .lead
┌ ⓘ What we collect ───────────────────┐  section cards
│ Nothing about you or your network…    │
└───────────────────────────────────────┘
┌ What is stored, and where ───────────┐
│ dl: Outcome · Reference · Device name │
│ (optional) · Time · Where: this       │
│ browser only                          │
└───────────────────────────────────────┘
┌ How to delete it ─────────────────────┐
│ Use Reset the demo… [ Reset the demo ]│  secondary button (same handler)
└───────────────────────────────────────┘
┌ A real version ───────────────────────┐
│ Devices, not people…                  │
└───────────────────────────────────────┘
Accessibility                               h2 id="accessibility" (short statement:
                                            target WCAG 2.2 AA, known issues, how to report)
‹Back to the start›
FOOTER
```

### 6.7 `tests.html`

Simple and functional; it has no CSP, so its inline `<style>` stays. Changes: use the same tokens (copy the values, not the file, so a broken `styles.css` cannot break the test page), button `#1d4f91` (replace `#0f6b73`), `#summary` pass/fail styled like `.tag` panels with ✓ / ✗ text, failed items `--danger` 600 with the reason in mono `--muted`.
```
Acceptance tests                             h1
Each test does what a user would do…         p
[ Run all tests ]                            button
┌ 13 passed, 0 failed, 13 tests ┐            #summary role=status (green/red + text)
┌── results (ol) ──────┐ ┌── iframe 390×640 ──┐   ≥60rem two columns
│ ✓ Entry: every…      │ │  app under test    │
│ ✗ Error: … (reason)  │ │                    │
└──────────────────────┘ └────────────────────┘
```
Add `<header>`-less layout; `main` landmark already present. Keep ids `run`, `summary`, `results`, `app`.

---

## 7. Microcopy guidelines

**Principles:** plain words, verbs on buttons, say what happened and what to do next, never blame the user, never alarm.

| Do | Don't |
|---|---|
| "Needs attention" | "Threat detected!", "Compromised", "Hacked" |
| "Likely risk: Medium" | "Severity 7.2", "CRITICAL" |
| "Sent 2.1 GB to a server it has not used before" | "Anomalous egress to unknown ASN" |
| "Change the camera's password in its app" | "Rotate credentials" |
| "Choose what you did with this device" (error) | "Invalid input", "Field required" |
| "Marked safe" | "Secured 100%" (we cannot guarantee) |
| "Simulated AI: written in advance for this sample" | "Our AI analysed your network" |
| "Sample data" | Anything implying the user's real network was scanned |

Rules:
1. **Buttons:** verb + object, ≤ 4 words: "Check this network", "See how to fix it", "Save what I did", "Back to my devices", "Reset the demo".
2. **Headings** say what the page is for: "Hallway camera", "Fix: Hallway camera", "Hallway camera marked safe".
3. **Errors** (GOV.UK style): say what to do, specific to the field, same text in summary and inline. E.g. "Tick step 1 if you have done it, or choose 'I'll do it later'".
4. **Jargon:** first use explained in brackets or in "Words we use": UPnP → "the feature that lets devices open doors by themselves" (already in data). Router names shown only as secondary info: "Shown on your router as …".
5. **Uncertainty:** always include "What else it could be". Use "likely", "could", not "is".
6. **Numbers:** digits ("2 of 9 devices"), units spelled plainly ("2.1 GB", "about 40 MB a day"), 24-hour times.
7. **Simulation honesty:** label at point of use: "(sample data)", "Re-check (simulated)", "Simulated AI".
8. **Fictional org:** "Brightline Broadband (fictional)" in help text and footer.
9. **Tone on completion:** reassuring, not celebratory: "Hallway camera marked safe" — no confetti, no "Great job!".
10. **Capitalisation:** sentence case everywhere (also buttons and tags).
11. All strings live in `data.js` (`APP`). New keys needed: `orgByline` ("by Brightline Broadband"), `sampleBadge` ("Sample data"), `progressLabels` (["Find","Check","Act","Confirm"]), `progressHints`, `stepsProgress` ("{done} of {total} required steps ticked"), `aiDisclosure`, `riskRules`, `glossary` (term/definition pairs), `howItWorks`, `footerNotice`, `notFoundText`, `allFixedTitle` ("All issues dealt with"), `saveButton` → "Save what I did".

---

## 8. Implementation checklist (for the developer)

1. Merge tokens (§2) into one `:root`; remove the duplicate `:root` in section 6 of `styles.css`.
2. Add header pill, byline, mobile nav (§3.2) to all 6 app pages; add `<meta name="color-scheme" content="light">`.
3. Add progress `<nav>` to network/device/fix/done (§3.3).
4. Footer: new notice text, `#reset` as `<button>` (§3.4).
5. Icons: `ICONS` map + `icon(name)` helper with `createElementNS` in `app.js` (§4.5).
6. Device card layout + risk meter (§4.3); status/risk tags with icons (§4.4).
7. Evidence table: caption, `data-label`, ARIA roles, stacked CSS < 40rem (§4.6).
8. AI panel restyle + `aria-labelledby` + disclosure (§4.7).
9. Checklist card, live counter, choice tiles, `is-checked` (§4.8).
10. Done page: icon, recheck inside panel, reference box, `<progress>` (§4.11).
11. Privacy page sections + accessibility statement + reset button (§6.6).
12. Empty/not-found/noscript states (§4.13); skeletons with `aria-busy` (§4.14).
13. `tests.html` restyle (§6.7). Run all tests: must stay green.
14. Manual checks: keyboard walk, 320px, 200% and 400% zoom, VoiceOver/TalkBack 2 minutes, forced colours, Lighthouse a11y ≥ 95, axe 0 serious.

---

## Implementation notes / deviations (v1.0 build, 21 Dec 2026)

Implemented: tokens (one `:root`), header pill/byline/mobile nav, journey progress indicator, footer with Reset button,
inline SVG icons via `createElementNS`, device cards with risk meter, status/risk tags with icons, stacked evidence
table with ARIA roles, Simulated AI panel, checklist card + live counter, choice tiles (`:has()` with `.is-checked`
fallback), done page panel/reference box/progress bar, privacy sections with icons + accessibility statement, empty /
not-found / noscript states, loading skeletons with `aria-busy`, forced-colours and reduced-motion rules, `tests.html`
restyle. Checked at 320 px (no horizontal scroll on any page), 390 px and 1280 px.

| Item | Spec says | Built | Why |
|---|---|---|---|
| §4.8 checklist | optional steps as "(optional)" checkbox rows | Optional steps are a separate "Also worth doing (optional)" bullet list | FUNCTIONAL_SPEC F-09 [CHANGED] and test T-19 require it |
| §4.6 evidence | label not specified | The anomaly label ("Unusual upload:") starts the "What happened" cell; cell contents wrapped in a `<span>` so the stacked grid keeps two columns | FUNCTIONAL_SPEC F-06 AC2 |
| §4.7 badge | MAY shorten to "Simulated AI" | Kept the full `APP.explanationLabel` text; the disclosure line adds "No AI ran…" | Clearer for testers; still wraps at 320 px |
| §3.3 progress labels | `progressLabels`/`progressHints` in `data.js` | Static in each HTML page (as §3.3 markup says) | Current step must be set in HTML, not JS; avoids two sources |
| §4.13 noscript | `<p class="notice-warn">` text | FUNCTIONAL_SPEC F-18 text in `<div class="notice notice-warn notice-warning">` | The functional spec gives the exact wording |
| §5.6 live region on done | rely on focus, no live region | `#recheck` is `aria-live="polite"` | FUNCTIONAL_SPEC F-13 AC3 (the re-check result arrives after load) |
| §4.16 "Words we use" | device and fix pages | One shared glossary (`APP.glossary`) on both pages | Fewer strings to maintain |
| §2.2 dark mode | not in v1.0 | not built; `color-scheme: light` + meta on every page | as specified |
| Favicon | – | `<link rel="icon" href="data:,">` | Stops a 404 request; allowed by the CSP `img-src data:` |

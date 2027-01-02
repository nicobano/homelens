# HomeLens · design system (v3.12, "home condition report")

Redesign of v1.0. Tokens live in `styles.css` §1.

## Direction
- **Thesis:** a home check should read like the home survey report people already trust, not like a security dashboard. It refuses the category default (blue app bar, pills, glowing shields, purple AI sparkle).
- **Own world:** a white report sheet on a grey-green desk; ruled sections, not floating cards; survey-green ink for structure; numbered condition boxes (1 / 2 / 3) for risk, always paired with the word; a highlighter yellow that marks anything simulated and draws the focus ring; a dashed "SAMPLE DATA" stamp.
- **Scene:** at home, indoor light, phone or laptop → light theme.
- **Story:** the person sees which devices are marked, reads a plain-English note, ticks off the fixes, and leaves with a signed-off reference.

## Tokens (summary)
| Role | Value | Contrast |
|---|---|---|
| Ink | `#16211c` on `#ffffff` | 16.6:1 |
| Muted text | `#4a5650` on `#ffffff` / desk `#eef1ed` | 7.7 / 6.7:1 |
| Survey green (links, primary) | `#1f5240` on white | 9.0:1 |
| Condition 1 (low) | `#1f5240` on `#e4eee8` | 7.6:1 |
| Condition 2 (medium) | `#874600` on `#fcefd6` | 6.4:1 |
| Condition 3 (high) | `#a3221a` on `#fae5e2` | 6.2:1 |
| Fine / fixed | `#1c6637` on `#e2f1e6` | 6.0:1 |
| Simulated note text | `#4d3d00` on wash `#fff8d9` | >9:1 |
| Focus ring | `#ffd23f` + ink edge `#16211c` | 11.5:1 |

- **Type:** system sans only, 1.2 scale (13/14/16/18/21/28/36 px), headings 700–750 with slight negative tracking, tabular numbers. Mono only for real data (times, router names, references).
- **Shape:** radius 2–4 px; 1.5 px borders; one soft shadow on the desktop sheet; buttons square-shouldered with a 2 px under-edge on primary.
- **Layout:** phone: single column, margin notes after the content. ≥48rem: report sheet + 17–19rem sticky margin column. Breakpoints 40 / 48 / 64rem.

## Components
- **Journey rule:** four segments, top border 4 px (grey / green done / ink current), numbered square + label.
- **Device entry:** 48 px outlined icon square, status label, name as underlined title, risk word + 3-square meter, "See what happened →".
- **Condition label:** risk tags get a numbered box via CSS (`content: "2" / ""`, hidden from screen readers; the word carries the meaning).
- **Inspection log:** real `<table>`, uppercase small headers over a 2 px ink rule; stacks into ruled entries under 40rem.
- **Simulated explanation:** dashed highlighter border on yellow wash, pencil icon, solid yellow "Simulated AI" label.
- **Errors:** full 3 px red frame (summary) or 2 px red outline (field), never a side bar.
- **Done:** white outcome panel with an ink frame (green could suggest "safe"), reference in an ink-framed box, square household progress bar.

## Rules kept from v1.0
No inline styles (CSP), every test hook id, status never by colour alone, 48 px targets, reduced-motion and forced-colours support.

## v1.2 amendments
- **Green means done, not safe.** Among outcomes, only "Steps done" and "Looks normal" are green (the Low risk box uses the brand green with its number and word). "Expected" is the user's own judgement, so it uses the neutral `.panel-noted` and a white tag.
- **Cards** stay in one column until 64rem, because the margin column makes the sheet narrowest at 48rem.
- **Journey rule** wraps instead of breaking words. Headings, buttons and back links wrap long names.
- **Focus** ring is shown on results that receive focus. Only `#content` (skip link target) hides it.

## v1.3 amendments
- The provider's message and the message to pass on share one plain "letter" box (`.message`).
- Device page: explanation first; evidence closed below 48rem, beside the explanation from 64rem.
- Yellow keeps its one meaning, "simulated", so the re-check note is yellow inside the result panel. Green means only "you ticked every step".

## v1.4 amendments
- The main button of the device page stays in view at the bottom of the window (`.action-bar`), except in very low windows.
- Yellow panels and dashed borders mark what is simulated. The focus ring is also yellow, but always with a dark outline.
- Green panels appear only when every step is ticked or nothing was flagged. Green is also the brand colour of buttons and links, so status always has words and an icon.
- "Which step can you not do?" and "What is stopping you?" are indented under the answer that opens them.

## v2.0 amendments
- Below 48rem, parts that the next step does not need share one closed fold (`.group-fold`): help and words, the demo parts, and the optional parts of the fix page. The start button keeps its place.
- The name and the company share one line on a phone. Below 23rem the "sample data" stamp moves up beside them.
- On a phone the hint of an answer shows once the answer is chosen. It stays in the label, so a screen reader always reads it.
- The phone footer keeps the simulation notice, the version and the links.
- Each fold is at least 48 px high.

## v2.1 amendments
- On the result page, the icon and the bar are green only when no required step is left in the home. Until then they are ink. The "Steps done" tag of one device stays green.
- On a phone the save bar belongs to the whole fix form, so it comes into view with the last tick.
- The way to the next device stays inside the result panel, after the message.
- "Words we use" and the optional question start closed at every width. The record is never folded.

## v2.2 amendments
- An explanation starts with one bold line, "In short: ...". The details under it are in normal weight.
- One column up to 64rem (1024 px). The help column appears only when there is room for it beside the cards.
- While an error is shown, the save bar of the phone is part of the page and covers nothing.
- What a copy button did is said right after that button.

## v3.6 amendments
- After the steps, the question "Did it work?" comes straight after the title, and it is the only main button.
- Green is for a home where every device is done **and checked**. Until then the icon is a clock or a question mark.
- The limit ("HomeLens cannot see your devices...") stands under the title of every checked result.
- The yellow dashed edge is kept for what is simulated.

## v3.7 amendments
- `which.html` uses the same tiles, folds and cards. One device is open at a time, the first that is not checked.
- It has no yellow: nothing on it is simulated. It says so in a sentence, because the header still shows "Sample data".

## v3.8 amendments
- On `which.html` each step is a tick box, as on the fix page. The check has its own button, because arrow keys pass over the answers of a radio group.
- After a failed check the focus goes to the step to do again.

## v3.9 amendments
- On the start page, the way on for a message that names no device is a secondary button, under the message. It used to be a text link.

## v3.10 amendments
- The end of the home has three things under the title, in this order: the limit and what to do now, the link to the record, and what was wrong with each device.

## v3.11 amendments
- A question about a check asks what the device did. No answer starts with "Yes" or "No", because the good news was a "No".
- On `which.html` the first device carries its reason, and a step to repeat is marked on the step itself.

## v3.12 amendments
- A result never says more than the check: it names the step that was checked.
- Deleting asks once, in the page and not in a browser dialog. The answer that keeps the data is the main button.

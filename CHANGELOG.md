# Change log

Format (from Week 3): **Observed → Evidence → Severity → Change → Linked to → Next test**.

## v3.12 · the list says what was checked, and helps with a step that cannot be done (2 Jan 2027)
**Where the evidence comes from:** a review of v3.11, each point tried again in a browser. Nobody has tried v3.12. Log: `docs/iteration/v3.12-check-log.md`.

| In v3.11 | Change in v3.12 | Severity | Linked to | Test |
|---|---|---|---|---|
| On `which.html` the result said "it worked", but each check covers one step of three | The result and the record name that step, and say that the others were not checked | 2 | HL-02, HL-06 | T-249 |
| A step that cannot be done on `which.html` got only general advice (known since v3.10) | "I cannot do a step" gives a message for somebody who can, with the steps left. The device waits for help in the record | 2 | HL-03, HL-04 | T-250, T-251 |
| "Reset the demo" and "Delete all saved answers" deleted everything at once, also the person's own list | With answers saved, one question comes first, and "No, keep them" has the focus | 2 | NFR privacy | T-252 |

- **Known and left:** the layout for phones is chosen when the page loads. After turning a small screen, one part can stay closed; one press opens it. "I expected this" with every step done still leads to "Did it work?", on purpose since v3.5.
- **Tests:** 252 (T-249 to T-252 are new; T-22, T-136 and T-224 now answer the question before deleting).

## v3.11 · why the first device is first, and answers that say what happened (1 Jan 2027)
**Where the evidence comes from:** four observations about v3.10 noted by the author. This repository holds no record of a user test. Nobody has tried v3.11. Log: `docs/iteration/v3.11-check-log.md`.

| In v3.10 | Change in v3.11 | Severity | Linked to | Test |
|---|---|---|---|---|
| The order of the list is explained above it, not where a person starts | The first device says in one or two sentences why it is first, and that the order of smart devices is a weak guess | 2 | HL-02 | T-245 |
| After a failed check, one step loses its tick and the reason is further down | The step says "Do this step again" | 1 | HL-03 | T-246 |
| "Does the camera still accept its old password?": the good answer was "No" | The question asks what the device did, and the answers say it: "It refused the old password" or "It still let me in with the old password". The same for the plug and the speaker | 2 | HL-03 | T-247 |
| The camera's page left late the question of whether anybody watched the video | "What happened" says that nobody can tell from this if the video was watched | 1 | HL-02 | T-248 |

- **What did not change:** the order of the list, which opens with its first device, the steps and the saved answers.
- **Tests:** 248 (T-245 to T-248 are new).

## v3.10 · every answer gets a reply, and the end says what was wrong (1 Jan 2027)
**Where the evidence comes from:** a review of v3.9 on paper and in the code. Nobody has tried v3.10. Log: `docs/iteration/v3.10-check-log.md`.

| In v3.9 | Change in v3.10 | Severity | Linked to | Test |
|---|---|---|---|---|
| On `which.html`, saving "I have not checked yet" showed no reply | The page says that it is saved as not checked. If the browser cannot save, the page says so | 2 | HL-03 | T-240 |
| Another step changed after a failed check moved the day of that check | The day of the failed check stays | 2 | HL-06 | T-241 |
| A new name for a checked device erased its check | The check stays when only the name changes | 2 | HL-03 | T-242 |
| The end of the home no longer said what had been wrong | The end names the cause of each device | 2 | HL-05 | T-243 |
| "HomeLens cannot tell if your home is safe" did not say what to do about it | At the end: no need to contact Brightline now, and what another warning means | 2 | HL-02 | T-244 |

- **Known and left:** a step that cannot be done on `which.html` still gets only general advice. The layout for phones is chosen when the page loads.
- **Tests:** 244 (T-240 to T-244 are new).

## v3.9 · the way on for a message that names no device is easier to see (1 Jan 2027)
**Where the evidence comes from:** three observations about v3.8 noted by the author. This repository holds no record of a user test. Nobody has tried v3.9. Log: `docs/iteration/v3.9-check-log.md`.

| In v3.8 | Change in v3.9 | Severity | Linked to | Test |
|---|---|---|---|---|
| "See my devices" drew attention away from the link "My message does not say which device" | The link looks like a button, as wide as the other on a phone. "See my devices" stays where it was | 2 | HL-01 | T-237 |
| The router's settings password was taken for the Wi-Fi password | The step says that the Wi-Fi password stays the same, and where the login often is. The check says which password to try | 2 | HL-03 | T-238 |
| The first device opens by itself, so choosing it does not show that the order was understood | The page says why smart devices come in that order. The first device still opens by itself | 2 | HL-02 | T-239 |

- **What did not change:** the order of the list, the sample journey and the saved answers.
- **Tests:** 239 (T-237 to T-239 are new).

## v3.8 · the list asks for the steps first, and no comparison mode (1 Jan 2027)
**Where the evidence comes from:** three reviews of v3.7, each fault repeated on the page. No participant has tried this version. Log: `docs/iteration/v3.8-check-log.md`.

| In v3.7 | Change in v3.8 | Severity | Linked to | Test |
|---|---|---|---|---|
| `index.html?ask=off`, made for a comparison, still took the question "Did it work?" away for the whole visit, so a page could say "done and checked" when nobody had looked | The mode is gone. No address turns the question off | 3 | HL-04 | T-235 |
| On `which.html` a person could choose "it worked" without confirming one step | Each step has its own tick. "Did it work?" comes only when all are ticked | 3 | HL-03, HL-04 | T-222, T-230 |
| "It did not work" said to do "the steps" again, not which one | The step that the check covers loses its tick, the focus goes to it, and the question comes back when it is done again | 3 | HL-04 | T-223, T-231 |
| A list that was not finished could only be found again with the link under the message | The start page says "Carry on with your own list", with the number of devices left | 2 | HL-01 | T-234 |
| "Most customers warned about Mirai named" a camera: it was 36 of 95 | The page gives the numbers | 2 | HL-02 | T-233 |
| When a question had an error, a screen reader lost the hint of that question | The hint and the error are both linked | 2 | Accessibility | T-236 |

- **Also:** the page says what to do with two devices of the same kind, and with a step that cannot be done. The record gives the day of the steps and the day of the check for each device on the list.
- **Answers saved by v3.7 on `which.html` start again,** because they did not say which steps were done. The sample homes keep theirs.
- **What did not change:** the sample journey.
- **Tests:** 236 (T-230 to T-236 are new; T-222 to T-227 and T-229 follow the new list).

## v3.7 · a message that names no device, and the day of the check (29 Dec 2026)
**Where the evidence comes from:** three reviews of v3.6, public messages by warned customers of one UK provider, and published studies. No participant has tried this version. Log: `docs/iteration/v3.7-check-log.md`.

| In v3.6 | Change in v3.7 | Severity | Linked to | Test |
|---|---|---|---|---|
| HomeLens started from a device that the provider names. Real warnings often name none | "My message does not say which device" on the start page leads to `which.html`: two questions, then the person's own kinds of device in order, each with steps and one check | 4 | HL-01, HL-03, HL-04 | T-216 to T-227, T-229 |
| A check made on another day kept the date of the steps | The record gives both dates for each device, and its own date is the last thing done | 3 | HL-04 | T-228 |

- **Why this order:** of 95 warned customers in one Dutch study, 36 named a camera, 9 a storage drive, 2 a recorder, 2 a router and 2 a printer (Rodríguez et al., 2021, https://doi.org/10.1093/cybsec/tyab015). 33 named a Raspberry Pi, which is left out: few homes have one. That is a judgement, not a measure.
- **What the page never says:** which device it was, or that the home is safe.
- **What did not change:** the sample journey, except for the dates in the record.
- **Tests:** 229 (T-216 to T-229 are new).

## v3.6 · "Did it work?" (29 Dec 2026)
**Where the evidence comes from:** reviews of v2.2 and of the builds after it, and scripts. The builds between v2.2 and v3.6 were not published. This repository holds no record of a user test of this version. Log: `docs/iteration/v3.6-check-log.md`.

| In v2.2 | Change in v3.6 | Linked to | Test |
|---|---|---|---|
| After the ticks, the page said "done", but nobody had looked at the device | "Did it work?": one thing that the person can see on each device, with "yes", "no" and "I can't check now" | HL-04 | T-182 to T-189 |
| A fix that did not work could not be reported | "No" takes back the tick of that step, opens the device again and leads to the step | HL-03, HL-04 | T-185, T-186, T-204 |
| A device that nobody had checked looked finished | It has its own group, "Still to check", and the bar does not count it | HL-04 | T-187, T-193, T-195, T-203 |
| The result could be read as "my home is safe" | Under the title: "HomeLens cannot see your devices, so it cannot tell if your home is safe." The result also says which step the check covers | HL-04 | T-199, T-206, T-214 |
| The start page asked the person to choose a home before anything else | It opens on the message about one sample home. The other homes and the failed check are under "Demo options" | HL-01 | T-192, T-200 |
| The camera had the risk "Medium", and its reset was optional | "High", because a stranger may already be using it. The reset is now the first step | HL-02, HL-03 | T-194 |
| The page did not say who saw the evidence | "What Brightline saw", with its source | HL-02 | T-202 |
| The record had no date and no risk | It has both, and what the person checked | HL-04 | T-191, T-206 |

- **What did not change:** sample data only, nothing is scanned, and no real AI runs.
- **To compare:** `index.html?ask=off` shows the result page without the question.
- **Tests:** 215 (T-182 to T-215 are new; older tests follow the new pages).
- **Older scripts:** the cases written for v1.6 are in `checks/v1.6/`, because several stop at the new question.

## v2.2 · clearer explanations and nine small faults (28 Dec 2026)
**Where the evidence comes from:** a review of v2.1, repeated on the page and measured by a script. No participants took part, and no participant has tried v2.2 yet. Severities are proposals for the author to confirm. Log: `docs/iteration/v2.2-check-log.md`.

| Observed in v2.1 | Severity | Change in v2.2 | Linked to | Test |
|---|---|---|---|---|
| The explanation did not say in one line what is wrong, and the result did not repeat it (I-121, part of I-19) | 2 | First line in bold: "In short: ...". The result and the record say "What was wrong: ..." | HL-02, HL-04 | T-173, T-174 |
| The label of the phone fold on the fix page did not say that the sources are inside (I-122) | 1 | "Where these steps come from, tips and name (optional)" | HL-05 | T-175 |
| "Fix the next device" opened the device page, not the steps (I-123) | 1 | "Next device: Living room TV" | HL-04 | T-168 |
| On a phone, after a missed step, the save bar covered that step (I-124) | 2 | The bar covers nothing while the error is shown | HL-03 | T-176 |
| On a phone, the condition of "I expected this" was hidden until chosen (I-125) | 2 | Always shown | HL-03 | T-175 |
| "Copied, not sent" was far from the button (I-126) | 1 | Right after the button that was pressed | HL-09 | T-177 |
| For the TV, one reason spoke of an app or a password, but its step is in the menu of the TV (I-127) | 1 | "Someone else looks after this device" | HL-09 | T-178 |
| At 768 px the help column squeezed the cards (I-128) | 2 | One column up to 1024 px | HL-05 | read by hand |
| The demo controls had another name on a phone (I-129) | 1 | "Demo controls" at every width | HL-01 | T-181 |
| A wrong answer to the optional question did not move the focus (I-130) | 2 | Focus goes to the feedback, as for a right answer | HL-02 | T-179 |

- **I-19 stays open.** Only people can show whether the new explanations are easier to understand.
- **I-76 needed no change:** the check is announced at its start and at its end only. T-180 now guards that. It stays open until someone hears it with a screen reader.
- **The price:** the result page is longer by one or two lines, and pages at 768 px are longer because the help is now below the cards.
- **What did not change:** the journey, what counts as finished and the place of the start button.
- **Tests:** 181 (T-173 to T-181 are new; T-54, T-106, T-110 and T-165 expect the new words).

## v2.1 · eight faults from a review of v2.0 (28 Dec 2026)
**Where the evidence comes from:** a review of v2.0, repeated on the page and measured by a script. No participants took part, and no participant has tried v2.1 yet. Severities are proposals for the author to confirm. Log: `docs/iteration/v2.1-check-log.md`.

| Observed in v2.0 | Severity | Change in v2.1 | Linked to | Test |
|---|---|---|---|---|
| On a phone, "Save my answer" was below the window after the last tick, and "Your ticks are saved" read as the end (I-113) | 3 | The save bar comes into view with the last tick. "Ticks are kept in this browser. Save your answer to finish." | HL-03 | T-167 |
| After "I can't" or "later", the button for the next device was the last one, and the other open device was not named near the heading (I-114) | 2 | The button is in the result panel, and the line under the heading names the other device | HL-04 | T-168 |
| The help message did not say who it was for (I-115) | 2 | Its first line does, for example "To Brightline support:" | HL-09 | T-169 |
| After copying the message, nothing led back to the steps (I-116) | 2 | "Has the person answered?" after copying and on the device list, where the card opens the steps. Nothing is sent or tracked | HL-09 | T-170 |
| The result had a green tick and a green bar while another device was open (I-117) | 2 | Green only when no required step is left in the home | HL-04 | T-171 |
| On a phone, what is done and what is left was folded (I-118) | 2 | Always shown | HL-04 | T-166 |
| On a laptop, the camera page was 2,140 px long (I-119) | 1 | The words and the optional question start closed: 1,538 px | HL-02 | T-172 |
| `HANDOVER.md`, `README.md` and `docs/specs/REVIEW.md` had blank or old lines (I-120) | 1 | Updated. They claim no user test | HL-05 | read by hand |

- **The price:** with the record open, the phone result is longer again: 1,703 px instead of 1,492 (camera done), and 2,553 instead of 2,189 (speaker, help needed).
- **What did not change:** the journey, what counts as finished and the place of the start button.
- **Tests:** 172 (T-167 to T-172 are new; T-138 and T-166 expect the new page).

## v2.0 · shorter pages on a phone (28 Dec 2026)
**Where the evidence comes from:** page heights measured by a script at 390 px, after a review called the phone pages long. No participants took part, and no participant has tried v2.0 yet. The severity is a proposal for the author to confirm. Log: `docs/iteration/v2.0-check-log.md`.

| Observed in v1.9 | Severity | Change in v2.0 | Linked to | Test |
|---|---|---|---|---|
| Phone pages were long: 1,836 to 2,245 px on the main path at 390 px. Help, words and footer took about 600 px of that (I-112) | 2 | Parts that the next step does not need are in closed folds. The header and the footer are shorter | HL-05 | T-162 to T-166 |

| Page at 390 px | v1.9 | v2.0 |
|---|---|---|
| Start | 1,877 | 1,339 |
| Device list | 1,836 | 1,193 |
| Device (camera) | 1,891 | 1,429 |
| Fix (camera) | 2,245 | 1,487 |
| Result (camera done) | 2,110 | 1,492 |

- **On a phone only:** one fold for help and words, one for the demo parts of the start page, one for the optional parts of the fix page. The risk levels and the record are folded too. The hint of an answer shows once it is chosen.
- **At every width:** the second link back to the device, at the bottom of the fix page, is gone. The one at the top stays.
- **What did not change:** the journey, the rules, the words of the results and the place of the start button.
- **The price:** help, tips and the record now need one more press on a phone.
- **Tests:** 166 (T-162 to T-166 are new; T-109 and the test of the way back look for the new places).

## v1.9 · four small faults from a review of v1.8 (28 Dec 2026)
**Where the evidence comes from:** a review of v1.8, repeated on the page. No participants took part, and no participant has tried v1.9 yet. Severities are proposals for the author to confirm. Log: `docs/iteration/v1.9-check-log.md`.

| Observed in v1.8 | Severity | Change in v1.9 | Linked to | Test |
|---|---|---|---|---|
| "I've done the steps" chosen first, then only some steps ticked: the answer was cleared without a word (I-108) | 2 | A note says that it was cleared and why. It stays until there is an answer | HL-03 | T-157, T-158 |
| After copying the message for a helper, "Copied" could sound like "sent" (I-109) | 2 | "Copied, not sent. Paste it into a message to the person who can help." The record keeps its own words | HL-09 | T-159 |
| "Send that person the message below" did not say who (I-110) | 2 | "the person who has the app or the password", or "whoever looks after the router, such as a landlord" | HL-09 | T-160 |
| After the last device, the heading named only that device (I-111) | 1 | "Living room TV done. No required step is left in Flat share.", only when every required step of every flagged device is ticked. The line below no longer repeats it | HL-04 | T-151, T-161 |

- **What counts as finished did not change.**
- **Tests:** 161 (T-157 to T-161 are new; T-108, T-148 and T-151 expect the new words).

## v1.8 · two optional steps from the NCSC pages (27 Dec 2026)
**Where the evidence comes from:** the fix steps compared with the two NCSC pages. No participants took part. Severities are proposals for the author to confirm. Log: `docs/iteration/v1.8-check-log.md`.

| Observed in v1.7 | Severity | Change in v1.8 | Linked to | Test |
|---|---|---|---|---|
| The NCSC says to reset a device if you think someone has taken control of it. The camera shows signs of that, and its steps did not mention a reset (I-106) | 2 | Optional step on the camera: reset it first, then do steps 1 and 2 | HL-03 | T-154, T-156 |
| The NCSC names port forwarding together with UPnP. The speaker's steps named only UPnP (I-107) | 2 | Optional step on the speaker: turn off port forwarding unless you need it, and what may stop working | HL-03 | T-155, T-156 |

- **What counts as finished did not change:** both are under "Also worth doing (optional)", without a tick box.
- **The reset is on the camera only:** the TV, the speaker and the plug show no sign that someone controls them, so they do not mention a reset.
- **Tests:** 156 (T-154 to T-156 are new; T-79 now looks at the required steps only, because the speaker had no optional step before).

## v1.7 · the result names what is still open (27 Dec 2026)
The need for this change and its effect have not been confirmed with users. Log: `docs/iteration/v1.7-check-log.md`.

- **Observed in v1.6:** after the first of two devices, the heading said "Steps done: Hallway camera". The other device was named only in the text below it (I-104).
- **Evidence:** the result page itself, and T-150, which fails on v1.6.
- **Severity:** 2, a proposal for the author to confirm.
- **Change:** the heading and the page title now say "Hallway camera done. Living room TV still needs attention.", and the reverse in the other order. With two or more open, they give the number. After the last device, they still say "Steps done: ...". The other three answers keep their headings. The heading of this page is smaller on a phone, because the new one is longer.
- **Linked to:** HL-04.
- **Also fixed:** the link to the NCSC page on smart cameras, on the camera and the speaker, led to "Page not found" (checked on 27 December). It now opens the current web page instead of the old PDF (I-105, severity 2 proposed, HL-03). No step changed.
- **Tests:** 153 (T-150 to T-153 are new, and the test of the confirmation expects the new heading).
- **Next test:** ask people what is left to do after the first device.

## v1.6 · cases written from the risks, before any was run (24 Dec 2026)
**Where the evidence comes from:** ten new cases (TC-32 to TC-41) written from the stories and the threat model and saved before the first run, and a review of v1.5.
No participants took part. Severities are proposals for the author to confirm. Log: `docs/iteration/v1.6-check-log.md`.

| Observed in v1.5 | Severity | Change in v1.6 | Linked to | Test |
|---|---|---|---|---|
| The steps said what to do, not where to look (I-69); the router step was long (I-56) | 2 | "How to do step 2" under every required step, outside the label of the tick box | HL-03 | T-101 |
| An answer that was not saved was lost on leaving (I-66) | 2 | It is there on return, and the page says that it is not saved | HL-03 | T-102 |
| An answer chosen but not checked was called "skipped" (I-63) | 2 | It counts as tried | HL-02 | T-103 |
| A name with an invisible character was refused with an empty reason (I-67, caused by the fix for I-43) | 2 | "Device name has a hidden character" | HL-03 | TC-35, T-104 |
| Four sentences had more than 20 words (I-68) | 1 | Shorter sentences | plain language | TC-40, T-105 |
| The reference meant nothing to an adviser, because nothing is sent (I-71) | 2 | "If you call, say:" with the reference and the names of the steps done and not done | HL-04 | T-106 |
| The start page offered to continue with one household only, even if two were unfinished (I-72) | 1 | One link for each | HL-01 | T-107 |
| The first household was half hidden on a phone (I-70) | 1 | Shorter start page | HL-01 | screenshot |
| The sentence to read out ignored the name the user gave (I-73) | 1 | It uses that name | HL-04 | T-106 |
| Nothing said what to do with a risky device in the meantime (I-74) | 2 | "If you can do without the device, switch it off until this is done" on the fix page (own advice, not NCSC) | HL-03 | T-106 |
| The activity record could show a later time than the check (I-75) | 1 | "Last night, 03:12" | HL-02 | screenshot |
| On the result page, the fixed button covered what is left (I-77) and the green panel could suggest "safe" (I-78) | 2 | White panel: what is left, then the main button, then the reference; nothing fixed to the screen | HL-04 | T-82 |
| A skipped optional question looked unfinished (I-79); a sentence said that the message has everything an adviser needs (I-80) | 1, 2 | The stage is ticked; reworded | HL-02, HL-09 | T-58, read |
| The device list still turned green when every step was done, and no page said that nothing was left (I-81) | 2 | White panel; A sentence that nothing is left, and that this does not prove safety | HL-04 | T-108 |
| The fix page of the camera was 3,067 px long on a phone, and the fixed button covered the steps before there was an answer to save (I-82) | 2 | 2,343 px: tips and glossary folded, shorter hints; the button stays in view only once an answer is chosen | HL-03 | T-109 |
| "Nothing is left to do" ignored the optional tips (I-83) | 1 | "No required step is left." | HL-04 | T-108 |
| The result covered only the last device, so nobody could read out the state of the whole home; the help message quoted a reference that an adviser cannot look up (I-85) | 2 | "Your record": every flagged device with its steps done and not done, ready to copy; the reference left the help message | HL-04, HL-09 | T-110 |
| Messages during the check change too fast for a screen reader (I-76) | 2 | The title of the device list now says the result. Open until someone hears it | HL-05 | T-111 |
| The device page was 2,329 px long on a phone (I-86) | 1 | 1,882 px: the optional question is folded | HL-02 | measured |
| A finished device still had a green card on the list, like the green panel of I-78 (I-84) | 1 | White card; only the label "Steps done" is green | HL-04 | read |

| On a laptop, the fix and result pages were the phone column with a help box beside it: Save ended 1,420 px down, the record 989 px down (I-87) | 2 | Two columns: steps beside answers, outcome beside record. Save ends at 997 px, the record at 614 px (camera, 1280 px wide) | HL-03, HL-04 | measured |
| With storage blocked, the answer travelled in the page address, which the web host can log (I-88) | 2 | It stands after the `#`, which browsers do not send. `privacy.html` and ADR-004 say so | HL-06 | T-126 |
| The start page promised "a reference to quote" that no adviser can look up; "nothing else is needed here" was too strong (I-89) | 1 | "a record you can read out"; sentence removed; the reference is a small line under the record | HL-04 | read |
| The fixed button covered evidence on a laptop and the second household on a phone (I-90) | 1 | The button stands after the explanation and nothing is pinned on the device page; on the start page it stays in view only after a choice | HL-01, HL-02 | T-129 |

- **25 December, three last fixes found in review:** the error names every missing step at once (I-91); the help message is a numbered list and keeps "if it is offered" (I-92); the result page says that anyone who uses the browser can open the record, and has "Delete all saved answers" (I-93). The advice to switch a device off now says to turn it on for the steps. A wrong answer to the optional question is no longer brought up on the result page, and each message of the check lasts a second (I-76).
- **Later on 25 December:** fourteen cases written from the requirements only, `docs/iteration/independent-cases-plan.md`. 13 passed on the first run. NT-13 found that a finished device no longer showed its risk (I-94): the list now says "Risk at the check: Medium" (T-137). A review also found a green tag and green square on a Low risk (I-95, now black on white) and steps out of order in the help message (I-96, T-138). On a phone, "How it works" and, after "I can't", the full record are now folded.
- **Later on 25 December:** "I can't do one of the steps" took one step only, and the result then suggested that the user could do the others (I-97). It now asks if there is another step, and writes one message for each helper. "Steps done on 0 of 2 devices" stands under the title there too.
- **Last change on 25 December:** with a step that cannot be done, the fix page was very long on a phone and the pinned button covered its questions (I-98). The optional name and the question about a second step are now folded, and the button is pinned only when every question has an answer. "Save my answer" ends 2,251 px down instead of 2,543 (Kitchen speaker, 390 px wide). The record shows "Done" and "Not done" on their own lines.
- **First screen of a laptop (I-99):** the households stand in one row, and the note about the simulated AI comes after the button, so "Check this network" and "See how to fix it" are in view at 1280×900.
- **27 December, four small faults found in a walk of the published site at phone size (390 px, emulated; no participants):** "I can't do one of the steps" promised to ask which step even when only one was left (I-100, T-147); when copying the record was blocked, the page called it "the message" (I-101, T-148); the icons of the titles on the privacy page stood too high and touched the words (I-102, screenshot); "Received the message" on the start page is now "Got this alert" (I-103, T-149). The main button of the start page still ends below the first screen of a phone; it was left there on purpose, so that "Is a message like this real?" stays open.
- **Tests:** 149 (T-101 to T-149 new; T-17, T-40, T-54, T-58, T-72, T-76, T-81, T-82 and T-89 changed with the pages). The first 146 also passed in Firefox and in WebKitGTK before the fixes of 27 December; T-147 to T-149 were run in Chrome only.
- **Testing the tests:** `checks/mutants.js` plants one small fault at a time. The first 111 tests caught 33 of 60. After T-112 to T-124 they caught 50 of the same 60 and 29 of 40 others. T-125 covers one more. Then 128 tests caught 43 of 60 new faults (seed 7), and 135 tests 47 of 60 others (seed 11).
- **Still open:** I-7 and I-19 (severity 3), I-6 (unknown), I-9 (deferred), I-58.

## v1.5 · faults that 86 passing tests did not find (23 Dec 2026)
**Where the evidence comes from:** ten simulated walkthroughs, with no real people: five user profiles on v1.4, and the same tasks again on v1.5.
There were **no** participants, and nothing here is usability evidence. Severities are proposals for the author to confirm. Log: `docs/iteration/v1.5-check-log.md`.

| Observed in v1.4 | Severity | Change in v1.5 | Linked to | Test |
|---|---|---|---|---|
| A lodger without router access was sent to the provider, not to the landlord (I-47) | 3 | "Someone else looks after the router, such as a landlord"; the provider's text says to ask the person who pays the bill first | HL-09 | TC-27, T-88 |
| The message to a flatmate asked for one of two steps in the same app (I-48, caused by the fix for I-26) | 3 | The message holds every step left that this person can do | HL-09 | TC-28, T-87, combination rule 7 |
| Feedback on a wrong answer was hidden behind the button bar (I-49) | 3 | It scrolls into view | HL-02 | TC-29, T-89 |
| The next question opened below the screen (I-50) | 2 | It scrolls into view | HL-09 | TC-30, T-90 |
| After the last tick, an old answer stayed chosen (I-51) | 2 | The last tick chooses "I've done the steps" and says so | HL-04 | T-91 |
| The list did not show ticked steps (I-52), the fix page did not say what was wrong (I-55) | 2 | "1 of 2 steps ticked"; "HomeLens found: ..." | HL-03 | T-92, T-94 |
| "Ask Brightline" did not say how (I-53); a device waiting for help was offered as the next one (I-54) | 2 | "Call the number on your bill"; the waiting device is named instead | HL-09 | T-88, T-93 |
| The router step was one long sentence (I-56) | 2 | Short sentences | plain language | read |
| Two tabs disagreed (I-57) | 2 | Pages load again when another tab saves | HL-04 | script, two tabs |
| Hints were announced twice (I-59) | 1 | Hints are part of the label | HL-05 | T-95 |
| Found in v1.5: a tick taken back left a step chosen that the user never chose (I-60) | 3 | The page asks again | HL-09 | TC-31, T-97 |
| Found in v1.5: no sign of unfinished work on the start page (I-61); the answer missing on return (I-62) | 2 | "Carry on with Flat share: 1 device left"; the answer is there | HL-01, HL-03 | T-99, T-100 |

- **Tests:** 100 (T-87 to T-100 new). They also pass in Firefox and in WebKitGTK.
- **Learned:** a test can lock in a wrong rule. T-54 checked that the message held one step only, and the rule itself was wrong when one person holds two.
- **Still open:** I-56 and I-58 in part, I-63 (an answer that is chosen but not checked), I-66 (an unsaved answer is lost on leaving), I-19, I-6, I-9.

## v1.4 · faults that 60 passing tests did not find (23 Dec 2026)
**Where the evidence comes from:** three more reviews of v1.3, which had passed all its tests. The faults found became test cases TC-22 to TC-25, which were run on v1.3 first and then on v1.4. v1.3 passed none of them.
No participants took part, so this is **not** usability evidence. Severities are proposals for the author to confirm. Log: `docs/iteration/v1.4-check-log.md`.

| Observed in v1.3 | Severity | Change in v1.4 | Linked to | Test |
|---|---|---|---|---|
| The help message asked for steps the helper cannot do: 6 of 7 step and reason combinations were wrong, such as asking the speaker's maker about the router (I-26) | 3 | The form asks which step is blocked, offers only reasons that fit it, and the message holds that step only. It can be copied | HL-09 | TC-22, T-54, T-55, T-61, T-64, T-66 |
| A High risk marked "expected" stayed on the list, but its own page no longer offered the steps (I-27) | 3 | The device page uses the same rule as the list; the tag says "Expected, steps left" | HL-04 | TC-23, T-62 |
| Nothing helped the user tell a real alert from a fake one (I-28) | 3 | "Is a message like this real?" on the start page; the sample alert has no link | HL-01, threat model | TC-24, T-63 |
| "1 of 9 devices need attention", "1 of 1 left" (I-29) | 1 | Words for one and for many | plain language | T-65 |
| Ticks were lost if the user left the page before saving (I-30) | 2 | Each tick is saved at once. Taking a tick away reopens a device that was "done" | HL-03, HL-04 | TC-25, T-67, T-68 |
| "See how to fix it" was 1,699 px down on a phone (I-11) | 2 | The button stays in view at the bottom of the window at every width. Keyboard focus is never hidden behind it | HL-03 | scripted check |
| "Do the other step yourself" was shown even when that step needs the same app (I-31) | 2 | Only steps in another place are offered, by name | HL-09 | T-69 |
| Old error messages stayed after a new answer; "expected" with every step ticked still advised doing the steps (I-32) | 1 | A message goes when its own question is answered; separate advice | plain language | T-70 |
| Found in an early build of v1.4: the last step ticked after "I'll do it later" still said "Not fixed yet", and pages disagreed when every step was ticked and "expected" was chosen (I-33) | 2 | Ticking the last step drops the old answer and asks for a new one; every page uses the same rule | HL-04 | T-71, T-74 |
| The reference and the message were missing from the page of an unfinished device, and the reference changed with a new answer (I-34) | 2 | One reference per device; the device page links back to the answer | HL-04, HL-09 | T-71, T-72 |
| Found in an early build of v1.4: after a refused name was corrected, the first press on "Save" was lost on a phone, because the message went and the button moved (I-35) | 2 | The message about a typed name stays until the next save | HL-03 | TC-26, T-75 |
| Found in an early build of v1.4: "Check" was ticked when the question was skipped, and a wrong answer was called "skipped" (I-36, I-23 again) | 1 | Ticked only after a right answer; two different sentences | honest labels | T-58, T-76 |
| The result of a step the user cannot do did not name other steps that need the same person (I-39) | 3 | Every step that is left is named | HL-04, HL-09 | T-79, combination rule 5 |
| With every step ticked and no answer, the list did not say what was missing (I-40) | 1 | "You ticked every step. Open it to save your answer." | HL-04 | T-80 |
| On a phone the first household was below the screen, and on a phone held sideways the main buttons were not in view (I-37) | 2 | Shorter start page; the main button stays in view on the start, device and fix pages, also sideways | HL-01, HL-03 | scripted check |
| The page of a finished device looked unfinished; without storage, "Go back to the steps" lost the ticks (I-38) | 2 | A note and a full progress line; the ticks travel in the address | HL-04 | T-77, T-78 |
| Pages disagreed about progress: the device page and the list ticked "Act" for a Low risk with its step not done, and the device page called a wrong answer "skipped" (I-41, I-36 again) | 2 | One function draws the progress line on every page | honest labels, HL-04 | T-81, combination rule 6 |
| On the result page the main button was below the screen: 1,025 px down on a phone (I-42) | 2 | It stays in view, as on the other pages. When someone's help is needed, it is "Copy the message", and the message comes right after the title | HL-04, HL-09 | T-82 |
| Taking a tick away from a finished device removed the answer without a word (I-44) | 2 | The fix page says that the answer was removed and asks for a new one | HL-04 | T-85 |
| While the re-check ran, a name of 30 wide letters ran off a phone screen (I-45) | 1 | Long names wrap there too | HL-05 | TC-13 |
| The result said "you can still do this step yourself", which HomeLens cannot know, and that support could see the steps left, although HomeLens sends nothing (I-46) | 2 | "This step is separate, so you may be able to do it yourself"; the page says that Brightline is not told | honest labels, HL-09 | read by a reviewer |
| Restarting the camera, one of the steps in Çetin et al. (2019, Appendix B), was missing | 2 | Added under "Also worth doing" | HL-03 | read |
| A refused device name repeated the whole rule (I-43) | 1 | The message names the character, or the length | HL-03 | T-83 |
| On a phone, "Check this network" was 1,308 px down | 2 | The button stays in view at the bottom of the window; the advice on fake messages is open | HL-01 | scripted check |

- **Tests:** 86 (T-53 to T-56 and T-59 widened, T-61 to T-86 new). They also pass in Firefox and in WebKitGTK.
- **Combination check:** four rules were written first, then a script tried 288 combinations. 24 failed in an early build and none after the fix. A fifth rule, added when a reviewer found the gap, failed for 28 combinations and none after the fix. A sixth, on the progress line, failed for 2 and none after the fix.
- **Repeatable:** the scripts are now in `checks/`, with instructions.
- **Learned:** T-54 tried one combination of ticks. A rule with three inputs needs every combination.
- **Still open:** wording not tried with users (I-19); no real screen reader or phone (I-6); reminders out of scope (I-9).

## v1.3 · fixes from an independent review (23 Dec 2026)
**Where the evidence comes from:** a review of v1.2 against the brief and the marking schema, and scripted checks in headless Chrome.
No participants took part, so this is **not** usability evidence. Severities are proposals for the author to confirm. Log: `docs/iteration/v1.3-check-log.md`.

| Observed in v1.2 | Severity | Change in v1.3 | Linked to | Test |
|---|---|---|---|---|
| The journey began with "choose a household", but the problem begins with a provider's message that names no device (I-20) | 3 | The start page opens with a sample Brightline message | HL-01 | T-52 |
| Nothing to choose when a step is impossible: another person has the app, no router login, no such setting (I-21) | 3 | New answer "I can't do one of the steps": who can help, and a message with the steps that person can do and the reference | HL-09 | T-53 to T-55, T-59 |
| A High risk marked "expected" left the "Needs attention" list and filled the progress bar (I-14, second part) | 3 | Above Low risk, only ticked steps take a device off the list; "expected" is never counted as fixed | HL-04, honest labels | T-50, T-57, T-60 |
| The simulated re-check showed a green "Looks normal" (I-22) | 3 | Yellow "simulated" note that says it does not prove the device is safe | HL-04 | T-20 |
| After "I'll do it later" there was no way back to that device, and green ticks beside the next steps (I-23) | 2 | "Go back to the steps" is the main button; arrows, not ticks; next steps fit the answer | HL-03 | T-56 |
| "Check" was ticked although the question was skipped (I-23) | 1 | Ticked only after a right answer | honest labels | T-58 |
| On a phone the fix button was 2,377 px down; on a desktop the width was not used (I-11) | 2 | Explanation first, evidence closed on a phone (button at 1,699 px, link to the steps at 395 px); evidence beside the explanation on a desktop | HL-02 | scripted check |
| A finished device stayed under the heading "Needs attention" while another was open (I-25) | 2 | Two groups on the list: "Needs attention" and "What you did" | HL-04 | T-10 |
| Accented letters were rejected in device names (I-24) | 2 | Letters of any alphabet are accepted; `<`, `>`, `&` and quotes are still rejected | error prevention | T-30 |

- **Tests:** 60 (51 from before, five of them updated for the new rules, plus T-52 to T-60).
- **Still open:** wording not tried with users (I-19); no screen reader, Lighthouse or real phone (I-6); reminders out of scope (I-9).
- **Next test:** usability round 1 on this version.

## v1.2 · fixes from a defect review (21 Dec 2026)
**Where the evidence comes from:** scripted checks in headless Chrome and a code review, both on v1.1.
No participants took part, so this is **not** usability evidence. Severities (1 to 4) are proposals for the author to confirm. An untouched copy of v1.1 is kept outside this folder (`homelens_backup_v1.1`) for the "before" run.
What was run, and what it showed: `docs/iteration/v1.2-check-log.md`.

| Observed in v1.1 | Severity | Change in v1.2 | Linked to | Test |
|---|---|---|---|---|
| "I'll do it later" said "Reminder kept", but no reminder exists (I-2) | 3 | "Not fixed yet", and the page says HomeLens does not send reminders | HL-04, honest labels | T-41 |
| "Marked safe" claimed more than HomeLens can know (I-5) | 3 | "Steps done"; "Expected" is shown in neutral, not green | HL-04 | Act test, T-21 |
| Ticks and device name were lost after coming back (I-10) | 2 | Saved ticks, answer and name are restored | HL-03 | T-43 |
| The page said the advice was checked against NCSC, with no record (I-7) | 3 | Each step names the NCSC page it was compared with, and the fix page links to it. **TODO (author): open both pages and confirm** | HL-02 | T-49 |
| "This is expected" invited people to ignore a default password and turned a High risk green | 3 | New wording; the result says the risk is still there; never green | HL-02 | T-50 |
| Back button: frozen "Checking" screen, old statuses, "Check again" ran in a loop | 3 | Restored pages load again; "Check again" replaces its own page | robustness | scripted check |
| Device cards overlapped at 768 to 870 px wide | 2 | One column until 1024 px | NFR responsive | scripted check |
| Error link "Tick step 2" moved focus to step 1; group errors not linked to their question (I-8) | 2 | Link moves to the missing step; `aria-describedby` on the group | WCAG 3.3.1 | T-42 |
| No way to change a saved answer | 2 | "Change what I did" on the device page | heuristic 3 | T-47 |
| A hand-written result link looked like a real result (I-4) | 1 | Accepted only when the browser cannot save | ADR-004 | T-44 |
| Damaged saved data broke the list or the result page | 2 | Every saved field is checked when it is read | robustness | T-45 |
| Curly apostrophes from phone keyboards were rejected | 2 | Accepted and stored as straight ones | error prevention | T-43 |
| "See how to fix it" was a long scroll away on a phone (I-11) | 2 | "Go straight to the steps" link near the top, on small screens | HL-03 | scripted check |
| Long names, 200% text and narrow screens caused sideways scroll or broken words | 2 | Text wraps; the journey steps wrap | WCAG 1.4.4, 1.4.10 | scripted check |
| Logo link 22 px high (I-3); focus ring hidden on two results (I-12) | 1 | 44 px target; ring visible | WCAG 2.5.8, 2.4.7 | scripted check |
| Privacy page claimed screen-reader support and that nothing leaves the browser | 2 | Says what was tested, what was not, and what a web host can see | honest labels | wording check |
| Help pointed to a chat that does not exist; "Help" link landed on the wrong section | 2 | Says there is no real support line; link goes to the help box | HL-04 | wording check |
| Flagged devices were not sorted by risk | 1 | Open devices first, then highest risk | HL-01 | T-48 |
| "Demo reset" message showed when nothing had been cleared | 1 | Shown only when the results are gone | F-15 | T-46 |

- **Tests:** 51 (39 from before, one of them updated for the new "Steps done" title, plus T-40 to T-51).
- **After two more reviews of v1.2:** "Act" has no tick after "Not fixed yet"; no promise of "proof"; plainer wording in the evidence and router step; saving the same answer keeps its
  reference (T-51); a fixed device says its evidence is from before the steps.
- **Still open:** real reminders stay out of scope (I-9, ADR-001); no screen reader, Lighthouse or real phone yet (I-6).
- **Next test:** the author repeats the failed v1.1 cases on v1.2, then usability round 1 with real people.

## v1.1 · visual redesign, "home condition report" (21 Dec 2026)
- **Observed:** v1.0 looked like a generic template app (blue header bar, pill badges, identical rounded cards, purple "AI" panel with a sparkle icon). Owner feedback: it read as template output, not a trustworthy service.
- **Evidence:** before/after screenshots in `docs/iteration/` (v1.0-* vs v1.1-*, phone 390 px and desktop 1280 px).
- **Severity:** Medium (trust and clarity, not function).
- **Change:** new visual world documented in `DESIGN.md`. The check now reads like a UK home survey report: white report sheet on a grey-green desk, ruled sections instead of floating cards, numbered condition boxes for risk (1 low, 2 medium, 3 high, always with the word), a "SAMPLE DATA" stamp, highlighter-yellow marking for everything simulated (explanation panel, notices) and for the focus ring, a segmented Find/Check/Act/Confirm rule, a house-and-lens logo mark. Only `styles.css`, the logo in the six pages, one icon in `app.js` and the version number changed; wording, behaviour and ids are untouched.
- **Linked to:** NFR trust/clarity; WCAG 2.2 AA.
- **Next test:** 39/39 tests pass; axe-core 0 violations on 8 page states at 390 and 1280 px. Still to do: ask 2–3 interviewees which version they trust more (counts as the before/after iteration evidence only if done with real people).

## v1.0 · full MVP build from the design and functional specs (21 Dec 2026)
Built from `docs/specs/DESIGN_SPEC.md` and `docs/specs/FUNCTIONAL_SPEC.md`. No usability evidence yet: wording of
explanations, teach-back questions and fix steps is still **placeholder** (marked in `data.js`).
- **Simulated check (F-02/F-03):** 4-stage progress with cancel; failure via *Demo controls* or `?simulate=error`, with
  *Try again* / *Choose another household*. `?fast=1` and the test runner make it instant.
- **Device list (F-04):** "Checked HH:MM today" line, "All issues resolved" panel, device icons, risk meter (text + bars),
  "Looks normal" heading, *Check again* (F-25), "What the risk levels mean" aside.
- **Device page (F-06–F-08):** evidence rows labelled by kind of activity with a one-line summary; table stacks on phones
  (keeps table semantics + ARIA roles); Simulated AI panel with disclosure; **teach-back question** (attempts saved,
  does not block the fix).
- **Fix page (F-09):** only required steps are checkboxes, with a live "x of y required steps ticked" counter; optional
  steps are a tip list; choice tiles; button "Save what I did".
- **Done page (F-12/F-13):** icon, simulated re-check with loading and (`?simulate=error`) failure + retry, reference box,
  household progress bar, teach-back line, "Fix the next device".
- **Robustness (F-15–F-18):** reset notice; storage-unavailable notice and URL fallback; "looks normal" page for normal
  devices; not-found for missing ids; `<noscript>` message and loading skeletons on every page.
- **Scope and privacy (F-19/F-20/F-26):** "About this demo" panel; footer with version, simulated-demo notice and Reset as
  a button; privacy page rewritten (9 sections + accessibility statement).
- **Design system:** one token set, header pill + byline, mobile nav, journey progress indicator, inline SVG icons
  (no requests), forced-colours and reduced-motion rules.
- **Code:** pure functions extracted for unit tests; state schema v2 with a tolerant loader (ADR-004).
- **Tests:** 39 in `tests.html` (13 original unchanged + T-14 to T-39), all passing in headless Chrome.
- **Fixed before release (I-1):** after a right teach-back answer, keyboard focus was lost because the button disappeared.
  Focus now moves to the result. Regression test added later, in v1.2 (T-40).

## v0.1 · first working slice (scaffold)
- Find → Check → Act → Confirm built from the M40707 starter kit.
- Three sample households (one with no issues), four flagged devices.
- Error states: no household chosen; no outcome chosen; required step not ticked; invalid device name; unknown link.
- tests.html: 13 acceptance tests, all passing.

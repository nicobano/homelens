# Ten cases written from the risks, before any was run

Written on 24 December 2026, 00:03 UTC, from the stories and the threat model, for v1.5. No case was run before this file was saved. TC-17 to TC-31 were written after a fault had been seen; these were not.

| ID | Risk | Steps | Expected |
|---|---|---|---|
| TC-32 | The list forgets or repeats work (HL-04) | Finish the camera. Press "Check again" | The camera stays under done, the TV stays open, "1 of 9" |
| TC-33 | A changed answer leaves a false "done" (HL-04) | Finish the camera. Go back, untick step 2, choose "I'll do it later", save | Result, device page and list all say it is open; the reference is the same |
| TC-34 | Private details leave in a message (HL-06) | Speaker: every step and reason. Read the message to copy | No time, no server and no login record in it |
| TC-35 | A name that hides or reverses text (threat model) | Save names with a right-to-left mark, a zero-width space and an emoji | Each is refused with a message |
| TC-36 | Someone edits the saved data (threat model) | Put HTML in the saved name, then open list, device and result | Shown as text or dropped; no element is created and no script runs |
| TC-37 | Status is lost without colours (HL-05) | Forced colours on. Open list and result | Every status has a word and a visible border |
| TC-38 | Two presses make two results (HL-04) | Press Save twice, fast | One result page, one reference, the same on the list |
| TC-39 | An old check opens a page later (HL-01) | Start, cancel, choose another household, start again | Only the second household opens, once |
| TC-40 | Long sentences hide the point (HL-02, HL-03) | Read explanation and steps of the four flagged devices | No sentence over 20 words |
| TC-41 | Zoom leaves no room to read (HL-05) | 1280x1024 at 400%, which is 320x256. Open device, fix and result | The fixed bar takes less than a third of the height, and nothing scrolls sideways |

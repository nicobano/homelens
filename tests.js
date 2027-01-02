// ==========================================================================
// tests.js: acceptance tests for HomeLens, written from Given / When / Then.
// Each test starts fresh (runner.js clears saved results first).
// Expected values come from data.js, so the tests still work if you
// change the wording or the sample households.
// ==========================================================================
// Test mode: the app frame reads this through window.parent (F-02 AC5), so the
// simulated check and re-check run instantly. T-14 slows it down on purpose.
window.HL_TEST = { fastScan: true, scanStepMs: 0 };

const H1 = HOUSEHOLDS[0];                                    // has flagged devices
const CLEAN = HOUSEHOLDS.find((h) => !h.devices.some((d) => d.state === "attention"));
const FLAGGED = H1.devices.filter((d) => d.state === "attention");
const attention = (n) => (n === 1 ? APP.attentionCount.one : APP.attentionCount.many).replace("{n}", n).replace("{total}", H1.devices.length);
const CAM = FLAGGED[0];
// Inside a closed fold, however deep, a part cannot be seen
const shown = (app, sel) => {
  for (let d = app.find(sel).parentElement.closest("details"); d; d = d.parentElement.closest("details")) if (!d.open) return false;
  return true;
};
const tickRequired = async (app, device) => {
  for (const s of device.steps.filter((x) => x.required)) await app.choose("#step-" + s.id);
};

// --- Entry ------------------------------------------------------------------
test("Entry: every sample household can be chosen", async (app) => {
  await app.open("index.html");
  expect(app.all("input[name=household]").length).toBe(HOUSEHOLDS.length);
});

test("Error: checking without a chosen home shows an error and moves focus to it", async (app) => {
  // Given I am on the start page and, somehow, no home is chosen
  await app.open("index.html");
  app.all("input[name=household]").forEach((r) => (r.checked = false));
  // When I press the button
  await app.click("button[type=submit]");
  // Then I stay on the page, see the error summary, focus is on it, and the question is open
  expect(app.page()).toBe("index.html");
  expect(app.text("#error-summary")).toContain(APP.errorChooseHousehold);
  expect(app.focused().id).toBe("error-summary");
  expect(shown(app, "#households")).toBe(true);
});

// --- Find -------------------------------------------------------------------
test("Find: the household I choose decides what I see", async (app) => {
  await app.open("index.html");
  await app.choose("#household-" + H1.id);
  await app.click("button[type=submit]");
  expect(app.page()).toBe("network.html");
  expect(app.text("#attention-count")).toBe(attention(FLAGGED.length));
  expect(app.all("#flagged .device").length).toBe(FLAGGED.length);
});

test("Find: a household with no issues says everything looks normal", async (app) => {
  await app.open("network.html?h=" + CLEAN.id);
  expect(app.text("#all-clear")).toBe(APP.allClearTitle);
});

// --- Check ------------------------------------------------------------------
test("Check: a flagged device shows what was seen and a labelled simulated explanation", async (app) => {
  await app.open("network.html?h=" + H1.id);
  await app.click("#flagged .device");
  expect(app.page()).toBe("device.html");
  expect(app.text("#page-title")).toBe(CAM.name);
  expect(app.all("#seen tbody tr").length).toBe(CAM.seen.length);
  expect(app.text("#ai-label")).toMatch(/simulated/i);
});

// --- Act: errors --------------------------------------------------------------
test("Error: saving without choosing what I did shows an error", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await app.click("button[type=submit]");
  expect(app.page()).toBe("fix.html");
  expect(app.text("#error-summary")).toContain(APP.errorChooseOutcome);
});

test("Error: 'I've done the steps' without ticking a required step names the missing step", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await app.choose("#outcome-fixed");
  await app.click("button[type=submit]");
  expect(app.page()).toBe("fix.html");
  const req = CAM.steps.filter((s) => s.required).map((s, i) => i + 1);
  expect(app.text("#error-summary")).toContain("Tick steps " + req.slice(0, -1).join(", ") + " and " + req[req.length - 1] + " if you have done them");   // every missing step at once
});

test("Security: a device name containing HTML is rejected and never added to the page", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await tickRequired(app, CAM);
  await app.choose("#outcome-fixed");
  app.find("#device-name").value = '<img src=x onerror="window.pwned=1">';
  await app.click("button[type=submit]");
  expect(app.page()).toBe("fix.html");
  expect(app.text("#error-summary")).toContain("Device name cannot include: <");
  expect(app.all("main img").length).toBe(0);
});

// --- Act + Confirm ------------------------------------------------------------
test("Act: doing the steps gives me a confirmation and a reference, and focus moves to it", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await tickRequired(app, CAM);
  await app.choose("#outcome-fixed");
  await app.click("button[type=submit]");
  expect(app.page()).toBe("done.html");
  expect(app.text("#done-title")).toBe(CAM.name + ": steps done. Did it work?");
  expect(app.text("#reference")).toMatch(/^HL-\d{5}$/);
  expect(app.focused().id).toBe("done-title");
});

test("Confirm: my device list remembers what I did", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#attention-count")).toBe(attention(FLAGGED.length - 1));
  expect(app.all("#answered .tag-fixed").length).toBe(1);            // under "What you did"
  expect(app.all("#still-open .tag-fixed").length).toBe(0);          // never under "Needs attention"
});

test("Way out: the back link on the fix page changes no answer", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await app.click("#back");
  expect(app.page()).toBe("device.html");
  await app.open("network.html?h=" + H1.id);
  expect(app.all("#flagged .tag-attention").length).toBe(FLAGGED.length);
});

// --- Robust and accessible ----------------------------------------------------
test("Robust: a wrong link gives a helpful message", async (app) => {
  await app.open("device.html?id=does-not-exist");
  expect(app.text("h1")).toMatch(/could not find/i);
});

test("Accessible: every form control on the fix page has a label", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  app.all("input, select, textarea").forEach((n) => {
    const label = [...(n.labels || [])].map((l) => l.textContent.trim()).join("");
    expect(label.length > 0).toBeTrue("A " + n.type + " field has no label");
  });
});

// ==========================================================================
// v1.0 tests (T-14 to T-39, see docs/specs/FUNCTIONAL_SPEC.md section 9)
// ==========================================================================
const W = () => app.doc.defaultView;                         // the app frame's window
const TV = FLAGGED[1];
const SAVED = () => JSON.parse(localStorage.getItem("m40707-homelens") || "{}");
const low = (s) => String(s).toLowerCase();
const wrongOption = (d) => d.teachBack.options.find((o) => o.value !== d.teachBack.answer).value;
const saveFix = async (app, device, outcome) => {
  await app.open("fix.html?id=" + device.id);
  if (outcome === "fixed") await tickRequired(app, device);
  await app.choose("#outcome-" + outcome);
  await app.click("button[type=submit]");
  if (outcome === "fixed") {                                           // and the person saw that it worked (v3.0)
    await app.choose("#worked-yes");
    await app.click("#worked-form button");
  }
};
const ALL_FLAGGED = HOUSEHOLDS.flatMap((h) => h.devices.filter((d) => d.state === "attention"));

// --- Scan (F-02, F-03) ----------------------------------------------------------
test("T-14 Scan: the simulated check shows its progress, then opens the device list", async (app) => {
  window.HL_TEST.fastScan = false; window.HL_TEST.scanStepMs = 150;
  try {
    await app.open("index.html");
    await app.choose("#household-" + H1.id);
    const l = loaded();
    app.find("button[type=submit]").click();
    expect(app.find("#scan").hidden).toBe(false);
    expect(app.text("#scan-status")).toContain("Step 1 of 4");
    app.find("#scan-progress");
    expect(app.text("#scan")).toContain("Simulated");
    await l;
    expect(app.page()).toBe("network.html");
  } finally { window.HL_TEST.fastScan = true; window.HL_TEST.scanStepMs = 0; }
});

test("T-15 Error: a failed check says so, takes focus, and 'Try again' finishes it", async (app) => {
  await app.open("index.html?simulate=error");
  await app.choose("#household-" + H1.id);
  await app.click("button[type=submit]");
  expect(app.text("#scan-error")).toContain(APP.scanErrorTitle);
  expect(app.focused().id).toBe("scan-error");
  expect(app.doc.title).toMatch(/^Error:/);
  await app.click("#scan-retry");
  expect(app.page()).toBe("network.html");
});

test("T-16 Error: the demo toggle makes the check fail, and retry turns it off", async (app) => {
  await app.open("index.html");
  await app.choose("#household-" + H1.id);
  await app.choose("#simulate-error");
  await app.click("button[type=submit]");
  expect(app.find("#scan-error").hidden).toBe(false);
  const l = loaded();
  app.find("#scan-retry").click();
  expect(app.find("#simulate-error").checked).toBe(false);
  expect(app.text("#simulate-error-hint")).toContain(APP.simulateErrorOff);
  await l;
  expect(app.page()).toBe("network.html");
});

// --- Teach-back (F-08) ------------------------------------------------------------
test("T-17 Teach-back: no answer shows an error; a wrong answer gives a hint", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  app.find("#teachback-details").open = true;     // folded on a narrow screen
  await app.click("#teachback-form button[type=submit]");
  expect(app.text("#error-summary")).toContain(APP.errorChooseAnswer);
  expect(app.focused().id).toBe("error-summary");
  await app.choose("#tb-" + wrongOption(CAM));
  await app.click("#teachback-form button[type=submit]");
  expect(app.find("#teachback-result").classList.contains("feedback-wrong")).toBeTrue("Expected class feedback-wrong");
  expect(app.text("#teachback-result")).toContain(CAM.teachBack.hint);
  expect(SAVED().devices[CAM.id].teachBack.attempts).toBe(1);
});

test("T-18 Teach-back: the right answer is confirmed, saved, and shown again on return", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  await app.choose("#tb-" + CAM.teachBack.answer);
  await app.click("#teachback-form button[type=submit]");
  expect(app.text("#teachback-result")).toContain("Correct");
  expect(SAVED().devices[CAM.id].teachBack.correct).toBe(true);
  expect(SAVED().devices[CAM.id].teachBack.firstTry).toBe(true);
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#teachback-result")).toContain("Correct");
  expect(app.find("#tb-" + CAM.teachBack.answer).disabled).toBe(true);
  // a teach-back answer alone does not change the device's status
  await app.open("network.html?h=" + H1.id);
  expect(app.all("#flagged .tag-attention").length).toBe(FLAGGED.length);
});

// --- Fix checklist (F-09) ---------------------------------------------------------
test("T-19 Act: the error names the last missing required step; optional steps are tips", async (app) => {
  const spk = findDeviceIn("spk2");
  const req = spk.steps.filter((s) => s.required);
  await app.open("fix.html?id=" + spk.id);
  for (const s of req.slice(0, -1)) await app.choose("#step-" + s.id);
  await app.choose("#outcome-fixed");
  await app.click("button[type=submit]");
  expect(app.text("#error-summary")).toContain("Tick step " + req.length);
  await app.open("fix.html?id=" + CAM.id);
  const optional = CAM.steps.filter((s) => !s.required);
  expect(app.all("#extra-steps li").length).toBe(optional.length);
  optional.forEach((s) => expect(app.all("#step-" + s.id).length).toBe(0));
  expect(app.text("#steps-progress")).toContain("0 of " + (CAM.steps.length - optional.length));
});

// --- Re-check (F-13) ---------------------------------------------------------------
test("T-20 Confirm: the simulated re-check reports no unusual activity; a failed re-check can be retried", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.open("done.html?id=" + CAM.id);
  await wait(50);
  expect(app.text("#recheck")).toBe(CAM.worked.signal);
  expect(app.all("#recheck .tag-ok").length).toBe(0);
  expect(typeof SAVED().devices[CAM.id].recheckedAt).toBe("string");
  // T-20b
  await app.open("done.html?id=" + CAM.id + "&simulate=error");
  await wait(50);
  expect(app.text("#recheck")).toContain(APP.recheckError);
  expect(app.all("#recheck button").length).toBe(1);
  expect(app.text("#reference")).toMatch(/^HL-\d{5}$/);
});

// --- Network (F-04 AC5) ------------------------------------------------------------
test("T-21 Find: when every flagged device is dealt with, the list says all issues are resolved", async (app) => {
  await saveFix(app, CAM, "fixed");
  await saveFix(app, TV, "expected");
  await app.open("network.html?h=" + H1.id);
  app.find("#all-resolved");
  expect(app.text("#attention-count")).toBe(attention(0));
});

// --- Reset (F-15) -------------------------------------------------------------------
test("T-22 Reset: resetting clears saved results and says so", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.click("#reset");
  await app.click("#reset-yes");
  expect(app.page()).toBe("index.html");
  await new Promise((r) => setTimeout(r, 300));                                  // the words arrive just after loading, so they are read aloud
  expect(app.text("#reset-notice")).toContain(APP.resetNotice);
  await app.open("network.html?h=" + H1.id);
  expect(app.all("#flagged .tag-attention").length).toBe(FLAGGED.length);
});

// --- Robust links (F-16, F-17) ----------------------------------------------------------
test("T-23 Robust: a missing id is not found; a normal device says it looks normal", async (app) => {
  await app.open("device.html");
  expect(app.text("h1")).toMatch(/could not find/i);
  expect(app.doc.title).toContain("Not found");
  await app.open("device.html?id=lap1");
  expect(app.text("h1")).toContain("looks normal");
  await app.open("fix.html?id=lap1");
  expect(app.all("#fix-form").length).toBe(0);
  expect(app.text("h1")).toContain("looks normal");
});

test("T-24 Robust: a result that was never saved, or a forged one, is not shown", async (app) => {
  await app.open("done.html?id=" + CAM.id);
  expect(app.text("h1")).toMatch(/could not find/i);
  await app.open("privacy.html");   // a new # alone does not load the page again
  await app.open("done.html?id=" + CAM.id + "#outcome=fixed&ref=" + encodeURIComponent("<b>x</b>"));
  expect(app.text("h1")).toMatch(/could not find/i);
  expect(app.all("main b").length).toBe(0);
});

test("T-25 Unit: storage check and the no-storage fallback link", async (app) => {
  await app.open("index.html");
  expect(W().storageAvailable({ setItem() { throw new Error("blocked"); }, removeItem() {} })).toBe(false);
  expect(W().storageAvailable(W().localStorage)).toBe(true);
  expect(JSON.stringify(W().parseFallbackResult("cam1", "#outcome=fixed&ref=HL-12345&done=s5,s1,s2&worked=yes"))).toBe(JSON.stringify({ outcome: "fixed", ref: "HL-12345", steps: ["s5", "s1", "s2"], worked: "yes" }));
  expect(W().parseFallbackResult("cam1", "#outcome=fixed&ref=HL-12345&done=s1")).toBe(null);          // "done" with a step missing
  expect(W().parseFallbackResult("cam1", "#outcome=hacked&ref=HL-12345")).toBe(null);
});

// --- Scope and privacy (F-18, F-19, F-20) ----------------------------------------------
test("T-26 Every page has a no-JavaScript message and the sample-data footer", async (app) => {
  for (const p of ["index.html", "network.html?h=h1", "device.html?id=cam1", "fix.html?id=cam1", "done.html?id=cam1", "privacy.html"]) {
    await app.open(p);
    expect(app.all("noscript").length > 0).toBeTrue("No noscript on " + p);
    expect(app.text("footer")).toContain("Sample data only");
    expect(app.text("footer")).toContain("v" + APP.version);
  }
});

test("T-27 Entry: 'About this demo' says what is simulated, what works and what is out of scope", async (app) => {
  await app.open("index.html");
  const t = app.text("#about-demo");
  expect(t).toContain("Simulated");
  expect(/Operational|Works/.test(t)).toBeTrue("No operational heading");
  expect(t).toContain("Out of scope");
  expect(t.toLowerCase()).toContain("real traffic");
});

test("T-28 Privacy: the page covers collection, storage, people and a real version", async (app) => {
  await app.open("privacy.html");
  const h2 = app.all("main h2").map((n) => n.textContent.trim()).join(" | ");
  ["What we collect", "What is stored", "Devices, not people", "A real version"].forEach((s) => expect(h2).toContain(s));
});

test("T-29 Check: every evidence row is labelled with its kind, after a one-line summary", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  const labels = Object.values(APP.anomalyTypes).map((a) => a.label);
  app.all("#seen tbody tr").forEach((tr) => {
    const what = tr.querySelector("td:nth-child(2)").textContent.trim();
    expect(labels.some((l) => what.startsWith(l))).toBeTrue("Row has no type label: " + what);
  });
  expect(app.text("#seen-summary")).toContain(CAM.risk);
});

// --- Unit tests: pure functions in app.js through the frame ------------------------------
test("T-30 Unit: isValidDeviceName allows only what a device name needs", async (app) => {
  await app.open("index.html");
  const f = W().isValidDeviceName;
  ["", "Hall cam 2", "Jo's plug", "Caméra café"].forEach((n) => expect(f(n)).toBe(true));
  ["<img>", "a".repeat(31), "Tom & Jo", "\"x\""].forEach((n) => expect(f(n)).toBe(false));
});

test("T-31 Unit: firstMissingStep counts required steps only", async (app) => {
  await app.open("index.html");
  const f = W().firstMissingStep;
  expect(f(CAM, [])).toBe(0);
  expect(f(CAM, ["s5"])).toBe(1);
  expect(f(CAM, ["s5", "s1", "s2"])).toBe(-1);
});

test("T-32 Unit: validateFix returns errors in the right order", async (app) => {
  await app.open("index.html");
  const f = W().validateFix;
  expect(f(CAM, null, [], "").map((e) => e.field).join(",")).toBe("outcome-group");
  expect(f(CAM, "fixed", [], "<x>").map((e) => e.field).join(",")).toBe("steps-group,device-name");
  expect(f(CAM, "later", [], "").length).toBe(0);
  expect(f(CAM, "expected", [], "").length).toBe(0);
});

test("T-33 Unit: every risk level in data.js follows the stated risk rule", async (app) => {
  await app.open("index.html");
  ALL_FLAGGED.forEach((d) => expect(W().riskFromAnomalies(d.seen.map((s) => s.type))).toBe(d.risk));
});

test("T-34 Unit: references always look like HL-12345", async (app) => {
  await app.open("index.html");
  expect(W().makeReference(() => 0)).toBe("HL-10000");
  expect(W().makeReference(() => 0.99999)).toMatch(/^HL-\d{5}$/);
  expect(W().makeReference()).toMatch(/^HL-\d{5}$/);
  expect(W().isValidReference("HL-1234")).toBe(false);
  expect(W().isValidReference("HL-12345")).toBe(true);
});

test("T-35 Unit: householdSummary counts open, fixed and expected separately", async (app) => {
  await app.open("index.html");
  const f = (s) => JSON.stringify(W().householdSummary(H1, s));
  expect(f({})).toBe(JSON.stringify({ total: 9, flagged: 2, open: 2, fixed: 0, expected: 0, unchecked: 0 }));
  expect(f({ cam1: { outcome: "fixed" } })).toBe(JSON.stringify({ total: 9, flagged: 2, open: 1, fixed: 1, expected: 0, unchecked: 1 }));
  expect(f({ cam1: { teachBack: {} } })).toBe(JSON.stringify({ total: 9, flagged: 2, open: 2, fixed: 0, expected: 0, unchecked: 0 }));
  expect(f({ cam1: { outcome: "later" } })).toBe(JSON.stringify({ total: 9, flagged: 2, open: 2, fixed: 0, expected: 0, unchecked: 0 }));
});

test("T-36 Unit: checkTeachBack tells missing, right and wrong apart", async (app) => {
  await app.open("index.html");
  const f = W().checkTeachBack;
  expect(f(CAM, null)).toBe("missing");
  expect(f(CAM, CAM.teachBack.answer)).toBe("right");
  expect(f(CAM, wrongOption(CAM))).toBe("wrong");
});

test("T-37 Unit: wantsSimulatedError only for simulate=error", async (app) => {
  await app.open("index.html");
  const f = W().wantsSimulatedError;
  expect(f("?simulate=error")).toBe(true);
  expect(f("?simulate=other")).toBe(false);
  expect(f("")).toBe(false);
});

test("T-38 Data: every flagged device has evidence, an explanation, steps and a teach-back", async () => {
  const ids = HOUSEHOLDS.flatMap((h) => h.devices.map((d) => d.id));
  expect(new Set(ids).size).toBe(ids.length);
  ALL_FLAGGED.forEach((d) => {
    expect(d.seen.length > 0 && d.seen.every((s) => s.type in APP.anomalyTypes)).toBeTrue(d.id + ": seen[].type");
    expect(!!(d.explanation.what && d.explanation.why && d.explanation.other)).toBeTrue(d.id + ": explanation");
    expect(d.steps.some((s) => s.required)).toBeTrue(d.id + ": no required step");
    d.steps.filter((s) => s.required).forEach((s) => expect(!!s.short).toBeTrue(d.id + " " + s.id + ": no short text for the message"));
    expect(d.teachBack.options.length).toBe(3);
    expect(d.teachBack.options.some((o) => o.value === d.teachBack.answer)).toBeTrue(d.id + ": answer not among options");
  });
});

test("T-39 Unit: fill replaces known keys and leaves unknown ones", async (app) => {
  await app.open("index.html");
  expect(W().fill("Tick step {n}", { n: 2 })).toBe("Tick step 2");
  expect(W().fill("Hello {who}", {})).toBe("Hello {who}");
});

// ==========================================================================
// v1.2 tests (T-40 to T-51): regression tests for defects fixed in v1.2
// ==========================================================================
test("T-40 Teach-back: after the right answer, keyboard focus stays on the result", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  app.find("#teachback-details").open = true;     // folded on a narrow screen
  await app.choose("#tb-" + CAM.teachBack.answer);
  await app.click("#teachback-form button[type=submit]");
  expect(app.focused().id).toBe("teachback-result");
});

test("T-41 Honest: 'I'll do it later' says the device is not fixed and never claims a reminder", async (app) => {
  await saveFix(app, CAM, "later");
  expect(app.text("#done-title")).toBe(APP.doneTitles.later.replace("{name}", CAM.name));
  expect(app.text("#recheck")).toContain("does not send reminders");
  expect(app.all(".progress li:nth-child(3).is-done").length).toBe(0);
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#flagged .tag-later")).toBe(APP.status.later);
  expect(/reminder (is )?(set|kept|saved)/i.test(app.text("main"))).toBe(false);
});

test("T-42 Error: the link in the error summary moves to the exact step that is missing", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  const req = CAM.steps.filter((s) => s.required);
  await app.choose("#step-" + req[0].id);
  await app.choose("#outcome-fixed");
  await app.click("button[type=submit]");
  await app.click("#error-summary a");
  expect(app.focused().id).toBe("step-" + req[1].id);
  expect(app.find("#steps-group").getAttribute("aria-describedby")).toBe("steps-group-error");
});

test("T-43 Act: ticks and the device name are still there when I come back later", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await app.choose("#step-s1");
  await app.choose("#outcome-later");
  app.find("#device-name").value = "Jo\u2019s cam";             // curly apostrophe, as phones type it
  await app.click("button[type=submit]");
  expect(app.page()).toBe("done.html");
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#step-s1").checked).toBe(true);
  expect(app.find("#step-s2").checked).toBe(false);
  expect(app.text("#steps-progress")).toContain("1 of 3");
  expect(app.find("#device-name").value).toBe("Jo's cam");
});

test("T-44 Honest: a hand-written result link is not shown when this browser can save", async (app) => {
  await app.open("privacy.html");   // a new # alone does not load the page again
  await app.open("done.html?id=" + CAM.id + "#outcome=fixed&ref=HL-12345");
  expect(app.text("h1")).toMatch(/could not find/i);
});

test("T-45 Robust: damaged saved data does not break the pages", async (app) => {
  const bad = [[], { cam1: { outcome: "constructor", ref: "HL-12345" } }, { cam1: { outcome: "fixed", ref: {}, name: 5 } }, { cam1: null }];
  for (const devices of bad) {
    localStorage.setItem("m40707-homelens", JSON.stringify({ version: 2, scans: [], devices }));
    await app.open("network.html?h=" + H1.id);
    expect(app.all("#flagged .tag-attention").length).toBe(FLAGGED.length);
  }
  await saveFix(app, CAM, "fixed");
  expect(app.text("#reference")).toMatch(/^HL-\d{5}$/);
});

test("T-46 Reset: the 'cleared' message never shows while results are still saved", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.open("index.html?reset=1");
  expect(app.all("#reset-notice").length).toBe(0);
});

test("T-47 Way back: I can change a saved answer", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.open("device.html?id=" + CAM.id);
  await app.click("#change-answer");
  expect(app.page()).toBe("fix.html");
  expect(app.find("#outcome-fixed").checked).toBe(true);
  app.find("#step-s1").click();                                                  // untick: it was not done after all
  await app.choose("#outcome-later");
  await app.click("button[type=submit]");
  await app.open("network.html?h=" + H1.id);
  expect(app.all("#flagged .tag-later").length).toBe(1);
});

test("T-50 Honest: 'expected' on a risky device says the risk is still there, and is never shown in green", async (app) => {
  await saveFix(app, CAM, "expected");
  expect(app.text("#recheck")).toBe(W().fill(APP.recheck.expectedRisk, { left: "3 steps are not done", risk: CAM.risk }));
  expect(app.all(".panel-success").length).toBe(0);
  await app.open("fix.html?id=" + CAM.id);              // steps done and expected: no advice to repeat them
  await tickRequired(app, CAM);
  await app.click("button[type=submit]");
  expect(app.text("#worked-form legend")).toBe(CAM.worked.question);   // asked like any other fix (v3.5)
  expect(app.all(".panel-success").length).toBe(0);
});

test("T-108 Honest: when every step is done, the result and the list say that nothing is left, and never in green", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.text("#household-progress").includes(APP.nothingLeft)).toBe(false);
  await saveFix(app, TV, "fixed");
  expect(app.text("#done-title")).toBe("Both devices in Flat share are done and checked");
  expect(app.text("#household-progress").includes(APP.nothingLeft)).toBe(false);
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#all-resolved")).toContain("does not prove");
  expect(app.all(".panel-success").length).toBe(0);
});

test("T-51 Confirm: saving the same answer again keeps my reference", async (app) => {
  await saveFix(app, CAM, "fixed");
  const ref = app.text("#reference");
  await saveFix(app, CAM, "fixed");
  expect(app.text("#reference")).toBe(ref);
  // the same after the browser's Back button
  let l = loaded(); W().history.back(); await Promise.race([l, wait(800)]);
  await app.open("fix.html?id=" + CAM.id);
  await app.click("button[type=submit]");
  expect(app.text("#reference")).toBe(ref);
});

test("T-48 Find: open devices come first, highest risk at the top", async (app) => {
  await app.open("index.html");
  const f = (list, saved) => W().sortFlagged(list, saved).map((d) => d.risk).join(",");
  const mixed = [TV, CAM, findDeviceIn("spk2")];
  expect(f(mixed, {})).toBe("High,High,Low");
  expect(f(mixed, { spk2: { outcome: "fixed" } })).toBe("High,Low,High");
});

test("T-49 Data: every numbered step names the public advice it follows, and the fix page links to it", async (app) => {
  ALL_FLAGGED.forEach((d) => d.steps.forEach((s) =>
    expect(s.basis in APP.adviceSources || (!s.required && s.basis === "own")).toBeTrue(d.id + " " + s.id + ": no basis")));
  await app.open("fix.html?id=" + CAM.id);
  app.all("#advice a").forEach((a) => expect(a.href).toMatch(/^https:\/\/www\.ncsc\.gov\.uk\//));
  expect(app.all("#advice a").length > 0).toBeTrue("No advice link");
});

function findDeviceIn(id) { return ALL_FLAGGED.find((d) => d.id === id); }

// ==========================================================================
// v1.3 tests (T-52 to T-60); T-53 to T-56 and T-59 were widened in v1.4
// ==========================================================================
const pick = async (app, id) => {
  await app.choose(id);
  app.find(id).dispatchEvent(new Event("change", { bubbles: true }));   // a real click also sends this
};
const chooseBlocked = async (app, device, reason, step) => {
  await app.open("fix.html?id=" + device.id);
  await pick(app, "#outcome-blocked");
  if (step !== null) await pick(app, "#blocked-" + (step || "s1"));
  if (reason) await app.choose("#reason-" + reason);
  await app.click("button[type=submit]");
};

test("T-52 Entry: the journey starts from the provider's message, without the name of the sample device", async (app) => {
  await app.open("index.html");
  expect(app.text("#alert")).toContain(HOUSEHOLDS[0].alert);
  expect(app.text("#alert")).toContain(APP.alertLabel);
  ALL_FLAGGED.forEach((d) => expect(app.text("#alert").includes(d.name)).toBe(false));
});

test("T-53 Error: 'I can't do one of the steps' asks what is stopping me", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#reason-group").hidden).toBe(true);
  await chooseBlocked(app, CAM);
  expect(app.page()).toBe("fix.html");
  expect(app.text("#error-summary")).toContain(APP.errorChooseReason);
  await app.click("#error-summary a");
  expect(app.focused().closest("#reason-group") !== null).toBeTrue("Focus is not on the question");
});

test("T-54 Act: for every step and every reason, the message holds what the helper can do, no more, and goes to someone who can do it", async (app) => {
  for (const d of ALL_FLAGGED) {
    const req = d.steps.filter((s) => s.required);
    for (const step of req) {
      for (const r of APP.blockedReasons.filter((x) => x.value !== "router" || step.router)) {
        await chooseBlocked(app, d, r.value, req.length > 1 ? step.id : null);
        expect(app.page()).toBe("done.html");
        const words = Object.assign({}, r, step.router ? r.onRouter : step.onDevice ? r.onDevice : null);
        expect(app.text("#recheck")).toContain(words.next);
        // Whoever has the app has it for all of the app's steps; a router step or a missing setting is asked for alone
        const held = (s) => s === step || (r.value === "person" && !!s.router === !!step.router);
        req.forEach((s) => expect(low(app.text("#ask-text")).includes(low(s.short))).toBe(held(s)));
        expect(app.text("#record-list")).toContain(app.text("#reference"));
        if (step.router && r.value !== "person") expect(app.text("#recheck")).toContain("broadband provider");
      }
    }
  }
});

test("T-55 Act: with one step left the page does not ask which one; with none left it says so", async (app) => {
  const [zero, first, second] = CAM.steps.filter((s) => s.required);
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-" + zero.id);
  await pick(app, "#step-" + first.id);
  await pick(app, "#outcome-blocked");
  expect(app.find("#blocked-step-group").hidden).toBe(true);
  await app.choose("#reason-person");
  await app.click("button[type=submit]");
  expect(app.text("#ask-text").includes(first.short)).toBe(false);
  expect(app.text("#ask-text")).toContain(second.short);
  expect(W().validateFix(CAM, "blocked", [zero.id, first.id, second.id], "", "person", "s1")[0].text).toBe(APP.errorNothingLeft);
  expect(W().validateFix(CAM, "later", [zero.id, first.id, second.id], "")[0].text).toBe(APP.errorNothingLeft);
});

test("T-56 Way back: a device that is not finished links back to its steps, and stays open", async (app) => {
  for (const save of [() => saveFix(app, CAM, "later"), () => chooseBlocked(app, CAM, "setting"), () => saveFix(app, CAM, "expected")]) {
    await save();
    expect(app.find("#back-steps").hidden).toBe(false);
    await app.click("#back-steps");
    expect(app.page()).toBe("fix.html");
    await app.open("network.html?h=" + H1.id);
    expect(app.text("#attention-count")).toBe(attention(FLAGGED.length));
  }
  await saveFix(app, CAM, "fixed");
  expect(app.find("#back-steps").hidden).toBe(true);
});

test("T-57 Honest: 'expected' is never counted as fixed", async (app) => {
  await saveFix(app, CAM, "fixed");
  await saveFix(app, TV, "expected");
  expect(app.text("#household-progress")).toContain("1 of " + FLAGGED.length);
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#expected-count")).toBe(APP.expectedCount.replace("{n}", 1));
});

test("T-58 Honest: a skipped question is not shown as unfinished, because it is optional", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.find("#teachback-summary").hidden).toBe(true);
  expect(app.all(".progress li:nth-child(2).is-done").length).toBe(1);
});

test("T-59 Robust: a saved 'blocked' answer without a valid reason is ignored", async (app) => {
  localStorage.setItem("m40707-homelens", JSON.stringify({ version: 2, scans: [], devices: { cam1: { outcome: "blocked", ref: "HL-12345", reason: "<b>" }, tv1: { outcome: "blocked", ref: "HL-12345", reason: "person" } } }));
  await app.open("network.html?h=" + H1.id);
  expect(app.all("#flagged .tag-attention").length).toBe(FLAGGED.length);
  expect(W().parseFallbackResult("cam1", "#outcome=blocked&ref=HL-12345&step=s1&reason=nope")).toBe(null);
  expect(W().parseFallbackResult("cam1", "#outcome=blocked&ref=HL-12345&step=s1&reason=router")).toBe(null);   // no router step on the camera
  expect(W().parseFallbackResult("cam1", "#outcome=blocked&ref=HL-12345&step=s1&reason=person").reason).toBe("person");
});

test("T-60 Unit: above Low risk, only ticked steps take a device off the list", async (app) => {
  await app.open("index.html");
  const f = W().isOpen;
  expect(f(CAM, { outcome: "expected" })).toBe(true);
  expect(f(CAM, { outcome: "expected", steps: ["s5", "s1", "s2"] })).toBe(false);
  expect(f(TV, { outcome: "expected" })).toBe(false);
  expect(f(CAM, { outcome: "blocked", reason: "person" })).toBe(true);
  expect(f(CAM, { outcome: "fixed", steps: ["s5", "s1", "s2"] })).toBe(false);
});

// ==========================================================================
// v1.4 tests (T-61 to T-66)
// ==========================================================================
test("T-61 Error: 'I can't do one of the steps' asks which step first, and offers the router answer only for a router step", async (app) => {
  const SPK = findDeviceIn("spk2");
  await chooseBlocked(app, SPK, null, null);
  expect(app.text("#error-summary")).toContain(APP.errorChooseStep);
  expect(app.find("#reason-group").hidden).toBe(true);
  await pick(app, "#blocked-s1");
  expect(app.find("#reason-router").closest(".choice").hidden).toBe(true);
  await pick(app, "#blocked-s2");
  expect(app.find("#reason-router").closest(".choice").hidden).toBe(false);
  await pick(app, "#step-s2");                                                  // done after all: it cannot be the blocked step
  expect(app.find("#blocked-s2").closest(".choice").hidden).toBe(true);
  expect(app.find("#blocked-s2").checked).toBe(false);
});

test("T-62 Way back: a High risk marked 'expected' still offers the steps on its own page", async (app) => {
  const SPK = findDeviceIn("spk2");
  await saveFix(app, SPK, "expected");
  await app.open("device.html?id=spk2");
  expect(app.text("#meta")).toContain(APP.status.expectedOpen);
  await app.click("#fix-link");
  expect(app.page()).toBe("fix.html");
});

test("T-63 Entry: the start page says how to tell a real message from a fake one", async (app) => {
  await app.open("index.html");
  expect(app.text("#real-message")).toContain("never asks for a password");
  expect(app.all("#alert a").length).toBe(0);                                   // the sample alert teaches no link-clicking
});

test("T-64 Act: the message can be copied, or is selected when the browser blocks copying", async (app) => {
  await chooseBlocked(app, CAM, "person");
  await app.click("#ask-copy");
  await new Promise((r) => setTimeout(r, 150));
  expect([APP.copyDone, APP.copyFailed].includes(app.text("#ask-copied"))).toBeTrue("No answer after pressing Copy");
});

test("T-65 Words: one device needs, two devices need", async (app) => {
  await app.open("index.html");
  const f = W().count;
  expect(f(APP.attentionCount, 1, { total: 9 })).toBe("1 of 9 devices needs attention");
  expect(f(APP.attentionCount, 2, { total: 9 })).toBe("2 of 9 devices need attention");
  expect(f(APP.stepsNotDone, 1)).toBe("1 step is not done");
});

test("T-66 Words: a name the user gave is quoted in the message", async (app) => {
  await app.open("index.html");
  const f = W().helpMessage;
  expect(f(CAM, { reason: "person", blockedStep: "s1", ref: "HL-12345", name: "Mum's cam" })).toContain("\u201cMum's cam\u201d may be unsafe");
  expect(f(CAM, { reason: "person", blockedStep: "s1", ref: "HL-12345" })).toContain("our hallway camera");
});

test("T-67 Act: each tick is saved at once, so leaving the page does not lose it", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-s1");
  await app.open("device.html?id=" + CAM.id);
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#step-s1").checked).toBe(true);
  expect(app.find("#outcome-fixed").checked).toBe(false);                       // a tick is not an answer
});

test("T-68 Honest result: taking a tick away reopens a device that was done", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.open("fix.html?id=" + CAM.id);
  app.find("#step-s2").click();
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#attention-count")).toBe(attention(FLAGGED.length));
});

test("T-69 Help: 'do the other step yourself' appears only when that step is somewhere else", async (app) => {
  await chooseBlocked(app, CAM, "person");
  expect(app.all("#others").length).toBe(0);                                     // both steps are in the same app
  expect(app.text("#same-help")).toBe(APP.blockedSameHelp);
  expect(low(app.text("#ask-text"))).toContain(low(CAM.steps[1].short));         // but the result still names the one that is left
  await chooseBlocked(app, findDeviceIn("spk2"), "person", "s1");
  expect(app.text("#others")).toContain("UPnP");                                // the router step is elsewhere
  expect(app.text("#others").includes("account password")).toBe(false);          // this one needs the same app
});

test("T-70 Act: a message goes away when its own question is answered, and the others stay", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  app.find("#device-name").value = "<b>";
  await app.click("button[type=submit]");
  expect(app.all("#error-summary li").length).toBe(2);
  await pick(app, "#outcome-later");
  expect(app.all("#error-summary li").length).toBe(1);
  expect(app.text("#error-summary")).toContain("Device name cannot include: < >");
});

test("T-71 Honest result: ticking the last step after 'later' asks for a new answer and keeps the reference", async (app) => {
  await saveFix(app, CAM, "later");
  const ref = app.text("#reference");
  await app.open("fix.html?id=" + CAM.id);
  for (const id of ["s5", "s1", "s2"]) await pick(app, "#step-" + id);
  await app.open("network.html?h=" + H1.id);
  expect(app.all("#flagged .tag-later").length).toBe(0);
  await saveFix(app, CAM, "fixed");
  expect(app.text("#reference")).toBe(ref);
});

test("T-72 Way back: the device page keeps the reference and the message of an unfinished device", async (app) => {
  await chooseBlocked(app, CAM, "person");
  const ref = app.text("#reference");
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#saved-answer")).toContain(ref);
  await app.click("#saved-answer a");
  expect(app.text("#record-list")).toContain(ref);
  expect(low(app.text("#ask-text"))).toContain(low(CAM.steps[0].short));
});

test("T-73 Way on: after a finished device, the next open device is the main button", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.find("#next-device").className).toContain("button-primary");
  expect(app.find("#back-network").className).toContain("button-secondary");
});

test("T-74 No storage: the result knows which steps were ticked", async (app) => {
  await app.open("index.html");
  const f = W().parseFallbackResult;
  expect(f("cam1", "#outcome=expected&ref=HL-12345&done=s1,s2").steps.length).toBe(2);
  expect(f("cam1", "#outcome=expected&ref=HL-12345&done=s9,%3Cb%3E").steps.length).toBe(0);
});

test("T-75 Act: a corrected name is saved with one press, and the page does not move before it", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await tickRequired(app, CAM);
  await pick(app, "#outcome-fixed");
  const name = app.find("#device-name");
  name.value = "Cam <1>";
  await app.click("button[type=submit]");
  expect(app.all("#error-summary li").length).toBe(1);
  name.value = "Hall cam";
  name.dispatchEvent(new Event("change", { bubbles: true }));
  expect(app.all("#error-summary li").length).toBe(1);                          // stays until the next save, so the button does not jump
  await app.click("button[type=submit]");
  expect(app.text("#done-title")).toContain("Hall cam");
});

test("T-76 Honest: a wrong answer is not brought up on the result, and does not count as an unfinished stage", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  const wrong = CAM.teachBack.options.find((o) => o.value !== CAM.teachBack.answer).value;
  await app.choose("#tb-" + wrong);
  await app.click("#teachback-form button[type=submit]");
  await saveFix(app, CAM, "fixed");
  expect(app.find("#teachback-summary").hidden).toBe(true);
  expect(app.all(".progress li:nth-child(2).is-done").length).toBe(1);
});

test("T-77 Act: ticks in the address are ignored when the browser can save", async (app) => {
  await app.open("privacy.html");   // a new # alone does not load the page again
  await app.open("fix.html?id=" + CAM.id + "#done=" + CAM.steps[0].id);
  // storage works here, so the address is ignored: a link cannot tick a step for someone
  expect(app.find("#step-" + CAM.steps[0].id).checked).toBe(false);
});

test("T-78 Way on: a finished device looks finished", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "yes");
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#finished-note")).toContain("done and checked");
  expect(app.all(".progress li:nth-child(4).is-done").length).toBe(1);
  expect(app.all("#fix-link").length).toBe(0);
});

test("T-79 Honest result: a blocked step never hides the other steps that are left", async (app) => {
  const spk = findDeviceIn("spk2");
  for (const reason of ["person", "setting"]) {
    await chooseBlocked(app, spk, reason, "s1");
    spk.steps.filter((s) => s.required && s.id !== "s1").forEach((s) => expect(low(app.text("#recheck"))).toContain(low(s.short)));
  }
});

test("T-80 List: ticking every step without an answer says what is missing", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  for (const s of CAM.steps.filter((x) => x.required)) await pick(app, "#step-" + s.id);
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#still-open")).toContain(APP.answerMissing);
});

test("T-81 Honest: every page shows the same progress for the same answers", async (app) => {
  const stage = (n) => app.find(".progress li:nth-child(" + n + ")").className;
  const wrong = TV.teachBack.options.find((o) => o.value !== TV.teachBack.answer).value;
  await app.open("device.html?id=" + TV.id);
  await app.choose("#tb-" + wrong);
  await app.click("#teachback-form button[type=submit]");
  await saveFix(app, CAM, "fixed");
  await saveFix(app, TV, "expected");                                            // Low risk: answered, but its step is not ticked
  for (const where of ["done.html?id=" + TV.id, "device.html?id=" + TV.id, "network.html?h=" + H1.id]) {
    await app.open(where);
    expect(stage(2)).toBe("is-done");
    expect(stage(3)).toBe("is-skipped");
  }
});

test("T-82 Way on: the result page has one main button, in the panel, for every answer", async (app) => {
  for (const [save, id] of [[() => saveFix(app, CAM, "later"), "back-steps"], [() => chooseBlocked(app, CAM, "setting"), "ask-copy"],
    [() => saveFix(app, CAM, "expected"), "back-steps"], [() => saveFix(app, CAM, "fixed"), "next-device"], [() => saveFix(app, TV, "fixed"), "record-copy"]]) {
    await save();
    expect(app.all("#main-action .button-primary").map((a) => a.id).join()).toBe(id);
  }
});

test("T-83 Errors: a refused name says which character or how many", async () => {
  expect(W().nameError("Cam <1>")).toBe("Device name cannot include: < >");
  expect(W().nameError("a".repeat(34))).toBe("Device name has 34 characters. Use 30 or fewer");
});

test("T-84 Blocked: a router step held by someone else asks for the router's password", async (app) => {
  const spk = findDeviceIn("spk2");
  await chooseBlocked(app, spk, "person", spk.steps.find((s) => s.router).id);
  expect(app.text("#recheck")).toContain("router's password");
});

test("T-85 Act: taking a tick away from a finished device says that the answer was removed", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.open("fix.html?id=" + CAM.id);
  expect(app.text("#answer-dropped")).toBe("");
  const box = app.find("#step-" + CAM.steps[0].id);
  box.checked = false;
  box.dispatchEvent(new Event("change", { bubbles: true }));
  expect(app.text("#answer-dropped")).toBe(APP.answerDropped);
});

test("T-86 Check: after a wrong answer, the question can be tried again on the device page", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  await app.choose("#tb-" + wrongOption(CAM));
  await app.click("#teachback-form button[type=submit]");
  await app.open("device.html?id=" + CAM.id);
  expect(app.all("#teachback-form input[type=radio]").length).toBe(CAM.teachBack.options.length);
});

// v1.5 tests (T-87 to T-96): faults found by five simulated walkthroughs of v1.4 (no real users)
test("T-87 Help: the message to the person who has the app asks for every step in that app", async (app) => {
  await chooseBlocked(app, CAM, "person");
  CAM.steps.filter((s) => s.required).forEach((s) => expect(low(app.text("#ask-text"))).toContain(low(s.short)));
  expect(app.find("#ask-text").textContent).toContain("\n2. ");                   // a numbered list, not one long sentence
});

test("T-88 Help: a router step offers 'someone else looks after the router', and says how to reach the provider", async (app) => {
  const spk = findDeviceIn("spk2");
  const person = APP.blockedReasons.find((r) => r.value === "person");
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-blocked");
  await pick(app, "#blocked-s1");
  expect(app.text("label[for=reason-person]")).toBe(person.label);
  await pick(app, "#blocked-s2");
  expect(app.text("label[for=reason-person]")).toBe(person.labelOnRouter);
  await chooseBlocked(app, spk, "router", "s2");
  expect(app.text("#recheck")).toContain("number on your bill");
  expect(app.text("#recheck")).toContain("landlord");
});

const nap = (ms) => new Promise((r) => setTimeout(r, ms));
// The lowest point a reader can see: the top of the button bar when it is pinned to the bottom of the window
const floorOf = (app) => {
  const h = app.doc.defaultView.innerHeight, pinned = app.doc.querySelector(".action-bar");
  if (!pinned) return h;
  const bar = pinned.getBoundingClientRect();
  return Math.abs(bar.bottom - h) < 2 ? bar.top : h;
};
const aboveBar = (app, sel) => app.find(sel).getBoundingClientRect().bottom <= floorOf(app) + 1;
test("T-89 Check: the answer to a wrong try is never hidden behind the button bar", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  app.find("#teachback-details").open = true;     // folded on a narrow screen
  await app.choose("#tb-" + wrongOption(CAM));
  await app.click("#teachback-form button[type=submit]");
  await nap(50);
  expect(aboveBar(app, "#teachback-result")).toBeTrue("The hint is behind the bar");
});

test("T-90 Act: 'I can't do one of the steps' brings its next question into view", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#outcome-blocked");
  await nap(50);
  expect(aboveBar(app, "#blocked-steps .choice")).toBeTrue("The question is out of view");
});

test("T-91 Act: ticking the last step chooses 'done' and says so; taking it away clears it", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#outcome-expected");
  await pick(app, "#step-s5");
  await pick(app, "#step-s1");
  expect(app.find("#outcome-expected").checked).toBe(true);
  await pick(app, "#step-s2");
  expect(app.find("#outcome-fixed").checked).toBe(true);
  expect(app.text("#answer-dropped")).toBe(APP.answerAuto);
  app.find("#step-s2").checked = false;
  app.find("#step-s2").dispatchEvent(new Event("change", { bubbles: true }));
  expect(app.find("#outcome-fixed").checked).toBe(false);
});

test("T-92 Find: a device with some steps ticked says how many, and one with only the answer missing opens at the answer", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-s5");
  await pick(app, "#step-s1");
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#flagged .device")).toContain("2 of 3 steps ticked");
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-s2");
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#flagged .device")).toContain(APP.answerMissing);
  expect(app.find("#flagged .device").getAttribute("href")).toContain("fix.html");
});

test("T-93 Confirm: a device that waits for someone's help is named, not offered as the next one to fix", async (app) => {
  await chooseBlocked(app, CAM, "person");
  await saveFix(app, TV, "fixed");
  expect(app.find("#next-device").hidden).toBe(true);
  expect(app.text("#waiting")).toContain(CAM.name);
});

test("T-94 Act: the fix page says what was found, for people who skipped the explanation", async (app) => {
  for (const d of ALL_FLAGGED) {
    await app.open("fix.html?id=" + d.id);
    expect(app.text("#cause")).toContain(d.cause);
  }
});

test("T-95 Screen reader: a hint is part of its label, so it is said once; the dash in the progress line is silent", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  expect(app.all("input[type=radio][aria-describedby]").length).toBe(0);
  expect(app.all(".progress-num:not([aria-hidden])").filter((n) => n.textContent.trim()).length).toBe(0);
});

test("T-96 Confirm: 'expected' with every step ticked asks the question, and the answer can still be changed", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await tickRequired(app, CAM);
  await app.choose("#outcome-expected");
  await app.click("button[type=submit]");
  await answerWorked(app, "yes");
  await app.open("device.html?id=" + CAM.id);
  await app.click("#change-answer");
  expect(app.page()).toBe("fix.html");
});

test("T-97 Act: a tick taken back also takes back the step that HomeLens had chosen", async (app) => {
  await app.open("fix.html?id=spk2");
  await pick(app, "#step-s1");
  await pick(app, "#step-s2");
  await pick(app, "#outcome-blocked");
  expect(app.find("#blocked-s3").checked).toBe(true);
  const box = app.find("#step-s2");
  box.checked = false;
  box.dispatchEvent(new Event("change", { bubbles: true }));
  expect(app.find("#blocked-s3").checked).toBe(false);
  expect(app.find("#reason-group").hidden).toBe(true);
});

test("T-98 Act: the question names the step, and choosing it for the user clears the old error", async (app) => {
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-blocked");
  await app.click("button[type=submit]");
  expect(app.text("#error-summary")).toContain(APP.errorChooseStep);
  await pick(app, "#step-s1");
  await pick(app, "#step-s3");
  expect(app.text("#reason-group legend")).toContain("step 2");
  expect(app.all("#blocked-step-group-error").length).toBe(0);
});

test("T-99 Act: every step ticked and no answer saved: the answer is there when the page opens again", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  for (const s of ["s5", "s1", "s2"]) await pick(app, "#step-" + s);
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#outcome-fixed").checked).toBe(true);
  expect(app.text("#answer-dropped")).toBe(APP.answerAuto);
});

test("T-100 Entry: work left halfway has a way back from the start page, and says so when all is done", async (app) => {
  await app.open("index.html");
  expect(app.find("#carry-on").hidden).toBe(true);
  await saveFix(app, CAM, "fixed");
  await app.open("index.html");
  expect(app.text("#carry-on")).toBe("Carry on with " + H1.name + ": 1 device left");
  expect(app.find("#carry-on").hidden).toBe(false);
  expect(app.find("#carry-on a").getAttribute("href")).toBe("network.html?h=" + H1.id);
  await saveFix(app, TV, "fixed");
  await app.open("index.html");
  expect(app.text("#carry-on")).toBe(APP.homeFinished.replace("{household}", H1.name));
});

test("T-101 Act: every required step says how to do it, outside the label of its tick box", async (app) => {
  for (const d of ALL_FLAGGED) {
    await app.open("fix.html?id=" + d.id);
    const n = d.steps.filter((s) => s.required).length;
    expect(app.all(".how-to").length).toBe(n);
    expect(app.all("label .how-to, .how-to label").length).toBe(0);
  }
});

test("T-102 Act: an answer that was chosen but not saved is there on return, and the page says that it is not saved", async (app) => {
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-blocked");
  await pick(app, "#blocked-s2");
  await pick(app, "#reason-router");
  await app.open("network.html?h=h2");
  expect(app.text("main")).toContain("2 of 12");
  await app.open("fix.html?id=spk2");
  expect(app.find("#outcome-blocked").checked && app.find("#blocked-s2").checked && app.find("#reason-router").checked).toBe(true);
  expect(app.text("#answer-dropped")).toBe(APP.draftKept);
});

test("T-103 Check: an answer chosen but not checked is not called skipped", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  await app.choose("#tb-" + wrongOption(CAM));
  await app.click("#fix-link");
  await saveFix(app, CAM, "fixed");
  expect(app.text("main").includes("skipped")).toBe(false);
});

test("T-104 Error: a hidden character in a name is explained in words", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await tickRequired(app, CAM);
  await pick(app, "#outcome-fixed");
  app.find("#device-name").value = "Cam\u200Bera";
  await app.click("button[type=submit]");
  expect(app.text("#error-summary")).toContain(APP.errorNameHidden);
});

test("T-105 Plain language: no sentence on the device and fix pages is longer than 20 words", async (app) => {
  for (const d of ALL_FLAGGED) {
    const texts = Object.values(d.explanation).concat(d.steps.map((s) => s.text), d.steps.map((s) => s.how || ""), d.seen.map((e) => e.what));
    texts.join(" ¶ ").split(/[.?!:]\s|¶/).forEach((s) => expect(s.split(" ").filter((w) => /\w/.test(w)).length <= 20 || s).toBe(true));
  }
});

test("T-106 Confirm: the result says what to read out on the phone, with the steps that are done and not done", async (app) => {
  const SPK = findDeviceIn("spk2");
  await app.open("fix.html?id=spk2");
  await app.choose("#step-s1");
  await pick(app, "#outcome-later");
  await app.click("button[type=submit]");
  expect(app.text("#record")).toContain("Kitchen speaker (reference " + app.text("#reference") + "). Risk at the check: High. What is wrong: " + SPK.cause + " Done: " + SPK.steps[0].short + ". Not done: " + SPK.steps[1].short);
  await app.open("fix.html?id=spk2");             // the name the user gave is the name to read out, and a risky device waits switched off (I-73, I-74)
  expect(app.text("#meanwhile")).toContain("switched off");
  app.find("#device-name").value = "My speaker";
  await app.click("button[type=submit]");
  expect(app.text("#record")).toContain("My speaker (reference ");
  await saveFix(app, CAM, "fixed");
  expect(app.text("#record")).toContain("Done: " + CAM.steps[0].short + "; " + CAM.steps[1].short);
  expect(/Not done/.test(app.text("#record-list li:last-child"))).toBe(false);
});

test("T-107 Find: the start page offers every household with unfinished work", async (app) => {
  await saveFix(app, CAM, "later");
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-later");
  await app.click("button[type=submit]");
  await app.open("index.html");
  expect(app.all("#carry-on a").map((a) => new URL(a.href).searchParams.get("h")).join()).toBe("h1,h2");
});

test("T-109 Act: extra tips are folded, and the save button stays in view only when there is an answer to save", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  expect(shown(app, "#extra-steps") || shown(app, "#advice ul")).toBe(false);
  expect(app.text("#extra summary")).toContain("optional");
  const bar = () => app.find("#fix-form").classList.contains("has-answer");
  expect(bar()).toBe(false);
  await pick(app, "#step-s5");
  await pick(app, "#step-s1");
  expect(bar()).toBe(false);                      // two ticks are not an answer yet
  await pick(app, "#step-s2");
  expect(bar()).toBe(true);                       // the last tick answers the question
  await app.click("#step-s2");                    // a tick taken away takes the answer with it
  expect(bar()).toBe(false);
  await pick(app, "#outcome-later");
  expect(bar()).toBe(true);
});

test("T-110 Confirm: the last page has one record for the whole home, open devices first", async (app) => {
  const TV = FLAGGED[1];
  await saveFix(app, CAM, "fixed");
  expect(app.all("#record-list li").length).toBe(FLAGGED.length);
  expect(app.text("#record-list li:first-child")).toContain(TV.name + ". Risk at the check: Low. What is wrong: " + TV.cause + " Not done: " + TV.steps[0].short);   // not started yet: it is in the record too
  expect(app.text("#record-list li:last-child")).toContain(CAM.name);
  await saveFix(app, TV, "fixed");
  expect(/Not done/.test(app.text("#record-list"))).toBe(false);
});

test("T-111 Find: the title of the list says the result, so a screen reader says it first", async (app) => {
  await app.open("network.html?h=" + H1.id);
  expect(app.doc.title).toContain(H1.name + ": " + FLAGGED.length + " devices need attention");
  await app.open("network.html?h=" + CLEAN.id);
  expect(app.doc.title).toContain(CLEAN.name + ": everything looks normal");
});

// ==========================================================================
// T-112 to T-120: rules that the planted faults showed to be untested (checks/mutants.js)
// ==========================================================================
test("T-112 Unit: one sign alone is never a High risk", async (app) => {
  const risk = app.doc.defaultView.riskFromAnomalies;
  expect(risk(["open-port", "login-attempts"])).toBe("High");
  expect(risk(["open-port"]) === "High" || risk(["login-attempts"]) === "High").toBe(false);
});

test("T-113 Find: 'Looks normal' lists every device that is not flagged, and no flagged one", async (app) => {
  await app.open("network.html?h=" + H1.id);
  const normal = H1.devices.filter((d) => d.state !== "attention");
  expect(app.all(".normal-list li").length).toBe(normal.length);
  FLAGGED.forEach((d) => expect(app.text(".normal-list").includes(d.name)).toBe(false));
});

test("T-114 Act: ticking one more step keeps the answer 'later' while a step is left", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#outcome-later");
  await app.click("button[type=submit]");
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-s1");
  expect(app.text("#answer-dropped")).toBe("");
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#still-open")).toContain(APP.status.later);
});

test("T-115 Confirm: 'expected' says to do the steps only while a step is left", async (app) => {
  const left = APP.nextSteps.expected.slice(-1)[0];
  const TV = FLAGGED[1];
  await app.open("fix.html?id=" + TV.id);
  await pick(app, "#outcome-expected");
  await app.click("button[type=submit]");
  expect(app.text("#next")).toContain(left);
  await app.open("fix.html?id=" + TV.id);
  await pick(app, "#step-s1");
  await pick(app, "#outcome-expected");
  await app.click("button[type=submit]");
  expect(app.text("#worked-form legend")).toBe(TV.worked.question);
  expect(app.text("#next").includes(left)).toBe(false);
});

test("T-116 Confirm: the result says if the question was right at the first try", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  await app.choose("#tb-" + CAM.teachBack.answer);
  await app.click("#teachback-form button[type=submit]");
  await saveFix(app, CAM, "fixed");
  expect(app.text("#teachback-summary")).toContain(APP.teachBackFirstTry);
});

test("T-117 Error: when the name is right again, its box points to the hint and not to the old message", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  const before = app.find("#device-name").getAttribute("aria-describedby");
  await pick(app, "#outcome-later");
  app.find("#device-name").value = "<b>";
  await app.click("button[type=submit]");
  expect(app.find("#device-name").getAttribute("aria-describedby")).toBe(before + " device-name-error");
  app.find("#device-name").value = "Camera";
  await pick(app, "#outcome-fixed");
  await app.click("button[type=submit]");                       // the steps are missing, so the page stays
  expect(app.find("#device-name").getAttribute("aria-describedby")).toBe(before);
});

test("T-118 Entry: 'About this demo' starts closed, and a link can open it", async (app) => {
  await app.open("index.html");
  expect(app.find("#about-demo").open).toBe(false);
  await app.open("privacy.html");
  await app.open("index.html#about-demo");
  expect(app.find("#about-demo").open).toBe(true);
});

test("T-119 Act: going back to the saved answer leaves nothing marked as not saved", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#outcome-later");
  await app.click("button[type=submit]");
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#outcome-expected");
  await pick(app, "#outcome-later");
  await app.open("fix.html?id=" + CAM.id);
  expect(app.text("#answer-dropped")).toBe("");
});

test("T-120 Error: the message of a failed check goes away when the check starts again", async (app) => {
  await app.open("index.html?simulate=error");
  await app.choose("#household-" + H1.id);
  await app.click("#start-form button[type=submit]");
  for (let i = 0; i < 20 && app.find("#scan-error").hidden; i++) await wait(50);
  expect(app.find("#scan-error").hidden).toBe(false);
  await app.click("#scan-choose-other");
  expect(app.find("#scan-error").hidden).toBe(true);
  expect(app.find("#start-form").hidden).toBe(false);
});

test("T-121 Error: a result link for an unknown device says so and offers a way on", async (app) => {
  await app.open("done.html?id=nope");
  expect(app.doc.title).toContain("Not found");
  expect(app.find("main a.button-primary").getAttribute("href")).toBe("index.html");
});

test("T-122 Entry: 'Check again' puts the check first, and no page says that there are no households", async (app) => {
  await app.open("index.html");
  expect(app.find("#alert").hidden).toBe(false);
  expect(app.all(".empty").length).toBe(0);
  window.HL_TEST.fastScan = false;
  window.HL_TEST.scanStepMs = 400;
  try {
    await app.open("index.html?h=" + H1.id + "&autostart=1");
    expect(app.find("#alert").hidden).toBe(true);
  } finally {
    window.HL_TEST.fastScan = true;
    window.HL_TEST.scanStepMs = 0;
  }
});

test("T-123 Act: the optional tips can be found, and every icon is drawn", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#extra").hidden).toBe(false);
  await app.open("network.html?h=" + H1.id);
  app.all("main svg.icon").forEach((s) => expect(s.querySelectorAll("path[d], circle[r], rect[width]").length > 0).toBe(true));
});

test("T-124 Confirm: a saved result is not put in the address", async (app) => {
  await saveFix(app, CAM, "later");
  expect(app.doc.defaultView.location.search).toBe("?id=" + CAM.id);
});

test("T-125 Confirm: a blocked step says to switch the device off, unless the risk is Low", async (app) => {
  await chooseBlocked(app, CAM, "person");
  expect(app.text("#recheck")).toContain(APP.blockedMeanwhile);
  await chooseBlocked(app, FLAGGED[1], "setting", null);
  expect(app.text("#recheck").includes(APP.blockedMeanwhile)).toBe(false);
});

test("T-126 Privacy: with storage blocked, the answer stands after the # of the address, which is never sent to a server", async (app) => {
  expect(W().parseFallbackResult("cam1", "#outcome=later&ref=HL-12345").outcome).toBe("later");
  expect(W().parseFallbackResult("cam1", "?outcome=later&ref=HL-12345")).toBe(null);
  const source = await (await fetch("app.js")).text();
  expect(source.includes('"&outcome="')).toBe(false);
  expect(source).toContain('"#outcome="');
});

test("T-127 Way on: a blocked step offers the message first and the steps next to it", async (app) => {
  await chooseBlocked(app, CAM, "person");
  expect(app.all("#main-action .button").map((a) => a.id).join()).toBe("ask-copy,back-steps");
});

test("T-128 Check: after a right answer there is a way to the steps", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  app.find("#teachback-details").open = true;
  await app.choose("#tb-" + CAM.teachBack.answer);
  await app.click("#teachback-form button[type=submit]");
  expect(app.find("#teachback-result a").getAttribute("href")).toBe("fix.html?id=" + CAM.id);
});

test("T-129 Check: nothing covers the explanation, and the button comes after it", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  expect(app.all(".action-bar").length).toBe(0);
  const texts = app.all("#explanation p");
  expect(app.find("#action").getBoundingClientRect().top >= texts[texts.length - 1].getBoundingClientRect().bottom).toBe(true);
});

test("T-130 Check: 'before you did the steps' is said only after the steps", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#seen-summary").includes(APP.seenBefore)).toBe(false);
  await saveFix(app, CAM, "fixed");
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#seen-summary")).toContain(APP.seenBefore);
});

test("T-131 Find: the list of normal devices holds every device without a warning, and no other", async (app) => {
  await app.open("network.html?h=" + H1.id);
  H1.devices.forEach((d) => expect(app.text("#normal").includes(d.name)).toBe(d.state !== "attention"));
});

test("T-132 Confirm: the main button can be seen, and there is no 'next device' when none is left", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.find("#main-action").hidden).toBe(false);
  expect(app.find("#next-device").hidden).toBe(false);
  await saveFix(app, FLAGGED[1], "fixed");
  expect(app.find("#next-device").hidden).toBe(true);
  expect(app.find("#main-action .button").id).toBe("record-copy");
});

test("T-133 Act: the question names the step only when there is more than one", async (app) => {
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-blocked");
  await pick(app, "#blocked-s2");
  expect(app.text("#reason-group legend")).toBe(APP.blockedQuestionStep.replace("{n}", "2"));
});

test("T-134 Check: after a right answer the question is closed", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  app.find("#teachback-details").open = true;
  expect(app.find("#teachback-form .actions").hidden).toBe(false);
  await app.choose("#tb-" + CAM.teachBack.answer);
  await app.click("#teachback-form button[type=submit]");
  expect(app.find("#teachback-form .actions").hidden).toBe(true);
  expect(app.find("#teachback-intro").hidden).toBe(true);
});

test("T-135 Entry: the home that got the message is ready to check, and stopping a check hides its progress", async (app) => {
  await app.open("index.html");
  expect(app.find("input[name=household]:checked").value).toBe(H1.id);
  expect(app.text("#sample-home")).toContain(H1.name);
  window.HL_TEST.fastScan = false;
  window.HL_TEST.scanStepMs = 400;
  try {
    await app.choose("#household-" + H1.id);
    await app.click("#start-form button[type=submit]");
    expect(app.find("#scan").hidden).toBe(false);
    await app.click("#scan-cancel");
    expect(app.find("#scan").hidden).toBe(true);
    expect(app.find("#start-form").hidden).toBe(false);
  } finally {
    window.HL_TEST.fastScan = true;
    window.HL_TEST.scanStepMs = 0;
  }
});

test("T-136 Shared browser: the result says who can open the record, and deletes it after one question", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.text("#record-shared")).toContain(APP.recordShared);
  await app.click("#record-delete");
  await app.click("#reset-yes");
  expect(app.page()).toBe("index.html");
  await new Promise((r) => setTimeout(r, 300));
  expect(app.text("#reset-notice")).toContain(APP.resetNotice);
  expect(Object.keys(SAVED().devices || {}).length).toBe(0);
});

// v1.6, last build: a fault found by the cases of a tester who had not seen the code (docs/iteration/independent-cases-plan.md)
test("T-137 Find: a finished device keeps the risk it had at the check, in words", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#answered .risk-was")).toBe("Risk at the check: " + CAM.risk);
  expect(app.all("#still-open .risk-was").length).toBe(0);
});

test("T-138 Help: the message lists the steps in the order of the fix page, whichever was chosen", async (app) => {
  const spk = ALL_FLAGGED.find((d) => d.id === "spk2");
  await app.open("index.html");
  const words = low(W().helpMessage(spk, { outcome: "blocked", blockedStep: "s3", reason: "person", steps: [], ref: "HL-12345" }));
  const list = words.slice(words.indexOf("1. "));                       // after the first line, which names the helper
  expect(list.indexOf("remote access") > 0 && list.indexOf("remote access") < list.indexOf("password")).toBeTrue(words);
});

test("T-139 Help: a second step for another person gets its own message, and nothing says the user can do it (I-97)", async (app) => {
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-blocked");
  await pick(app, "#blocked-s1");
  expect(app.find("#also-group").hidden).toBe(true);                             // not before the reason
  await pick(app, "#reason-person");
  expect(app.find("#also-s2").closest(".choice").hidden).toBe(false);
  expect(app.find("#also-s3").closest(".choice").hidden).toBe(true);             // the first message covers it
  await pick(app, "#also-s2");
  await app.click("button[type=submit]");
  expect(app.text("#also-ask-router-text")).toContain("UPnP");
  expect(app.text("#ask-text").includes("UPnP")).toBe(false);
  expect(app.all("#others").length).toBe(0);
});

test("T-140 Help: without a second step, the page still says that the rest can be done alone", async (app) => {
  await chooseBlocked(app, findDeviceIn("spk2"), "person", "s1");
  expect(app.find("#also-asks").hidden).toBe(true);
  expect(app.text("#others")).toContain("UPnP");
});

test("T-141 Help: the second step is there on return, and goes away once it is ticked", async (app) => {
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-blocked");
  await pick(app, "#blocked-s1");
  await pick(app, "#reason-person");
  await pick(app, "#also-s2");
  await app.open("fix.html?id=spk2");                                            // left without saving
  expect(app.find("#also-s2").checked).toBe(true);
  await pick(app, "#step-s2");
  expect(app.find("#also-group").hidden).toBe(true);
  expect(app.find("#also-s2").checked).toBe(false);
});

test("T-142 Robust: a damaged list of second steps is ignored, also in the address", async (app) => {
  await app.open("index.html");
  expect(W().cleanRecord({ outcome: "blocked", ref: "HL-12345", reason: "person", blockedStep: "s1", alsoBlocked: "<b>" }).alsoBlocked.length).toBe(0);
  expect(W().parseFallbackResult("spk2", "#outcome=blocked&ref=HL-12345&step=s1&reason=person&also=s2,<b>").alsoBlocked.join()).toBe("s2");
  expect(W().alsoMessages(findDeviceIn("spk2"), { blockedStep: "s1", reason: "person", steps: [], alsoBlocked: ["s1", "s3"] }).length).toBe(0);
});

test("T-143 Act: the optional name is folded, and opens when it has a mistake or a saved name", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#name-extra").open).toBe(false);
  app.find("#device-name").value = "<b>";
  await app.click("button[type=submit]");
  expect(app.find("#name-extra").open).toBe(true);
  app.find("#device-name").value = "Hall cam";
  await pick(app, "#outcome-later");
  await app.click("button[type=submit]");
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#name-extra").open).toBe(true);
});

test("T-144 Act: on a phone the save button does not cover the questions about a step that cannot be done", async (app) => {
  await app.open("fix.html?id=spk2");
  const bar = () => app.find("#fix-form").classList.contains("has-answer");
  await pick(app, "#outcome-blocked");
  expect(bar()).toBe(false);
  await pick(app, "#blocked-s2");
  expect(bar()).toBe(false);
  await pick(app, "#reason-person");
  expect(bar()).toBe(true);
});

test("T-145 Act: the question about another step is folded, and open again when it was answered", async (app) => {
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-blocked");
  await pick(app, "#blocked-s1");
  await pick(app, "#reason-person");
  expect(app.find("#also-group").hidden).toBe(false);
  expect(app.find("#also-group").open).toBe(false);
  await pick(app, "#also-s2");
  await app.open("fix.html?id=spk2");
  expect(app.find("#also-group").open).toBe(true);
});

test("T-146 Check: the note about the simulated AI comes after the button, and the label stays in the explanation (I-99)", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#ai-label")).toContain("Simulated AI");
  const note = app.find("#ai-note");
  expect(note.textContent).toContain("No AI ran");
  expect(!!(app.find("#fix-link").compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
});

// 27 December: four small faults found in a walk of the published site at phone size
test("T-147 Act: 'I can't do one of the steps' says that it asks which step only when it will (I-100)", async (app) => {
  const hint = () => app.text("label[for=outcome-blocked] .hint");
  await app.open("fix.html?id=tv1");                                            // one step
  expect(hint().includes("which step")).toBe(false);
  await app.open("fix.html?id=" + CAM.id);                                      // two steps
  expect(hint()).toContain("which step");
  app.find("#step-s5").click();
  app.find("#step-s1").click();                                                 // one step left
  expect(hint().includes("which step")).toBe(false);
});

test("T-148 Confirm: when copying is blocked, the record is called a record and the message a message (I-101)", async (app) => {
  await saveFix(app, CAM, "fixed");
  await app.click("#record-copy");
  await new Promise((r) => setTimeout(r, 150));
  expect([APP.copyRecordDone, APP.copyRecordFailed].includes(app.text("#record-copied"))).toBeTrue("Wrong answer after pressing Copy the record");
  expect(APP.copyRecordFailed).toContain("The record is selected");
  expect(APP.copyFailed).toContain("The message is selected");
});

test("T-149 Entry: the households with a problem say that they got the alert (I-103)", async (app) => {
  await app.open("index.html");
  expect(app.text("#households").includes("Received the message")).toBe(false);
  expect(HOUSEHOLDS.every((h) => /Got this alert$/.test(h.summary) === h.devices.some((d) => d.state !== "ok"))).toBe(true);
});

// v1.7: the heading of the result names the device that is still open (I-104)
test("T-150 Confirm: after one device, the heading and the page title name the one still open, in both orders", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.text("#done-title")).toBe("Hallway camera: done and checked. Living room TV still needs attention.");
  expect(app.doc.title).toContain("Living room TV still needs attention");
  app.reset();
  await saveFix(app, TV, "fixed");
  expect(app.text("#done-title")).toBe("Living room TV: done and checked. Hallway camera still needs attention.");
  expect(app.doc.title).toContain("Hallway camera still needs attention");
});

test("T-151 Confirm: after the last device, the heading names no other device", async (app) => {
  await saveFix(app, TV, "fixed");
  await saveFix(app, CAM, "fixed");
  expect(app.text("#done-title")).toBe("Both devices in Flat share are done and checked");
});

test("T-152 Confirm: a device left for later is still open in the heading, and only 'fixed' gets the new heading", async (app) => {
  await saveFix(app, TV, "later");
  expect(app.text("#done-title")).toBe("Not fixed yet: Living room TV");
  await saveFix(app, CAM, "fixed");
  expect(app.text("#done-title")).toBe("Hallway camera: done and checked. Living room TV still needs attention.");
});

test("T-153 Unit: the heading uses the names given, and a number when two or more are open", async (app) => {
  await app.open("index.html");
  const title = (outcome, open) => W().resultTitle(CAM, { outcome, worked: "yes" }, "Front door cam", open);
  expect(title("fixed", ["Old telly"])).toBe("Front door cam: done and checked. Old telly still needs attention.");
  expect(title("fixed", ["A", "B"])).toBe("Front door cam: done and checked. 2 devices still need attention.");
  expect(title("fixed", [])).toBe("Front door cam: done and checked");
  expect(title("expected", ["Old telly"])).toBe("Not fixed: Front door cam, marked as expected");
});

// v1.8: two pieces of NCSC advice as optional steps (I-106, I-107)
test("T-154 Act: the camera is reset first, and only then gets a new password", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  const steps = app.all("#steps .choice").map((x) => x.textContent);
  expect(steps[0]).toContain("Reset the camera");                       // required since v3.0: the evidence points to a stranger
  expect(steps[1]).toContain("password");
  expect(app.all("#extra-steps li").some((li) => li.textContent.includes("eset"))).toBe(false);
});

test("T-155 Act: the speaker tips add port forwarding, and what may stop working", async (app) => {
  await app.open("fix.html?id=spk2");
  expect(app.find("#extra").hidden).toBe(false);
  expect(app.text("#extra-steps")).toContain("Turn off port forwarding");
  expect(app.text("#extra-steps")).toContain("may stop working");
});

test("T-156 Confirm: the new tips do not change what counts as finished", async (app) => {
  const spk = findDeviceIn("spk2");
  expect(CAM.steps.filter((s) => s.required).length).toBe(3);
  expect(spk.steps.filter((s) => s.required).length).toBe(3);
  await saveFix(app, spk, "fixed");
  expect(app.text("#done-title")).toContain("Kitchen speaker: done and checked.");
  await app.open("network.html?h=h2");
  expect(app.all("#flagged .tag-attention").length).toBe(1);
});

// v1.9: four small faults found in a review (I-108 to I-111)
test("T-157 Act: an answer that is not saved is never cleared in silence", async (app) => {
  const spk = findDeviceIn("spk2");
  await app.open("fix.html?id=spk2");
  await pick(app, "#outcome-fixed");
  await pick(app, "#step-s1");
  expect(app.find("#outcome-fixed").checked).toBe(false);
  expect(app.text("#answer-dropped")).toBe(APP.answerCleared);
  await pick(app, "#step-s2");                                        // still true, so the note stays
  expect(app.text("#answer-dropped")).toBe(APP.answerCleared);
  await pick(app, "#step-" + spk.steps.filter((s) => s.required)[2].id);
  expect(app.find("#outcome-fixed").checked).toBe(true);
  expect(app.text("#answer-dropped")).toBe(APP.answerAuto);
});

test("T-158 Act: the note about a cleared answer goes away with a new answer", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#outcome-fixed");
  await pick(app, "#step-s1");
  await pick(app, "#outcome-later");
  expect(app.text("#answer-dropped")).toBe("");
  expect(app.find("#outcome-later").checked).toBe(true);
});

test("T-159 Confirm: copying the message says that it is not sent, and copying the record does not", async (app) => {
  expect(APP.copyDone).toContain("Copied, not sent");
  expect(APP.copyDone).toContain("the person who can help");
  expect(APP.copyRecordDone.includes("person who can help")).toBe(false);
  await chooseBlocked(app, CAM, "person", "s1");
  await app.click("#ask-copy");
  await new Promise((r) => setTimeout(r, 150));
  expect([APP.copyDone, APP.copyFailed].includes(app.text("#ask-copied"))).toBeTrue("Wrong answer after pressing Copy the message");
});

test("T-160 Confirm: the page says who to send the message to", async (app) => {
  await chooseBlocked(app, CAM, "person", "s1");
  expect(app.text("#recheck")).toContain("to the person who has the app or the password");
  await chooseBlocked(app, findDeviceIn("spk2"), "person", "s2");
  expect(app.text("#recheck")).toContain("to whoever looks after the router, such as a landlord");
});

test("T-161 Confirm: the heading says that the home is finished only when every required step is ticked", async (app) => {
  await saveFix(app, TV, "expected");                                 // Low risk: off the list, but its step is not done
  await saveFix(app, CAM, "fixed");
  expect(app.text("#done-title")).toBe("Hallway camera: done and checked");
  await saveFix(app, TV, "fixed");
  expect(app.text("#done-title")).toBe("Both devices in Flat share are done and checked");
  expect(app.doc.title).toContain("Both devices in Flat share are done and checked");
});

// --- v2.0: shorter pages on a phone. The test frame is 390 px wide ------------
test("T-162 On a phone, help and the words share one closed fold, and the Help link opens it", async (app) => {
  for (const url of ["index.html", "network.html?h=h1", "device.html?id=cam1", "fix.html?id=cam1", "privacy.html"]) {
    await app.open(url);
    expect(shown(app, "#help-fold p")).toBe(false);
    await app.click(".site-nav a[href='#help']");
    expect(shown(app, "#help-fold p")).toBe(true);
  }
  await app.open("fix.html?id=" + CAM.id);
  expect(app.text("#help-fold summary")).toBe(APP.helpFold);
  expect(app.all("#help-fold dt").length > 0).toBe(true);
});

test("T-163 Act: on a phone, tips, sources and the name share one closed fold, and a mistake in the name opens it", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  ["#extra-steps", "#advice ul", "#device-name"].forEach((sel) => expect(shown(app, sel)).toBe(false));
  app.find("#more-fold").open = true;
  expect(shown(app, "#extra-steps")).toBe(true);                      // one press is enough for the tips
  app.find("#more-fold").open = false;
  app.find("#device-name").value = "<b>";
  await app.click("button[type=submit]");
  expect(shown(app, "#device-name")).toBe(true);
});

test("T-164 Act: on a phone the hint of an answer shows once it is chosen, and stays in its label", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  const hint = () => app.find("label[for=outcome-blocked] .hint");
  expect(hint().getBoundingClientRect().height <= 1).toBe(true);
  expect(hint().textContent.length > 20).toBe(true);
  expect(app.doc.defaultView.getComputedStyle(hint()).display === "none").toBe(false);   // a screen reader can still read it
  await pick(app, "#outcome-blocked");
  expect(hint().getBoundingClientRect().height > 15).toBe(true);
});

test("T-165 Entry: on a phone the demo parts share one closed fold after the start button", async (app) => {
  await app.open("index.html");
  ["#about-demo", "#how-it-works"].forEach((sel) => expect(shown(app, sel)).toBe(false));
  const button = app.find("#start-form button[type=submit]");
  expect(Boolean(button.compareDocumentPosition(app.find("#demo-fold")) & 4)).toBe(true);
  ["#scan", "#scan-error"].forEach((sel) =>                            // never pushed down by an open fold
    expect(Boolean(app.find(sel).compareDocumentPosition(app.find("#demo-fold")) & 4)).toBe(true));
  await app.open("index.html?simulate=error");
  expect(shown(app, "#simulate-error")).toBe(true);
  await app.open("privacy.html");
  await app.open("index.html#about-demo");
  expect(shown(app, "#about-demo") && app.find("#about-demo").open).toBe(true);
});

test("T-166 Confirm: the record shows what is done and what is left without a press, also on a phone", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(shown(app, "#record-list")).toBe(true);
  expect(app.all("#record-list > li").length).toBe(FLAGGED.length);
  expect(app.text("#record-list")).toContain("Not done:");
});

// --- v2.1: faults named by a review of v2.0 --------------------------------------
test("T-167 Act: on a phone the last tick brings the save button into view, and does not cover that step", async (app) => {
  for (const d of ALL_FLAGGED) {
    await app.open("fix.html?id=" + d.id);
    for (const s of d.steps.filter((x) => x.required)) await pick(app, "#step-" + s.id);
    const save = app.find("#fix-form button[type=submit]").getBoundingClientRect();
    const last = app.all("#steps .choice").pop().getBoundingClientRect();
    expect(save.top >= 0 && save.bottom <= app.doc.defaultView.innerHeight).toBeTrue(d.id + ": Save is out of view");
    expect(last.bottom <= save.top || last.top >= save.bottom).toBeTrue(d.id + ": Save covers the last step");
  }
  expect(app.text("#steps-saved")).toContain("Save your answer to finish");
});

test("T-168 Confirm: an answer that leaves the device open names the other open device, with its button in the panel", async (app) => {
  await chooseBlocked(app, CAM, "person", "s1");
  expect(app.text("#household-progress")).toContain("Living room TV also needs attention");
  expect(Boolean(app.find("#next-device").closest("#result"))).toBe(true);
  expect(app.text("#next-device")).toBe("Next device: Living room TV");                                 // it opens the device page, not the steps
  expect(Boolean(app.find("#ask").compareDocumentPosition(app.find("#next-device")) & 4)).toBe(true);   // the message comes first
  await saveFix(app, CAM, "later");
  expect(Boolean(app.find("#next-device").closest("#main-action"))).toBe(true);
  expect(app.text("#household-progress")).toContain("Living room TV also needs attention");
  await saveFix(app, TV, "fixed");
  expect(app.text("#household-progress").includes("also needs")).toBe(false);                          // the heading names it
});

test("T-169 Help: every message starts with who it is for", async (app) => {
  await app.open("index.html");
  const to = (id, blockedStep, reason) => W().helpMessage(ALL_FLAGGED.find((d) => d.id === id), { outcome: "blocked", blockedStep, reason, steps: [], ref: "HL-12345" }).split("\n")[0];
  expect(to("cam1", "s1", "person")).toBe("To the person who has the app or the password:");
  expect(to("cam1", "s1", "setting")).toBe("To the maker's support team:");
  expect(to("spk2", "s2", "person")).toBe("To whoever looks after the router:");
  expect(to("spk2", "s2", "router")).toBe("To Brightline support:");
  expect(to("spk2", "s2", "setting")).toBe("To Brightline support:");
});

test("T-170 Help: after copying, and on the list, HomeLens asks if the person has answered and leads back to the steps", async (app) => {
  await chooseBlocked(app, CAM, "person", "s1");
  expect(app.text("#ask-answered")).toBe("");
  await app.click("#ask-copy");
  expect(app.text("#ask-answered")).toContain(APP.answeredQuestion);
  await app.open("network.html?h=" + H1.id);
  const card = app.all("#still-open a").find((a) => a.textContent.includes(CAM.name));
  expect(card.textContent).toContain(APP.answeredQuestion);
  expect(card.getAttribute("href")).toBe("fix.html?id=" + CAM.id);
  const other = app.all("#still-open a").find((a) => a.textContent.includes(TV.name));
  expect(other.textContent.includes(APP.answeredQuestion)).toBe(false);
});

test("T-171 Confirm: the result is green only when no required step is left in the home", async (app) => {
  const green = () => app.find("#result").classList.contains("is-finished");
  const colour = () => app.doc.defaultView.getComputedStyle(app.find("#result-icon")).color;
  await saveFix(app, CAM, "fixed");
  expect(green()).toBe(false);
  const before = colour();
  await saveFix(app, TV, "expected");                                  // Low risk: off the list, but its step is not done
  expect(green()).toBe(false);
  await saveFix(app, TV, "fixed");
  expect(green()).toBe(true);
  expect(colour() === before).toBe(false);
});

test("T-172 Check: the optional question and the words start closed, and an answered question is open", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  expect(app.find("#teachback-details").open).toBe(false);
  expect(shown(app, "dl.glossary")).toBe(false);
  app.find("#teachback-details").open = true;
  await app.choose("#tb-" + CAM.teachBack.answer);
  await app.click("#teachback-form button[type=submit]");
  await app.open("device.html?id=" + CAM.id);
  expect(app.find("#teachback-details").open).toBe(true);
});

// --- v2.2: faults named by a review of v2.1 --------------------------------------
test("T-173 Check: the explanation starts with one line that says what is wrong", async (app) => {
  for (const d of ALL_FLAGGED) {
    await app.open("device.html?id=" + d.id);
    const line = app.find("#explanation .in-short");
    expect(line.textContent).toBe("In short: " + d.explanation.short);
    expect(line.textContent.split(" ").length <= 20).toBeTrue(d.id + ": too long");
    expect(Boolean(line.compareDocumentPosition(app.find("#explanation h3")) & 4)).toBe(true);
  }
});

test("T-174 Confirm: the result and the record say what is wrong, and 'was' only when the device is finished", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await tickRequired(app, CAM);                                        // ticked, but no answer is saved yet
  await saveFix(app, TV, "later");
  expect(app.text("#cause")).toBe("What is wrong: " + TV.cause);
  expect(app.text("#record-list")).toContain("What is wrong: " + CAM.cause);
  await saveFix(app, CAM, "fixed");
  expect(app.text("#cause")).toBe("What was wrong: " + CAM.cause);
  expect(app.text("#record-list")).toContain("What is wrong: " + TV.cause);
  expect(app.text("#record-list")).toContain("What was wrong: " + CAM.cause + " Done:");
});

test("T-175 Act: on a phone the fold names the sources, and 'I expected this' always shows its condition", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  expect(app.text("#more-fold > summary")).toContain("Where these steps come from");
  expect(app.find("label[for=outcome-expected] .hint").getBoundingClientRect().height > 15).toBe(true);
});

test("T-176 Error: after a missed step the save bar does not cover it, and it comes back with the last tick", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-s5");
  await pick(app, "#step-s1");
  await pick(app, "#outcome-fixed");
  await app.click("button[type=submit]");
  const bar = () => app.doc.defaultView.getComputedStyle(app.find("#fix-form .action-bar")).position;
  expect(bar()).toBe("static");
  await pick(app, "#step-s2");
  expect(bar()).toBe("sticky");
});

test("T-177 Help: what a press on Copy did stands right after that button", async (app) => {
  await chooseBlocked(app, CAM, "person", "s1");
  expect(app.find("#ask-copy").nextElementSibling.id).toBe("ask-copied");
  expect(app.find("#ask-copied").nextElementSibling.id).toBe("ask-answered");
  expect(app.find("#ask-answered").nextElementSibling.id).toBe("back-steps");
  expect(app.find("#record-copy").nextElementSibling.id).toBe("record-copied");
});

test("T-178 Help: for a step in the TV's own menu, nobody is said to have an app or a password", async (app) => {
  await app.open("fix.html?id=" + TV.id);
  await pick(app, "#outcome-blocked");
  expect(app.text("label[for=reason-person]")).toBe("Someone else looks after this device");
  await pick(app, "#reason-person");
  await app.click("button[type=submit]");
  expect(app.text("#ask-text")).toContain("To the person who looks after this device:");
  expect(/the app|password/.test(app.text("#recheck"))).toBe(false);
});

test("T-179 Check: a wrong answer moves focus to the feedback, as a right one does", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  app.find("#teachback-details").open = true;
  for (const o of [CAM.teachBack.options.find((x) => x.value !== CAM.teachBack.answer).value, CAM.teachBack.answer]) {
    await app.choose("#tb-" + o);
    await app.click("#teachback-form button[type=submit]");
    expect(app.focused().id).toBe("teachback-result");
  }
});

test("T-180 Entry: the check is announced at the start and at the end, not at each stage", async (app) => {
  await app.open("index.html");
  await app.choose("#household-h1");
  expect(app.all("#scan [aria-live], #scan [role=status], #scan [role=alert]").length + app.all("#scan[aria-live], #scan[role]").length).toBe(0);
  expect(app.find("#scan-title").getAttribute("tabindex")).toBe("-1");      // focus goes here, so the start is read
  expect(app.find("#scan-error").getAttribute("role")).toBe("alert");
});

test("T-181 Entry: one fold holds the demo options, with the same name on a phone", async (app) => {
  await app.open("index.html");
  expect(app.all("#start-form details").length).toBe(1);                 // one fold for the demo, so that no two sound alike
  expect(app.find("#demo-controls").closest("details").id).toBe("other-homes");
});

// --- v3.0 and v3.1: "Did it work?" The result depends on what the person saw --------------------
const doSteps = async (app, device) => {                                // the steps only, without the check
  await app.open("fix.html?id=" + device.id);
  await tickRequired(app, device);
  await app.choose("#outcome-fixed");
  await app.click("button[type=submit]");
};
const answerWorked = async (app, value) => {
  await app.choose("#worked-" + value);
  await app.click("#worked-form button");
};

test("T-182 Worked: after the steps the page asks for something the person can see, and claims nothing yet", async (app) => {
  await doSteps(app, CAM);
  expect(app.text("#worked-form legend")).toBe(CAM.worked.question);
  expect(app.text("#worked-how")).toBe(CAM.worked.how);
  expect(app.all("#worked-form input").length).toBe(3);
  expect(app.all("#worked-form input:checked").length).toBe(0);
  expect(app.find("#main-action").hidden).toBe(true);                  // one thing to do: answer
  expect(app.text("#record")).toContain(APP.recordUnchecked);
});

test("T-183 Error: saving the check without an answer says so and moves focus to the message", async (app) => {
  await doSteps(app, CAM);
  await app.click("#worked-form button");
  expect(app.text("#error-summary")).toContain(APP.errorWorked);
  expect(app.focused().id).toBe("error-summary");
  expect(SAVED().devices[CAM.id].worked === undefined || SAVED().devices[CAM.id].worked === null).toBe(true);
});

test("T-184 Worked: 'yes, it worked' says whose result it is, and shows the provider's signal apart", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "yes");
  await wait(50);
  expect(app.text("#done-title")).toContain("done and checked");
  expect(app.text("#worked-result")).toContain("This is your result");
  expect(app.text("#recheck")).toBe(CAM.worked.signal);
  expect(app.text("#record")).toContain("Checked by you: " + CAM.worked.yes.seen);
});

test("T-185 Worked: 'it did not work' opens the device again and takes back one tick, on every page", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "no");
  expect(app.text("#done-title")).toContain("Not fixed yet");
  expect(app.text("#back-steps")).toBe("Do step 2 again");
  expect(app.all("#recheck.recheck-sim").length).toBe(0);              // no provider signal that could sound like good news
  expect(app.text("#household-progress")).toContain("0 of 2");
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#still-open")).toContain(APP.status.fixedFailed);
  await app.open("fix.html?id=" + CAM.id);
  expect(app.find("#step-s1").checked).toBe(false);
  expect(app.find("#step-s5").checked && app.find("#step-s2").checked).toBe(true);
  expect(app.all("input[name=outcome]:checked").length).toBe(0);
});

test("T-186 Worked: doing the step again asks again, and a second check can succeed", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "no");
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-s1");
  await app.click("button[type=submit]");
  expect(app.text("#worked-form legend")).toBe(CAM.worked.question);
  await answerWorked(app, "yes");
  expect(app.text("#done-title")).toContain("done and checked");
});

test("T-187 Worked: 'I can't check now' is never shown as checked, in the heading, the record or the list", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  expect(app.text("#done-title")).toBe("Hallway camera: steps done, not checked yet");
  expect(app.text("#worked-result")).toContain(CAM.worked.how);
  await saveFix(app, TV, "fixed");
  expect(app.find("#result").classList.contains("is-finished")).toBe(false);
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#all-resolved")).toContain("Not checked yet: Hallway camera");
  expect(app.text("#check-count")).toBe("1 device still to check");
  expect(app.text("#answered").includes("Hallway camera")).toBe(false);                         // not under "What you did" until somebody has looked
  const card = app.all("#to-check .device").find((x) => x.textContent.includes("Hallway camera"));
  expect(card.textContent).toContain(APP.status.fixedUnchecked);
  expect(card.getAttribute("href")).toContain("done.html");            // straight to the question
});

test("T-188 Worked: a check left for later can be done later", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  await app.click("#worked-again");
  expect(app.text("#worked-form legend")).toBe(CAM.worked.question);
});

test("T-189 Unit: every flagged device has a check, and its failed answer points to a required step", async (app) => {
  const all = HOUSEHOLDS.flatMap((h) => h.devices).filter((d) => d.state === "attention");
  expect(all.length).toBe(4);
  for (const d of all) {
    expect(!!(d.worked.question && d.worked.how && d.worked.yes.seen && d.worked.no.seen && d.worked.signal)).toBe(true);
    expect(d.steps.some((x) => x.required && x.id === d.worked.no.step)).toBe(true);
  }
});

test("T-190 Robust: a damaged or misplaced check answer is dropped", async (app) => {
  await app.open("index.html");
  expect(W().cleanRecord({ outcome: "fixed", ref: "HL-12345", worked: "hacked" }).worked).toBe(undefined);
  expect(W().cleanRecord({ outcome: "later", ref: "HL-12345", worked: "yes" }).worked).toBe(undefined);
  expect(W().cleanRecord({ outcome: "fixed", ref: "HL-12345", worked: "no" }).worked).toBe("no");
});

test("T-191 Confirm: the record says when it was written and the risk of each device", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.text("#record-date")).toMatch(/^Written on \d{1,2} \w+ \d{4}/);
  expect(app.text("#record-list li:last-child")).toContain("Risk at the check: " + CAM.risk);
});

test("T-192 Entry: the page opens on the message, and one press starts the check", async (app) => {
  await app.open("index.html");
  await app.click("#start-form button[type=submit]");
  expect(app.page()).toBe("network.html");
  expect(app.text("#page-title")).toContain(H1.name);
});

test("T-193 Worked: without a check the provider's signal waits, and the bar counts nothing yet", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  await wait(50);
  expect(app.text("#recheck")).toBe(APP.signalWaits);
  expect(app.text("#household-progress")).toBe("Done and checked: 0 of 2 devices in Flat share. Still to check: 1. Still to fix: 1");
  expect(app.find("#household-bar").value).toBe(0);
  await app.click("#worked-again");
  await answerWorked(app, "yes");
  expect(app.find("#household-bar").value).toBe(1);
  expect(app.text("#household-progress").toLowerCase().includes("still to check")).toBe(false);
});

test("T-194 Act: the help for the reset is open from the start, the rest is folded", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  expect(app.all(".how-to").map((x) => x.open).join()).toBe("true,false,false");
  expect(app.text(".how-to p")).toContain("reset button");
});

test("T-195 Worked: one device unchecked and the other finished is not presented as the end", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  await doSteps(app, TV);
  await answerWorked(app, "yes");
  expect(app.text("#done-title")).toBe("Living room TV: done and checked. Hallway camera is still to check.");
  expect(app.text("#main-action .button-primary")).toBe("Check Hallway camera now");
  await app.open("index.html");
  expect(app.text("#carry-on")).toContain("1 device still to check");
  await app.open("network.html?h=" + H1.id);
  expect(app.text("#summary .lead")).toBe("1 device still to check");
  expect(app.all("#attention-count").length).toBe(0);
  expect(app.all(".progress li:nth-child(4).is-done").length).toBe(0);
  await app.click("#to-check a");
  expect(app.text("#worked-form legend")).toBe(CAM.worked.question);   // straight to the question
  await answerWorked(app, "yes");
  expect(app.text("#done-title")).toBe("Both devices in Flat share are done and checked");
});

test("T-196 Worked: before anyone has looked, nothing speaks of the fault in the past", async (app) => {
  await doSteps(app, CAM);
  expect(app.text("#cause")).toBe("What Brightline found: " + CAM.cause);
  expect(app.find("#next-device").hidden).toBe(true);                  // one question first
  await answerWorked(app, "later");
  expect(app.text("#record-list")).toContain("What Brightline found: " + CAM.cause);
  await app.click("#worked-again");
  await answerWorked(app, "yes");
  expect(app.text("#cause")).toBe("What was wrong: " + CAM.cause);
});

test("T-197 Start: a device not checked and another still open are both counted", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  await app.open("index.html");
  expect(app.text("#carry-on")).toBe("Carry on with Flat share: 1 device left, 1 still to check");
});

test("T-198 Worked: while the question is open, no second button offers to open it", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  await app.open("done.html?id=" + CAM.id + "&check=1");
  expect(app.text("#worked-form legend")).toBe(CAM.worked.question);
  expect(app.all("#worked-again").length).toBe(0);
});

test("T-199 Worked: the result says which step the check proves, and what rests on the person's word", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "yes");
  expect(app.text("#worked-result")).toContain("Your check covers step 2. For steps 1 and 3, HomeLens has only your word.");
});

test("T-200 Entry: the message names the kinds of device in that home, and a quiet home has no message", async (app) => {
  await app.open("index.html");
  expect(app.text("#alert blockquote")).toContain("A camera and a TV");
  await pick(app, "#household-h2");
  expect(app.text("#alert blockquote")).toContain("A speaker and a smart plug");
  await pick(app, "#household-h3");
  expect(app.text("#alert blockquote")).toBe(APP.noAlertText);
  expect(app.find("#real-message").hidden).toBe(true);
});

test("T-201 Find: the page title counts what is still to check when no device is open", async (app) => {
  for (const d of [CAM, HOUSEHOLDS[0].devices.find((x) => x.id === "tv1")]) { await doSteps(app, d); await answerWorked(app, "later"); }
  await app.open("network.html?h=h1");
  expect(app.doc.title).toContain("Flat share: 2 devices still to check");
});

test("T-202 Check: the evidence says who saw it and what nobody saw", async (app) => {
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#seen-source")).toContain("Brightline's check of your network traffic");
});

test("T-203 Check: steps done but not checked does not look finished on the page of the device", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#action h2")).toBe("Steps done, not checked");
  expect(app.all(".progress li")[3].classList.contains("is-done")).toBe(false);
  expect(app.find("#check-now").getAttribute("href")).toContain("check=1");
  await app.click("#check-now");
  await answerWorked(app, "yes");
  await app.open("device.html?id=" + CAM.id);
  expect(app.text("#action h2")).toBe("Done and checked");
  expect(app.all("#check-now").length).toBe(0);
});

test("T-204 Worked: 'Do step 2 again' leads to step 2 itself", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "no");
  await app.click("#back-steps");
  await wait(80);
  expect(app.doc.activeElement.id).toBe("step-" + CAM.worked.no.step);
});

test("T-205 Worked: with nothing left to fix, checking is the main button, and the next steps fit the state", async (app) => {
  await doSteps(app, TV);
  await answerWorked(app, "yes");
  await doSteps(app, CAM);
  expect(app.text("#next")).toContain(APP.nextSteps.fixedAsk[0]);
  await answerWorked(app, "later");
  expect(app.find("#main-action .button-primary").id).toBe("worked-again");
  expect(app.text("#next")).toContain(APP.nextSteps.fixedLater[0]);
});

test("T-206 Worked: the record and the last result keep the limit of each check", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "yes");
  await doSteps(app, TV);
  await answerWorked(app, "yes");
  expect(app.text("#worked-result")).toContain("Hallway camera: On your word only: steps 1 and 3.");
  expect(app.text("#record")).toContain("On your word only: steps 1 and 3.");
});

test("T-207 Expected: a Low risk that nobody fixed does not look finished", async (app) => {
  await saveFix(app, TV, "expected");
  expect(app.all(".progress li")[3].classList.contains("is-done")).toBe(false);
  await app.open("network.html?h=h1");
  expect(app.text("#expected-count")).toContain("not fixed");
});

test("T-208 Expected: with every step done, 'I expected this' does not skip the check or hide a failed one", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "no");
  await app.open("fix.html?id=" + CAM.id);
  for (const s of CAM.steps.filter((x) => x.required)) if (!app.find("#step-" + s.id).checked) await pick(app, "#step-" + s.id);
  await pick(app, "#outcome-expected");
  await app.click("#fix-form button[type=submit]");
  expect(app.text("#worked-form legend")).toBe(CAM.worked.question);
  expect(app.text("#household-progress")).toContain("Done and checked: 0 of 2");
  await app.open("network.html?h=h1");
  expect(app.text("#attention-count") + app.text("#check-count")).toContain("still to check");
});

test("T-209 Act: help for a ticked step is folded, and the failed step shows its own", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "no");
  await app.click("#back-steps");
  await wait(80);
  expect(app.find("#how-" + CAM.worked.no.step).open).toBe(true);
  expect(app.find("#how-s5").open).toBe(false);
});

test("T-210 Helper: the message for the person with the app also asks them to try the old password", async (app) => {
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#outcome-blocked");
  await pick(app, "#blocked-s1");
  await pick(app, "#reason-person");
  await app.click("#fix-form button[type=submit]");
  expect(app.text("#ask-text")).toContain(CAM.worked.helper);
  expect(app.text("#ask-text").includes("{")).toBe(false);
});

test("T-211 Worked: the question comes straight after the title, says where the old password is and speaks to a helper", async (app) => {
  await doSteps(app, CAM);
  const order = app.all("#result > *").map((x) => x.id);
  expect(order.indexOf("recheck") < order.indexOf("cause")).toBe(true);
  expect(app.text("#worked-helper")).toContain("label");
  expect(app.text("#worked-helper")).toContain(APP.workedHelper);
});

test("T-212 List: one device to check and one marked as expected are both named", async (app) => {
  await doSteps(app, CAM);
  await app.open("fix.html?id=" + TV.id);
  await pick(app, "#outcome-expected");
  await app.click("#fix-form button[type=submit]");
  await app.open("network.html?h=h1");
  expect(app.text("#all-resolved")).toContain("Not checked yet: Hallway camera");
  expect(app.text("#all-resolved")).toContain("expected");
});

test("T-213 Confirm: the last result links to the record from the top, and no other result does", async (app) => {
  await saveFix(app, CAM, "fixed");
  expect(app.find("#to-record").hidden).toBe(true);
  await saveFix(app, TV, "fixed");
  expect(app.find("#to-record").hidden).toBe(false);
  expect(app.find("#to-record a").getAttribute("href")).toBe("#record");
});

test("T-214 Confirm: a checked result says straight under its title that HomeLens cannot tell if the home is safe", async (app) => {
  await doSteps(app, CAM);
  expect(app.find("#not-safe").hidden).toBe(true);                     // the question comes first
  await answerWorked(app, "no");
  expect(app.find("#not-safe").hidden).toBe(true);                     // "Not fixed yet" says enough
  await app.open("fix.html?id=" + CAM.id);
  await pick(app, "#step-s1");
  await app.click("button[type=submit]");
  await answerWorked(app, "yes");
  expect(app.find("#not-safe").hidden).toBe(false);
  expect(app.text("#not-safe")).toBe(APP.notSafe);
  expect(app.find("#done-title").nextElementSibling.id).toBe("not-safe");
});

test("T-215 Worked: the help for a lost old password is open, and the last result, if unchecked, has one main button, 'Check it now'", async (app) => {
  await doSteps(app, CAM);
  expect(app.find("#worked-helper").open).toBe(true);
  await answerWorked(app, "later");
  expect(app.find("#not-safe").hidden).toBe(false);
  await saveFix(app, TV, "fixed");
  await app.open("done.html?id=" + CAM.id);
  const main = app.all("#content a.button-primary, #content button.button-primary").filter((b) => b.getClientRects().length);
  expect(main.map((b) => b.id).join(" ")).toBe("worked-again");
});

// --- v3.7: a message that names no device, and the day of the check (T-216 to T-228) ---------
const whichAnswers = async (app, says, have) => {
  await app.open("which.html");
  await app.choose("#says-" + says);
  for (const id of have) await app.choose("#have-" + id);
  await app.click("#which-form button[type=submit]");
};
const whichOrder = (app) => app.all("#which-list > li").map((x) => x.id.replace("kind-", "")).join(" ");

test("T-216 Entry: a message that names no device has its own way on, under the message", async (app) => {
  await app.open("index.html");
  expect(app.find("#no-device").getAttribute("href")).toBe("which.html");
  await app.click("#no-device");
  expect(app.page()).toBe("which.html");
  expect(app.text("#which-intro")).toBe(WHICH.intro);
  expect(app.text("#which-real")).toContain("cannot see them");
});

test("T-217 Which: without answers, both questions are named and focus moves to the summary", async (app) => {
  await app.open("which.html");
  await app.click("#which-form button[type=submit]");
  expect(app.text("#error-summary")).toContain(WHICH.errorSays);
  expect(app.text("#error-summary")).toContain(WHICH.errorHave);
  expect(app.focused().id).toBe("error-summary");
  expect(app.find("#which-result").hidden).toBe(true);
});

test("T-218 Which: the list has only what the person has, likeliest first, and says why", async (app) => {
  await whichAnswers(app, "none", ["computer", "tv", "router", "camera"]);
  expect(whichOrder(app)).toBe("camera router tv computer");
  expect(app.text("#which-why")).toBe(WHICH.why.none);
  expect(app.focused().id).toBe("which-title");
});

test("T-219 Which: Mirai leaves computers and phones out, and the page says so", async (app) => {
  await whichAnswers(app, "smart", ["computer", "camera"]);
  expect(whichOrder(app)).toBe("camera");
  expect(app.text("#which-left")).toContain("computer, phone or tablet");
});

test("T-220 Which: a message about a computer puts computers first", async (app) => {
  await whichAnswers(app, "computer", ["camera", "computer"]);
  expect(whichOrder(app)).toBe("computer camera");
});

test("T-221 Which: Mirai and only a computer gives no list, but a way on", async (app) => {
  await whichAnswers(app, "smart", ["computer"]);
  expect(app.text("#which-title")).toBe(WHICH.onlyLeft);
  expect(app.find("#which-list").hidden).toBe(true);
  expect(app.find("#which-done").hidden).toBe(true);
  expect(app.text("#which-ask-text")).toBe(WHICH.ask);
});

// Ticks every step of one device on the list, then answers "Did it work?" if an answer is given
const whichSteps = async (app, id, worked) => {
  for (const b of app.all("#steps-" + id + " input")) if (!b.checked) await pick(app, "#" + b.id);
  if (!worked) return;
  await app.choose("#worked-" + id + "-" + worked);
  await app.click("#save-" + id);
};

test("T-222 Which: steps done is not checked, and only 'it worked' counts", async (app) => {
  await whichAnswers(app, "none", ["camera", "tv"]);
  await whichSteps(app, "camera");
  expect(app.text("#which-progress")).toBe("0 of 2 checked");
  expect(app.text("#now-camera")).toBe(WHICH.status.later);
  await whichSteps(app, "camera", "yes");
  expect(app.text("#which-progress")).toBe("1 of 2 checked");
  expect(app.find("#which-all").hidden).toBe(true);
  await whichSteps(app, "tv", "yes");
  expect(app.find("#which-all").hidden).toBe(false);
  expect(app.text("#which-all")).toContain("If another message comes");
});

test("T-223 Which: 'it did not work' takes back the step that the check covers and leads to it", async (app) => {
  await whichAnswers(app, "none", ["camera"]);
  await whichSteps(app, "camera", "no");
  expect(app.find("#step-camera-1").checked).toBe(true);
  expect(app.find("#step-camera-2").checked).toBe(false);
  expect(app.focused().id).toBe("step-camera-2");
  expect(app.text("#say-camera")).toContain("Do step 2 again");
  expect(app.text("#now-camera")).toContain("do step 2 again");
  expect(app.find("#check-camera").hidden).toBe(true);
  expect(app.text("#which-progress")).toBe("0 of 1 checked");
});

test("T-224 Which: the answers and their dates are still there later, and Reset removes them", async (app) => {
  await whichAnswers(app, "none", ["camera"]);
  await whichSteps(app, "camera", "yes");
  await app.open("which.html");
  expect(app.find("#worked-camera-yes").checked).toBe(true);
  expect(app.text("#which-record")).toMatch(/steps done \d{1,2} \w+ \d{4}.*Checked \d{1,2} \w+ \d{4}.*: step 2 worked/);
  await app.click("#reset");
  await app.click("#reset-yes");
  await app.open("which.html");
  expect(app.find("#which-form").hidden).toBe(false);
  expect(app.all("#which-form input:checked").length).toBe(0);
});

test("T-225 Which: the answers can be changed without losing what was done", async (app) => {
  await whichAnswers(app, "none", ["camera"]);
  await whichSteps(app, "camera", "yes");
  await app.click("#which-change");
  expect(app.find("#have-camera").checked).toBe(true);
  await app.choose("#have-tv");
  await app.click("#which-form button[type=submit]");
  expect(app.text("#which-progress")).toBe("1 of 2 checked");
});

test("T-226 Which: the page never says which device it is or that the home is safe", async (app) => {
  await whichAnswers(app, "none", WHICH.kinds.map((k) => k.id));
  for (const k of WHICH.kinds) await whichSteps(app, k.id, "yes");
  expect(app.text("#which-limit")).toContain("cannot tell which of these caused the message");
  expect(/your home is now|is safe now|we found|HomeLens found/i.test(app.text("#content"))).toBe(false);
});

test("T-227 Which: damaged saved answers are dropped", async (app) => {
  await app.open("index.html");
  const w = W().cleanWhich({ says: "x", have: ["camera", "car"], answers: { camera: { steps: [0, 1, 2], worked: "yes", at: "never" }, car: { steps: [0], at: "2026-12-29T10:00:00Z" }, router: { value: "yes", at: "2026-12-29T10:00:00Z" }, printer: { steps: [0, 7], worked: "yes", at: "2026-12-29T10:00:00Z" }, tv: { steps: [0, 1, 2], at: "2026-12-29T10:00:00Z" } } });
  expect(w.says).toBe(null);
  expect(w.have.join()).toBe("camera");
  expect(Object.keys(w.answers).sort().join()).toBe("printer,tv");      // the router is an answer of v3.7, without steps
  expect(w.answers.printer.steps.join()).toBe("0");
  expect(w.answers.printer.worked === undefined).toBe(true);
  expect(W().cleanWhich("text").have.length).toBe(0);
});

test("T-228 Record: a check on another day keeps its own date, and the record carries the later one", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "later");
  // The steps were done ten days ago
  const old = new Date(Date.now() - 10 * 86400000).toISOString();
  const s = W().loadState();
  s.devices[CAM.id].at = old;
  W().saveState(s);
  await app.open("done.html?id=" + CAM.id);
  await app.click("#worked-again");
  await answerWorked(app, "yes");
  const day = (x) => W().longDate(x).split(" at ")[0].split(",")[0];
  const line = app.text("#record-list li:last-child") + app.text("#record-list");
  expect(line).toContain("Saved on " + day(old));
  expect(line).toContain("Checked on " + day(new Date().toISOString()));
  expect(app.text("#record-date")).toContain(day(new Date().toISOString()));
  // New steps start again: no check date until somebody looks
  await doSteps(app, CAM);
  expect(app.text("#record-list").includes("Checked on")).toBe(false);
});

test("T-229 Which: the first device that is not checked is open, and each line says how far it is", async (app) => {
  await whichAnswers(app, "none", ["camera", "tv"]);
  expect(app.find("#kind-camera details").open).toBe(true);
  expect(app.find("#kind-tv details").open).toBe(false);
  await whichSteps(app, "camera", "yes");
  expect(app.text("#now-camera")).toBe("Checked: step 2 worked");
  await app.open("which.html");
  expect(app.find("#kind-camera details").open).toBe(false);
  expect(app.find("#kind-tv details").open).toBe(true);
});

// --- v3.8: the list asks for the steps first, and the public page has no comparison mode (T-230 to T-236) ---------
test("T-230 Which: 'Did it work?' comes only when every step is ticked, and a step taken back removes the answer", async (app) => {
  await whichAnswers(app, "none", ["camera"]);
  expect(app.find("#check-camera").hidden).toBe(true);
  await pick(app, "#step-camera-1");
  await pick(app, "#step-camera-2");
  expect(app.find("#check-camera").hidden).toBe(true);
  expect(app.text("#now-camera")).toBe("2 of 3 steps done");
  await whichSteps(app, "camera", "yes");
  expect(app.text("#now-camera")).toBe("Checked: step 2 worked");
  app.find("#step-camera-3").checked = false;
  app.find("#step-camera-3").dispatchEvent(new Event("change", { bubbles: true }));
  expect(app.find("#check-camera").hidden).toBe(true);
  expect(app.text("#which-progress")).toBe("0 of 1 checked");
});

test("T-231 Which: after a failed check, the step done again brings the question back, not the old answer", async (app) => {
  await whichAnswers(app, "none", ["camera"]);
  await whichSteps(app, "camera", "no");
  await app.open("which.html");
  expect(app.text("#which-record")).toContain("it did not work. Step 2 is still to do again");
  await pick(app, "#step-camera-2");
  expect(app.find("#check-camera").hidden).toBe(false);
  expect(app.find("#worked-camera-later").checked).toBe(true);
  expect(app.text("#now-camera")).toBe(WHICH.status.later);
});

test("T-232 Which: the check of each device covers one of its own steps", async (app) => {
  await app.open("index.html");
  for (const k of WHICH.kinds) expect(k.covers >= 0 && k.covers < k.steps.length).toBe(true);
});

test("T-233 Which: the reason for the order gives the count, not 'most'", async (app) => {
  await whichAnswers(app, "smart", ["camera", "tv"]);
  expect(app.text("#which-why")).toContain("of 95 customers");
  expect(app.text("#which-why")).toContain("36 named a camera");
  expect(/\bmost\b/i.test(app.text("#which-why"))).toBe(false);
});

test("T-234 Entry: a list that is not finished is on the start page, and says when it is", async (app) => {
  await app.open("index.html");
  expect(app.find("#carry-on").hidden).toBe(true);
  await whichAnswers(app, "none", ["camera", "tv"]);
  await whichSteps(app, "camera", "yes");
  await app.open("index.html");
  expect(app.text("#carry-on-list")).toBe("Carry on with your own list: 1 device left");
  await app.click("#carry-on-list");
  await whichSteps(app, "tv", "yes");
  await app.open("index.html");
  expect(app.text("#carry-on-list")).toBe(WHICH.carryOnDone);
});

test("T-235 Confirm: no address turns the question 'Did it work?' off", async (app) => {
  await app.open("index.html?ask=off");
  await doSteps(app, CAM);
  expect(app.find("#worked-form").getClientRects().length > 0).toBe(true);
  expect(app.text("#done-title")).toBe(W().fill(APP.doneTitles.ask, { name: CAM.name }));
});

test("T-236 Accessible: a question with an error keeps its own hint, also after the error is gone", async (app) => {
  await app.open("which.html");
  await app.click("#which-form button[type=submit]");
  expect(app.find("#have-group").getAttribute("aria-describedby")).toBe("have-hint have-group-error");
  await app.choose("#have-camera");
  await app.click("#which-form button[type=submit]");
  expect(app.find("#have-group").getAttribute("aria-describedby")).toBe("have-hint");
});

// --- v3.9: the way on for a message that names no device is easier to see (T-237 to T-239) ---------
test("T-237 Entry: the way on for a message with no device is a button, above 'See my devices'", async (app) => {
  await app.open("index.html");
  const way = app.find("#no-device"), main = app.find("#start-form button[type=submit]");
  const box = way.getBoundingClientRect(), style = W().getComputedStyle(way);
  expect(box.height >= 44).toBe(true);
  expect(parseFloat(style.borderTopWidth) >= 1 && style.borderTopStyle === "solid").toBe(true);
  expect(Boolean(way.compareDocumentPosition(main) & 4)).toBe(true);        // 4: main comes after it
});

test("T-238 Which: the router's step says which password, and that the Wi-Fi one stays", async (app) => {
  await app.open("which.html");
  await app.choose("#says-none");
  await app.choose("#have-router");
  await app.click("#which-form button[type=submit]");
  const step = app.text("#steps-router");
  expect(step).toContain("settings page");
  expect(step).toContain("Your Wi-Fi password stays the same");
  expect(step).toContain("sticker");
  expect(WHICH.kinds.find((k) => k.id === "router").check).toContain("not the Wi-Fi one");
});

test("T-239 Which: with no device named, the page says where the order comes from", async (app) => {
  await app.open("which.html");
  await app.choose("#says-none");
  await app.choose("#have-router");
  await app.choose("#have-tv");
  await app.click("#which-form button[type=submit]");
  expect(app.text("#which-why")).toContain("virus scan");
  expect(app.text("#which-why")).toContain("one study");
});

// --- v3.10: every answer gets a reply, a check is not lost, and the end says what was wrong (T-240 to T-244) ---------
test("T-240 Which: 'I have not checked yet' gets a reply, and the device stays unchecked", async (app) => {
  await whichAnswers(app, "none", ["router"]);
  await whichSteps(app, "router");
  expect(app.text("#saved-router")).toBe("");
  await app.choose("#worked-router-later");
  await app.click("#save-router");
  expect(app.text("#saved-router")).toBe(WHICH.savedLater);
  expect(app.text("#now-router")).toBe(WHICH.status.later);
  await app.choose("#worked-router-yes");
  await app.click("#save-router");
  expect(app.text("#saved-router")).toBe(WHICH.saved);
});

test("T-241 Which: another step changed after a failed check keeps the day of that check", async (app) => {
  await whichAnswers(app, "none", ["router"]);
  await whichSteps(app, "router", "no");
  const s = SAVED(), k = WHICH.kinds.find((x) => x.id === "router");
  s.which.answers.router.at = "2026-12-20T10:00:00.000Z";
  localStorage.setItem("m40707-homelens", JSON.stringify(s));
  await app.open("which.html");
  const other = app.find("#step-router-" + (k.covers === 0 ? 2 : 1)), had = SAVED().which.answers.router.steps.length;
  other.checked = false;
  other.dispatchEvent(new Event("change", { bubbles: true }));
  expect(SAVED().which.answers.router.steps.length).toBe(had - 1);
  expect(SAVED().which.answers.router.worked).toBe("no");
  expect(SAVED().which.answers.router.at).toBe("2026-12-20T10:00:00.000Z");
});

test("T-242 Act: a new name for a checked device keeps its check; the same form with no change asks again", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "yes");
  const before = SAVED().devices[CAM.id];
  await app.open("fix.html?id=" + CAM.id);
  app.find("#device-name").value = "Door camera";
  await app.click("#fix-form button[type=submit]");
  const after = SAVED().devices[CAM.id];
  expect(after.name).toBe("Door camera");
  expect(after.worked).toBe("yes");
  expect(after.workedAt).toBe(before.workedAt);
  await app.open("fix.html?id=" + CAM.id);
  await app.click("#fix-form button[type=submit]");
  expect(SAVED().devices[CAM.id].worked).toBe(null);
});

test("T-243 Confirm: the end of the home says what was wrong with every device", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "yes");
  expect(app.text("#not-safe")).toBe(APP.notSafe);
  await doSteps(app, TV);
  await answerWorked(app, "yes");
  expect(app.find("#cause").hidden).toBe(false);
  expect(app.text("#cause")).toContain(CAM.name + ": " + CAM.cause);
  expect(app.text("#cause")).toContain(TV.name + ": " + TV.cause);
});

test("T-244 Confirm: only the end of the home says that nobody has to be asked, and when that changes", async (app) => {
  await doSteps(app, CAM);
  await answerWorked(app, "yes");
  expect(app.text("#not-safe").includes(APP.notSafeEnd)).toBe(false);
  await doSteps(app, TV);
  await answerWorked(app, "yes");
  expect(app.text("#not-safe")).toBe(APP.notSafe + " " + APP.notSafeEnd);
});

// --- v3.11: why the first device is first, which step to repeat, and answers that say what happened (T-245 to T-248) ---------
test("T-245 Which: the first device, and only the first, says why it is first", async (app) => {
  const fresh = (says, have) => { localStorage.removeItem("m40707-homelens"); return whichAnswers(app, says, have); };
  await fresh("none", ["router", "tv", "computer"]);
  expect(app.text("#kind-router #which-first")).toBe(WHICH.first.none);
  expect(app.all("#which-list .which-first").length).toBe(1);
  await fresh("smart", ["camera", "tv"]);
  expect(app.text("#kind-camera #which-first")).toBe(WHICH.first.camera);
  await fresh("smart", ["router", "tv"]);
  expect(app.text("#kind-router #which-first")).toBe(WHICH.first.smart);
  await fresh("computer", ["tv", "computer"]);
  expect(app.text("#kind-computer #which-first")).toBe(WHICH.first.computer);
  await fresh("none", ["tv"]);
  expect(app.all("#which-list .which-first").length).toBe(0);       // one device: there is no order to explain
});

test("T-246 Which: after a failed check the step to repeat says so itself, until it is ticked again", async (app) => {
  await whichAnswers(app, "none", ["router"]);
  const k = WHICH.kinds.find((x) => x.id === "router"), redo = () => app.find("#redo-router");
  expect(redo().hidden).toBeTrue("nothing to repeat yet");
  await whichSteps(app, "router", "no");
  expect(redo().hidden).toBe(false);
  expect(redo().closest("label").getAttribute("for")).toBe("step-router-" + (k.covers + 1));
  await pick(app, "#step-router-" + (k.covers + 1));
  expect(redo().hidden).toBeTrue("ticked again");
});

test("T-247 Confirm: no answer to the check is a yes that means bad news or a no that means good news", async () => {
  HOUSEHOLDS.forEach((h) => h.devices.filter((d) => d.worked).forEach((d) => {
    expect(/^(yes|no)\b/i.test(d.worked.yes.label) || /^(yes|no)\b/i.test(d.worked.no.label)).toBe(false);
    expect(/^(does|do|did|can|is|are)\b/i.test(d.worked.question)).toBe(false);
  }));
});

test("T-248 Understand: the camera's page says early that nobody can tell if the video was watched", async (app) => {
  expect(CAM.explanation.what).toContain("nobody can tell from this if the video was watched");
});

// --- v3.12: which step a check covers, a step that cannot be done, and a question before deleting (T-249 to T-252) ---------
test("T-249 Which: the result and the record name the step that was checked, and say that the others were not", async (app) => {
  await whichAnswers(app, "none", ["router", "tv"]);
  for (const id of ["router", "tv"]) {
    const k = WHICH.kinds.find((x) => x.id === id);
    await whichSteps(app, id, "yes");
    expect(app.text("#now-" + id)).toBe("Checked: step " + (k.covers + 1) + " worked");
  }
  expect(app.text("#which-record")).toMatch(/Router: .*: step 2 worked\. The other steps were not checked\./);
  expect(app.text("#which-record")).toMatch(/TV.*: step 3 worked\./);
});

test("T-250 Which: a step that cannot be done gives a message for somebody who can, with only the steps left", async (app) => {
  await whichAnswers(app, "none", ["router"]);
  const k = WHICH.kinds.find((x) => x.id === "router");
  expect(app.find("#help-router").hidden).toBe(true);
  await pick(app, "#step-router-1");
  await app.click("#stuck-router");
  expect(app.find("#help-router").hidden).toBe(false);
  expect(app.find("#stuck-router").getAttribute("aria-expanded")).toBe("true");
  const words = app.find("#help-text-router").textContent;
  expect(words).toContain(k.name);
  expect(words).toContain("2. " + k.steps[1]);
  expect(words.includes(k.steps[0])).toBe(false);
  expect(app.text("#now-router")).toBe("Waiting for help, 1 of 3 steps done");
  expect(app.text("#which-record")).toContain("Waiting for help with steps 2 and 3.");
  expect(app.text("#which-progress")).toBe("0 of 1 checked");
});

test("T-251 Which: waiting for help is still there later, and ends when every step is ticked", async (app) => {
  await whichAnswers(app, "none", ["tv"]);
  await app.click("#stuck-tv");
  await app.open("which.html");
  expect(app.find("#help-tv").hidden).toBe(false);
  await whichSteps(app, "tv");
  expect(app.find("#help-tv").hidden).toBe(true);
  expect(app.find("#stuck-tv").hidden).toBe(true);
  expect(app.text("#now-tv")).toBe(WHICH.status.later);
  await pick(app, "#step-tv-3");                                         // a tick taken back does not bring the message back
  expect(app.find("#help-tv").hidden).toBe(true);
});

test("T-252 Reset: with answers saved one question comes first, and 'keep' deletes nothing", async (app) => {
  await whichAnswers(app, "none", ["camera"]);
  await whichSteps(app, "camera", "yes");
  await app.click("#reset");
  expect(app.page()).toBe("which.html");
  expect(app.text("#reset-ask-text")).toContain(APP.resetAskList);
  await app.click("#reset-no");
  expect(app.all("#reset-ask").length).toBe(0);
  expect(Object.keys(SAVED().which.answers).length).toBe(1);
  await app.click("#reset");
  await app.click("#reset-yes");
  expect(app.page()).toBe("index.html");
  expect(app.all("#carry-on-list").length).toBe(0);
});

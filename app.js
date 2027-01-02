// ==========================================================================
// app.js: all behaviour for HomeLens. Read it top to bottom.
//   1. Pure functions: no page access, unit-tested from tests.html
//   2. Memory: what the user did, saved in this browser only (sample data)
//   3. Helpers: build page content safely (textContent, never innerHTML)
//   4. Shared bits on every page (footer, reset, notices)
//   5. One block per page: entry, network, device, fix, done
// All wording comes from data.js (APP). SAMPLE DATA ONLY.
// ==========================================================================

// --- 1. Pure functions (top-level declarations so tests can call them) ------
// The test runner clears keys that start with "m40707-".
const STORE = "m40707-homelens";
const STATE_VERSION = 2;
const NAME_RULE = /^[\p{L}\p{M}0-9 '\-]{1,30}$/u;    // any alphabet, so "Caméra" works; no < > & or quotes
const REF_RULE = /^HL-\d{5}$/;
const WORKED = ["yes", "no", "later"];                 // "Did it work?": what the person saw

// fill("Tick step {n}", {n: 2}) → "Tick step 2"; unknown keys are left as they are
function fill(tpl, vals) {
  return String(tpl).replace(/\{(\w+)\}/g, (m, k) => (vals && k in vals ? vals[k] : m));
}
function findHousehold(id) { return HOUSEHOLDS.find((h) => h.id === id); }
function findDevice(id) {
  for (const h of HOUSEHOLDS) {
    const d = h.devices.find((x) => x.id === id);
    if (d) return { household: h, device: d };
  }
  return null;
}
// Empty is fine (the name is optional); otherwise allow-list only
// Phone keyboards type curly apostrophes, so they are made straight first
function cleanDeviceName(name) { return String(name == null ? "" : name).replace(/[\u2018\u2019]/g, "'").trim(); }
function isValidDeviceName(name) {
  const n = cleanDeviceName(name);
  return n === "" || NAME_RULE.test(n);
}
const findReason = (value) => APP.blockedReasons.find((r) => r.value === value);
const requiredSteps = (device) => device.steps.filter((s) => s.required);
// Index (among the required steps) of the first one not ticked, or -1
function firstMissingStep(device, tickedIds) {
  const ticked = tickedIds || [];
  return requiredSteps(device).findIndex((s) => !ticked.includes(s.id));
}
const unticked = (device, tickedIds) => requiredSteps(device).filter((s) => !(tickedIds || []).includes(s.id));
const findStep = (device, id) => requiredSteps(device).find((s) => s.id === id);
// "I can't sign in to the router" only makes sense for a step done on the router
function possibleReasons(device, stepId) {
  const step = findStep(device, stepId);
  return APP.blockedReasons.filter((r) => r.value !== "router" || (step && step.router));
}
// The words for one reason; a setting on the router needs a different helper
function reasonFor(device, record) {
  const reason = findReason(record.reason);
  const step = findStep(device, record.blockedStep);
  return reason && step ? Object.assign({}, reason, step.router ? reason.onRouter : step.onDevice ? reason.onDevice : null) : null;
}
// One or many: "1 step is", "2 steps are"
function count(words, n, vals) { return fill(n === 1 ? words.one : words.many, Object.assign({ n }, vals)); }
// One look proves one step: say which, and what rests on the person's word only (v3.5)
function covers(device) {
  const steps = requiredSteps(device), k = steps.length - 1;
  return k < 1 ? "" : " " + count(APP.workedCovers, k, { others: steps.map((s, i) => (s.id === device.worked.no.step ? 0 : i + 1)).filter(Boolean).join(" and "), n: steps.findIndex((s) => s.id === device.worked.no.step) + 1 });
}
// The same limit in the record: the steps that nobody has checked, by number
function wordOnly(device) {
  const left = requiredSteps(device).map((x, i) => [x.id, i + 1]).filter(([id]) => id !== device.worked.no.step).map(([, n]) => n);
  return left.length ? " " + count(APP.recordWordOnly, left.length, { list: left.join(" and ") }) : "";
}
// "Was" only for a finished device with every required step ticked: until then it is still so
function causeText(device, record) {
  const finished = !isOpen(device, record) && firstMissingStep(device, (record || {}).steps) < 0;
  if (finished && record.outcome === "fixed" && record.worked !== "yes") return fill(APP.causeFound, { cause: device.cause });   // nobody has looked yet (v3.3)
  return fill(finished ? APP.causeWas : APP.causeIs, { cause: device.cause });
}
// What a customer can read out to an adviser about one device: which required steps are done and which are not
function recordLine(device, saved) {
  const record = saved || {};
  const names = (done) => device.steps.filter((s) => s.required && (record.steps || []).includes(s.id) === done).map((s) => s.short).join("; ");
  const say = (words, list) => (list ? fill(words, { list }) : "");
  const steps = [say(APP.callDone, names(true)), say(APP.callLeft, names(false))].filter(Boolean).join(" ");
  return fill(APP.recordLine, { device: record.name || device.name, ref: record.ref ? fill(APP.recordRef, { ref: record.ref }) : "", risk: device.risk, cause: causeText(device, record), steps, worked: workedLine(device, record), dates: datesLine(record) });
}
// What the person saw when they checked the fix. Only asked after "I've done the steps"
function workedLine(device, record) {
  if (record.outcome !== "fixed") return "";
  const answer = device.worked[record.worked];
  return " " + (answer ? fill(record.worked === "yes" ? APP.recordWorked : APP.recordFailed, { seen: answer.seen }) + (record.worked === "yes" ? wordOnly(device) : "") : APP.recordUnchecked);
}
// The day of the steps and the day of the check: they can be far apart, and a later message needs both (v3.7)
function datesLine(record) {
  return (record.outcome && record.at ? " " + fill(APP.recordSavedOn, { date: longDate(record.at) }) : "") + (record.workedAt ? " " + fill(APP.recordCheckedOn, { date: longDate(record.workedAt) }) : "");
}
// The record as a whole carries the date of the last thing done in the home
function lastDate(household, devicesState) {
  return household.devices.map((d) => devicesState[d.id] || {}).filter((r) => r.outcome).flatMap((r) => [r.at, r.workedAt]).filter(Boolean).sort().pop() || new Date().toISOString();
}
// The whole home: every flagged device, the open ones first
function homeRecord(household, devicesState) {
  return sortFlagged(household.devices, devicesState).map((d) => ({ device: d, line: recordLine(d, (devicesState || {})[d.id]) }));
}
// Says what is wrong with this name, not only the rule
function nameError(name) {
  const text = cleanDeviceName(name);
  const bad = [...new Set(text.replace(/[\p{L}\p{M}0-9 '\-]/gu, ""))];   // the same characters as NAME_RULE
  if (bad.some((c) => /\p{C}/u.test(c))) return APP.errorNameHidden;   // nothing to see, so naming it would not help
  return bad.length ? fill(APP.errorNameCharacters, { bad: bad.join(" ") }) : fill(APP.errorNameLength, { n: text.length });
}
// "Tick step 2 if…" or "Tick steps 1 and 2 if…"
function stepsMissingText(device, missing) {
  const numbers = missing.map((s) => requiredSteps(device).indexOf(s) + 1);
  const list = numbers.length > 1 ? numbers.slice(0, -1).join(", ") + " and " + numbers[numbers.length - 1] : numbers[0];
  return count(APP.errorStepsMissing, numbers.length, { list });
}
// Validation order: 1 outcome, 2 steps (only for "fixed") or step and reason (only for "blocked"), 3 name (can combine)
function validateFix(device, outcome, tickedIds, name, reason, blockedStep) {
  const errors = [];
  if (!APP.outcomes.some((o) => o.value === outcome)) {
    errors.push({ field: "outcome-group", text: APP.errorChooseOutcome });
  } else if (outcome === "fixed") {
    const missing = unticked(device, tickedIds);
    // Every missing step is named at once. field: where the message goes; focus: the first box, where the summary link moves to
    if (missing.length) errors.push({ field: "steps-group", focus: "step-" + missing[0].id, text: stepsMissingText(device, missing) });
  } else if ((outcome === "blocked" || outcome === "later") && firstMissingStep(device, tickedIds) < 0) {
    errors.push({ field: "outcome-group", text: APP.errorNothingLeft });
  } else if (outcome === "blocked") {
    if (!unticked(device, tickedIds).some((s) => s.id === blockedStep)) errors.push({ field: "blocked-step-group", text: APP.errorChooseStep });
    else if (!possibleReasons(device, blockedStep).some((r) => r.value === reason)) errors.push({ field: "reason-group", text: APP.errorChooseReason });
  }
  if (!isValidDeviceName(name)) errors.push({ field: "device-name", text: nameError(name) });
  return errors;
}
// Status of a device from the sample data plus what the user saved.
// A record with only a teach-back answer (no outcome) still needs attention.
function statusFromRecord(device, record) {
  if (device.state !== "attention") return "ok";
  return record && record.outcome ? record.outcome : "attention";
}
// Open = still on the "Needs attention" list. Knowing why something happened does not
// shut the way in, so above Low risk only the ticked steps take a device off the list.
function isOpen(device, record) {
  const st = statusFromRecord(device, record);
  if (st === "expected") return device.risk !== "Low" && firstMissingStep(device, record.steps) >= 0;
  if (st === "fixed" && record.worked === "no") return true;      // the person saw that it did not work
  return st === "attention" || st === "later" || st === "blocked";
}
function householdSummary(household, devicesState) {
  const saved = devicesState || {};
  const flagged = household.devices.filter((d) => d.state === "attention");
  const open = flagged.filter((d) => isOpen(d, saved[d.id])).length;
  // "Steps done" means every step is ticked, whichever answer was chosen
  const isExpected = (d) => statusFromRecord(d, saved[d.id]) === "expected";
  const allTicked = (d) => firstMissingStep(d, saved[d.id].steps) < 0;
  const isDone = (d) => statusFromRecord(d, saved[d.id]) === "fixed" && saved[d.id].worked !== "no";
  const fixed = flagged.filter((d) => isDone(d) || (isExpected(d) && allTicked(d))).length;
  const unchecked = flagged.filter((d) => isDone(d) && saved[d.id].worked !== "yes").length;
  const expected = flagged.filter((d) => isExpected(d) && !allTicked(d)).length;
  return { total: household.devices.length, flagged: flagged.length, open, fixed, expected, unchecked };
}
// The heading of the result. A finished device does not finish the home, so the heading names what is still open (v1.7).
// "finishedHome" is the household, given only when every flagged device has all its required steps ticked (v1.9)
function resultTitle(device, record, name, openNames, finishedHome, flagged) {
  const titles = APP.doneTitles;
  if (record.outcome === "fixed" && record.worked !== "yes") return fill({ no: titles.failed, later: titles.unchecked }[record.worked] || titles.ask, { name });
  if (record.outcome === "fixed" && openNames.length === 1) return fill(titles.fixedOneOpen, { name, open: openNames[0] });
  if (record.outcome === "fixed" && openNames.length > 1) return fill(titles.fixedManyOpen, { name, n: openNames.length });
  if (record.outcome === "fixed" && finishedHome) return flagged === 1 ? fill(titles.fixed, { name }) : fill(flagged === 2 ? titles.fixedPair : titles.fixedAll, { n: flagged, household: finishedHome });
  return fill((record.outcome === "blocked" && reasonFor(device, record).title) || titles[record.outcome], { name });
}
// The risk rule stated in the portfolio, so levels are not arbitrary
function riskFromAnomalies(types) {
  const t = types || [];
  if (t.includes("open-port") && t.includes("login-attempts")) return "High";
  if (t.includes("default-password") && t.includes("unusual-upload")) return "High";      // a stranger may already be using it (v3.0)
  if (t.includes("default-password") || t.includes("unusual-upload")) return "Medium";
  return "Low";
}
// Flagged devices in the order people should deal with them: open ones first, then by risk
const RISK_ORDER = { High: 0, Medium: 1, Low: 2 };
function sortFlagged(devices, devicesState) {
  const saved = devicesState || {};
  const open = (d) => (isOpen(d, saved[d.id]) ? 0 : 1);
  return devices.filter((d) => d.state === "attention")
    .sort((a, b) => open(a) - open(b) || RISK_ORDER[a.risk] - RISK_ORDER[b.risk]);
}
function checkTeachBack(device, answer) {
  if (!answer) return "missing";
  return answer === device.teachBack.answer ? "right" : "wrong";
}
function makeReference(rand) {
  const r = typeof rand === "function" ? rand : Math.random;
  return APP.refPrefix + "-" + Math.min(99999, Math.floor(10000 + r() * 90000));
}
function isValidReference(ref) { return REF_RULE.test(String(ref)); }
// Words the user can pass on: the step they cannot do, and any other that the same person holds
function helpMessage(device, record) {
  const reason = reasonFor(device, record);
  if (!reason) return "";
  const own = record.name ? "\u201c" + record.name + "\u201d" : null;
  const plain = device.name.charAt(0).toLowerCase() + device.name.slice(1);
  const asked = [findStep(device, record.blockedStep)].concat(sameHelpSteps(device, record));
  const words = device.steps.filter((s) => asked.includes(s)).map((s) => s.ask || s.short);   // in the order of the fix page
  // Several things to do are easier to follow, and to tick off, as a numbered list
  const list = words.map((w, i) => i + 1 + ". " + w.charAt(0).toUpperCase() + w.slice(1)).join("\n");
  return fill(APP.askTo, { to: reason.to }) + "\n" + fill(words.length > 1 ? reason.askMany : reason.ask, { our: own || "our " + plain, my: own || "my " + plain, step: words[0], list, check: record.reason === "person" && !asked[0].router ? fill(APP.askCheck, { helper: device.worked.helper }) : "", saw: record.reason === "person" && !asked[0].router ? APP.askSaw : "", tech: device.techName, ref: record.ref });
}
// The other steps left that need the same person: whoever has the app has it for all of the app's steps (I-48).
// "I can't sign in" and "I can't find the setting" are about one step only.
function sameHelpSteps(device, record) {
  const blocked = findStep(device, record.blockedStep);
  if (!blocked || record.reason !== "person") return [];
  return unticked(device, record.steps).filter((s) => s !== blocked && !!s.router === !!blocked.router);
}
// Steps that the first message does not cover: the user either does them alone or says that they cannot
function uncoveredSteps(device, record) {
  const blocked = findStep(device, record.blockedStep);
  const same = sameHelpSteps(device, record);
  return blocked ? unticked(device, record.steps).filter((s) => s !== blocked && !same.includes(s)) : [];
}
// One more message for each other helper: one for the steps in the app, one for the steps on the router
function alsoMessages(device, record) {
  const also = uncoveredSteps(device, record).filter((s) => (record.alsoBlocked || []).includes(s.id));
  return ["app", "router"].map((place) => {
    const steps = also.filter((s) => !!s.router === (place === "router"));
    const done = requiredSteps(device).filter((s) => !steps.includes(s)).map((s) => s.id);
    return steps.length ? { place, steps, text: helpMessage(device, Object.assign({}, record, { reason: "person", blockedStep: steps[0].id, steps: done })) } : null;
  }).filter(Boolean);
}
// Used only when storage is unavailable: done.html?id=…#outcome=…&ref=…&reason=…&step=…&also=…
// The answer stands after the #, because a browser never sends that part to the server
function parseFallbackResult(id, hash) {
  const text = String(hash || "");
  const p = new URLSearchParams(text.startsWith("#") ? text.slice(1) : "");
  const outcome = p.get("outcome");
  const ref = p.get("ref");
  if (!APP.outcomes.some((o) => o.value === outcome) || !isValidReference(ref)) return null;
  const found = findDevice(id);
  if (!found) return null;
  // Ticked steps travel too, so the page never says that a finished step is missing
  const steps = requiredSteps(found.device).map((s) => s.id).filter((id) => (p.get("done") || "").split(",").includes(id));
  const worked = WORKED.includes(p.get("worked")) ? p.get("worked") : null;
  if (outcome === "fixed" && firstMissingStep(found.device, steps) >= 0 && worked !== "no") return null;
  if (outcome !== "blocked") return { outcome, ref, steps, worked };
  const reason = p.get("reason"), blockedStep = p.get("step");
  return findStep(found.device, blockedStep) && possibleReasons(found.device, blockedStep).some((r) => r.value === reason) ? { outcome, ref, reason, blockedStep, steps, alsoBlocked: (p.get("also") || "").split(",").filter((s) => findStep(found.device, s)) } : null;
}
function wantsSimulatedError(searchString) {
  return new URLSearchParams(searchString || "").get("simulate") === "error";
}
// Saved data can be damaged or edited by hand, so keep only what the pages can use
function plainObject(x) { return x && typeof x === "object" && !Array.isArray(x) ? x : {}; }
function cleanRecord(record) {
  const r = Object.assign({}, plainObject(record));
  if (typeof r.ref !== "string" || !isValidReference(r.ref)) delete r.ref;
  if (!r.ref || !APP.outcomes.some((o) => o.value === r.outcome)) delete r.outcome;   // the reference can outlive the answer
  // Versions up to 1.3 did not save which step was blocked: ask again
  if (!findReason(r.reason) || typeof r.blockedStep !== "string") {
    delete r.reason; delete r.blockedStep;
    if (r.outcome === "blocked") delete r.outcome;
  }
  if (!WORKED.includes(r.worked) || r.outcome !== "fixed") delete r.worked;
  if (isNaN(Date.parse(r.at))) delete r.at;
  if (!["yes", "no"].includes(r.worked) || isNaN(Date.parse(r.workedAt))) delete r.workedAt;
  if (typeof r.name !== "string" || !isValidDeviceName(r.name)) r.name = null;
  const ids = (x) => (Array.isArray(x) ? x.filter((id) => typeof id === "string") : []);
  r.steps = ids(r.steps);
  r.alsoBlocked = ids(r.alsoBlocked);
  const draft = plainObject(r.draft);                // an answer chosen on the fix page but not saved yet
  if (APP.outcomes.some((o) => o.value === draft.outcome)) r.draft = { outcome: draft.outcome, blockedStep: draft.blockedStep, reason: findReason(draft.reason) ? draft.reason : null, alsoBlocked: ids(draft.alsoBlocked) };
  else delete r.draft;
  const tb = plainObject(r.teachBack);
  if (Number.isInteger(tb.attempts) && tb.attempts > 0) r.teachBack = { attempts: tb.attempts, correct: tb.correct === true, firstTry: tb.firstTry === true };
  else delete r.teachBack;
  return r;
}
// Answers of which.html: keep only the kinds and answers that exist
function cleanWhich(saved) {
  const w = plainObject(saved);
  const answers = {};
  const isDate = (x) => typeof x === "string" && !isNaN(Date.parse(x));
  Object.entries(plainObject(w.answers)).forEach(([id, a]) => {
    const kind = WHICH.kinds.find((k) => k.id === id);
    const x = plainObject(a);
    if (!kind || !Array.isArray(x.steps) || !isDate(x.at)) return;            // v3.7 kept no steps, so its answers start again
    const clean = { steps: kind.steps.map((_, i) => i).filter((i) => x.steps.includes(i)), at: x.at };
    if (isDate(x.stepsAt)) clean.stepsAt = x.stepsAt;
    const all = clean.steps.length === kind.steps.length;
    if ((x.worked === "yes" && all) || (x.worked === "no" && !clean.steps.includes(kind.covers))) clean.worked = x.worked;
    if (x.stuck === true && !all) clean.stuck = true;                        // a step that the person cannot do (v3.12)
    if (clean.steps.length || clean.worked || clean.stuck) answers[id] = clean;
  });
  return { says: WHICH.says.some((o) => o.value === w.says) ? w.says : null, have: Array.isArray(w.have) ? WHICH.kinds.map((k) => k.id).filter((id) => w.have.includes(id)) : [], answers };
}
// How far one device of the list is. "It worked" needs every step ticked first; "it did not work" stays until the step is ticked again (v3.8)
function whichStatus(kind, answer) {
  const a = answer || { steps: [] };
  if (a.worked === "no") return "no";
  if (a.steps.length < kind.steps.length) return a.stuck ? "stuck" : a.steps.length ? "some" : "todo";
  return a.worked === "yes" ? "yes" : "later";
}
// The list to work through, likeliest first. Mirai does not live on computers or phones, so that message leaves them out
function whichList(says, have) {
  const mine = WHICH.kinds.filter((k) => have.includes(k.id));
  const smart = mine.filter((k) => k.smart), rest = mine.filter((k) => !k.smart);
  return { list: says === "computer" ? rest.concat(smart) : says === "smart" ? smart : smart.concat(rest), left: says === "smart" ? rest : [] };
}
function longDate(iso) { return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
function storageAvailable(storage) {
  try {
    const k = "m40707-storage-test";
    storage.setItem(k, "1");
    storage.removeItem(k);
    return true;
  } catch (e) { return false; }
}
// Test runner or ?fast=1 makes the simulated waits instant
function testSettings() {
  try { return (window.parent !== window && window.parent.HL_TEST) || null; } catch (e) { return null; }
}
function scanDelay() {
  if (new URLSearchParams(location.search).get("fast") === "1") return 0;
  const t = testSettings();
  if (t && t.fastScan) return 0;
  if (t && typeof t.scanStepMs === "number") return t.scanStepMs;
  return APP.scanStepMs;
}
function recheckDelay() {
  if (new URLSearchParams(location.search).get("fast") === "1") return 0;
  const t = testSettings();
  return t && t.fastScan ? 0 : APP.recheckMs;
}

// --- 2. Memory --------------------------------------------------------------
let STORAGE_OK = false;
try { STORAGE_OK = storageAvailable(window.localStorage); } catch (e) { STORAGE_OK = false; }

// Accepts v0.1 records ({devices}) without crashing
function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STORE)); } catch (e) { s = null; }   // private windows can block storage
  s = plainObject(s);
  const devices = {};
  Object.entries(plainObject(s.devices)).forEach(([id, r]) => { devices[id] = cleanRecord(r); });
  return { version: STATE_VERSION, scans: plainObject(s.scans), devices, which: cleanWhich(s.which) };
}
function saveState(s) {
  try { localStorage.setItem(STORE, JSON.stringify(s)); return true; }
  catch (e) { return false; }
}
function updateDevice(id, changes) {
  const s = loadState();
  s.devices[id] = Object.assign({}, s.devices[id], changes);
  return saveState(s);
}

// --- 3. Helpers ---------------------------------------------------------------
const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(location.search);

// el("p", {class: "hint"}, "text", childNode...) builds elements safely
function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v === false || v == null) return;
    if (k === "class") node.className = v;
    else node.setAttribute(k, v === true ? "" : v);
  });
  children.flat(Infinity).forEach((c) => {
    if (c == null || c === false) return;
    node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  });
  return node;
}

// Inline SVG icons (design spec 4.5), built with createElementNS, never innerHTML.
// A string is path data; an array is [tag, attributes].
const ICONS = {
  camera: ["M3 7h3l2-2h8l2 2h3v12H3z", ["circle", { cx: 12, cy: 13, r: 4 }]],
  tv: [["rect", { x: 3, y: 5, width: 18, height: 12, rx: 2 }], "M8 21h8M12 17v4"],
  speaker: [["rect", { x: 6, y: 2, width: 12, height: 20, rx: 3 }], ["circle", { cx: 12, cy: 14, r: 3 }], ["circle", { cx: 12, cy: 6.5, r: 1 }]],
  plug: ["M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"],
  phone: [["rect", { x: 7, y: 2, width: 10, height: 20, rx: 2 }], "M11 18h2"],
  laptop: ["M4 5h16v10H4zM2 19h20"],
  tablet: [["rect", { x: 4, y: 2, width: 16, height: 20, rx: 2 }], "M11 18h2"],
  console: ["M6 9h12a4 4 0 0 1 0 8l-2-2H8l-2 2a4 4 0 0 1 0-8zM8 11v3M6.5 12.5h3M15 12h.01M17 14h.01"],
  printer: ["M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z"],
  router: [["rect", { x: 3, y: 13, width: 18, height: 7, rx: 2 }], "M7 16.5h.01M11 16.5h.01M17 13V5M7 13V8"],
  storage: [["rect", { x: 4, y: 3, width: 16, height: 18, rx: 2 }], "M4 12h16M8 7.5h.01M8 16.5h.01"],
  device: [["circle", { cx: 12, cy: 12, r: 9 }], "M12 7v5l3 3"],
  check: ["M5 12l5 5L20 7"],
  "check-circle": [["circle", { cx: 12, cy: 12, r: 9 }], "M8 12l3 3 5-6"],
  "triangle-alert": ["M12 3l10 18H2zM12 10v4M12 17h.01"],
  triangle: ["M12 3l10 18H2z"],
  info: [["circle", { cx: 12, cy: 12, r: 9 }], "M12 11v5M12 8h.01"],
  help: [["circle", { cx: 12, cy: 12, r: 9 }], "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"],
  clock: [["circle", { cx: 12, cy: 12, r: 9 }], "M12 7v5l3 2"],
  note: ["M4 20h4L19 9l-4-4L4 16z", "M13.5 6.5l4 4"],
  shield: ["M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z", ["circle", { cx: 12, cy: 11, r: 3 }]],
  "arrow-right": ["M5 12h14M13 6l6 6-6 6"],
  "arrow-left": ["M19 12H5M11 6l-6 6 6 6"]
};
const TYPE_ICONS = { "Camera": "camera", "Smart TV": "tv", "Speaker": "speaker", "Smart plug": "plug", "Phone": "phone",
  "Laptop": "laptop", "Tablet": "tablet", "Console": "console", "Printer": "printer" };
const SVG_NS = "http://www.w3.org/2000/svg";
function icon(name, extraClass) {
  const svg = document.createElementNS(SVG_NS, "svg");
  const attrs = { class: "icon" + (extraClass ? " " + extraClass : ""), viewBox: "0 0 24 24", width: 24, height: 24, fill: "none",
    stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
    "aria-hidden": "true", focusable: "false" };
  Object.entries(attrs).forEach(([k, v]) => svg.setAttribute(k, v));
  (ICONS[name] || ICONS.device).forEach((part) => {
    const [tag, a] = typeof part === "string" ? ["path", { d: part }] : part;
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(a).forEach(([k, v]) => n.setAttribute(k, v));
    svg.appendChild(n);
  });
  return svg;
}
const deviceIcon = (d) => icon(TYPE_ICONS[d.type] || "device");

function statusOf(device) { return statusFromRecord(device, loadState().devices[device.id]); }
function displayName(device) {
  const r = loadState().devices[device.id];
  return (r && r.name) || device.name;
}

// Every panel is white: ticks do not prove that a device is safe (I-78). The class only sets the icon colour and the border
const PANELS = { fixed: "panel-done", expected: "panel-noted", later: "panel-neutral", blocked: "panel-neutral" };
const TAG_ICONS = { attention: "triangle-alert", later: "clock", blocked: "help", fixed: "check-circle", expected: "note", ok: "check" };
function tag(status, text) {
  return el("span", { class: "tag tag-" + status }, icon(TAG_ICONS[status] || "info"), text || APP.status[status]);
}
// "Expected" alone would look finished on a device that still needs attention
function deviceTag(device, record) {
  const st = statusFromRecord(device, record);
  if (st === "fixed" && record.worked === "no") return tag("attention", APP.status.fixedFailed);
  if (st === "fixed" && record.worked === "yes") return tag(st, APP.status.fixedChecked);
  if (st === "fixed") return tag("later", APP.status.fixedUnchecked);          // "Steps done" alone does not say that nobody has looked (v3.1)
  if (st !== "expected") return tag(st);
  return tag(st, isOpen(device, record) ? APP.status.expectedOpen : firstMissingStep(device, record.steps) < 0 ? APP.status.expectedDone : null);
}
const RISK_ICONS = { high: "triangle-alert", medium: "triangle", low: "info" };
function riskTag(risk, text) {
  const k = String(risk).toLowerCase();
  return el("span", { class: "tag tag-risk-" + k }, icon(RISK_ICONS[k] || "info"), text || fill(APP.riskTag, { risk }));
}
function riskMeter(risk) {
  return el("span", { class: "meter meter-" + String(risk).toLowerCase(), "aria-hidden": "true" }, el("i"), el("i"), el("i"));
}
function setTextSafe(sel, text) { const n = $(sel); if (n) n.textContent = text; }
// A phone is a screen with one column. There, sections that nobody needs for the next step share one closed fold (v2.0)
const PHONE = !window.matchMedia("(min-width: 48rem)").matches;
function foldTogether(id, title, nodes) {
  const fold = el("details", { class: "details-plain group-fold", id }, el("summary", {}, title));
  fold.append(...nodes);
  return fold;
}
function openFolds(node) {
  for (let fold = node.closest("details"); fold; fold = fold.parentElement.closest("details")) fold.open = true;
}
function setTitle(text) { document.title = text + " · " + APP.serviceName; }
function doneBusy(node) { if (node) node.removeAttribute("aria-busy"); }

// Copy, or select the words when the browser does not allow copying
function copyOnClick(button, said, node, words, done = APP.copyDone, failed = APP.copyFailed) {
  $(button).addEventListener("click", async () => {
    let copied = false;
    try { await navigator.clipboard.writeText(words()); copied = true; } catch (e) { getSelection().selectAllChildren(node); }
    setTextSafe(said, copied ? done : failed);
  });
}

function backLink(href, text, id) {
  return el("a", { class: "back", href, id }, icon("arrow-left"), text);
}

function notFound(main, what) {
  const h1 = el("h1", { tabindex: "-1", id: "page-title" }, fill(APP.notFoundTitle, { what }));
  main.replaceChildren(
    ...main.querySelectorAll("noscript"),
    h1,
    el("p", {}, APP.notFoundText),
    el("div", { class: "actions" }, el("a", { class: "button button-primary", href: "index.html" }, APP.startNewCheck)));
  setTitle("Not found");
  h1.focus();
}
// A device that exists but has nothing unusual (F-17 AC3/AC4)
function looksNormal(main, household, device) {
  const h1 = el("h1", { tabindex: "-1", id: "page-title" }, fill(APP.looksNormalTitle, { name: device.name }));
  main.replaceChildren(
    ...main.querySelectorAll("noscript"),
    backLink("network.html?h=" + household.id, fill(APP.looksNormalBack, { household: household.name })),
    h1,
    el("p", { class: "hint" }, tag("ok"), " ", device.type + " · " + device.room),
    el("div", { class: "panel-success" }, el("p", {}, APP.looksNormalText)),
    el("div", { class: "actions" }, el("a", { class: "button button-primary", href: "network.html?h=" + household.id }, fill(APP.looksNormalBack, { household: household.name }))));
  setTitle(fill(APP.looksNormalTitle, { name: device.name }));
}

// Error summary at the top of a form (GOV.UK pattern) + inline messages
function clearError(form, field) {
  const link = [...document.querySelectorAll("#error-summary a")].find((a) => a.dataset.field === field);
  if (!link || document.querySelectorAll("#error-summary li").length === 1) { showErrors(form, []); return; }
  link.closest("li").remove();
  const msg = document.getElementById(field + "-error");
  const node = document.getElementById(field);
  (node.closest(".field") || node).classList.remove("field-error");
  node.removeAttribute("aria-invalid");
  const ids = (node.getAttribute("aria-describedby") || "").split(" ").filter((x) => x && x !== msg.id);
  if (ids.length) node.setAttribute("aria-describedby", ids.join(" ")); else node.removeAttribute("aria-describedby");
  node.removeAttribute("data-error-for");
  msg.remove();
}
// "Done" and "Not done" on their own lines; the text itself does not change, so copying it gives the same words
function linesOf(line) {
  return el("span", {}, line.split(/(?=\b(?:Done|Not done|What was wrong|What is wrong|What Brightline found|Checked by you|Not checked yet|Saved on)\b)/).map((part) => el("span", { class: "block" }, part)));
}

function showErrors(form, errors) {
  form.querySelectorAll(".error-message").forEach((n) => n.remove());
  form.querySelectorAll("[aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid"));
  form.querySelectorAll("[data-error-for]").forEach((n) => {
    const ids = (n.getAttribute("aria-describedby") || "").split(" ").filter((x) => x && x !== n.dataset.errorFor);
    if (ids.length) n.setAttribute("aria-describedby", ids.join(" ")); else n.removeAttribute("aria-describedby");
    n.removeAttribute("data-error-for");
  });
  form.querySelectorAll(".field-error").forEach((n) => n.classList.remove("field-error"));
  const old = $("#error-summary");
  if (old) old.remove();
  if (!errors.length) { document.title = document.title.replace(/^Error: /, ""); return; }

  const list = el("ul", {});
  errors.forEach((e) => {
    list.appendChild(el("li", {}, el("a", { href: "#" + (e.focus || e.field), "data-field": e.field }, e.text)));
    const field = document.getElementById(e.field);
    openFolds(field);                                // a message must not stay inside a closed fold
    const group = field.closest(".field") || field;
    group.classList.add("field-error");
    const msgId = e.field + "-error";
    const msg = el("p", { class: "error-message", id: msgId }, icon("triangle-alert"), el("span", { class: "visually-hidden" }, "Error: "), e.text);
    const anchor = group.querySelector("legend, label") || group.firstChild;
    anchor.after(msg);
    if (field.matches("input")) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", [field.getAttribute("aria-describedby"), msgId].filter(Boolean).join(" "));
      field.dataset.errorFor = msgId;
    } else {                                         // a question: link the message to its fieldset
      field.setAttribute("aria-describedby", [field.getAttribute("aria-describedby"), msgId].filter(Boolean).join(" "));
      field.dataset.errorFor = msgId;
    }
  });
  const summary = el("div", { class: "error-summary", id: "error-summary", tabindex: "-1", role: "alert" },
    el("h2", {}, APP.errorSummaryTitle), list);
  form.before(summary);
  // links in the summary move focus to the field
  summary.querySelectorAll("a").forEach((a) => a.addEventListener("click", (ev) => {
    ev.preventDefault();
    const target = document.getElementById(a.getAttribute("href").slice(1));
    const focusable = target.matches("input") ? target : target.querySelector("input:not([disabled])");
    if (focusable) focusable.focus();
  }));
  // A message goes away when its own question gets a new answer. A typed name is checked again on
  // the next save: removing its message as the finger leaves the box moved the Save button away (I-35).
  errors.forEach((e) => {
    const field = document.getElementById(e.field);
    if (field.matches("input[type=text]")) return;
    field.addEventListener("change", () => { if (document.getElementById(e.field + "-error")) clearError(form, e.field); }, { once: true });
  });
  summary.focus();
  document.title = "Error: " + document.title.replace(/^Error: /, "");
}

// A radio or checkbox row as a bordered tile (design spec 4.8)
// The hint is part of the label, so a screen reader says it once
function choice(type, name, id, value, labelChildren) {
  return el("div", { class: (type === "radio" ? "radio" : "checkbox") + " choice" },
    el("input", { type, name, id, value }),
    el("label", { for: id }, labelChildren));
}
// .is-checked fallback for browsers without :has()
function trackChecked(container) {
  const sync = () => container.querySelectorAll(".choice").forEach((c) => {
    const input = c.querySelector("input");
    c.classList.toggle("is-checked", !!(input && input.checked));
  });
  container.addEventListener("change", sync);
  sync();
  return sync;
}

// --- 4. Shared bits on every page ------------------------------------------------
document.querySelectorAll("[data-service]").forEach((n) => (n.textContent = APP.serviceName));
document.querySelectorAll("[data-text]").forEach((n) => { const v = APP[n.dataset.text]; if (typeof v === "string") n.textContent = v; });
document.querySelectorAll("[data-version]").forEach((n) => (n.textContent = "v" + APP.version));
document.querySelectorAll("#reset, [data-reset]").forEach((b) => b.addEventListener("click", (e) => {
  e.preventDefault();
  const erase = () => {
    try { localStorage.removeItem(STORE); } catch (x) { /* nothing saved anyway */ }
    location.href = "index.html?reset=1";
  };
  const s = loadState(), ownList = Boolean(s.which.says);
  if (!ownList && !Object.keys(s.devices).length) { erase(); return; }
  // Deleting cannot be undone, so one question comes first. "Keep" has the focus (v3.12)
  if ($("#reset-ask")) $("#reset-ask").remove();
  const keep = el("button", { class: "button button-primary", type: "button", id: "reset-no" }, APP.resetNo);
  const yes = el("button", { class: "button button-secondary", type: "button", id: "reset-yes" }, APP.resetYes);
  const ask = el("div", { class: "card reset-ask", id: "reset-ask", role: "group", "aria-labelledby": "reset-ask-text" },
    el("p", { id: "reset-ask-text" }, el("strong", {}, APP.resetAsk), ownList ? " " + APP.resetAskList : ""), el("div", { class: "actions" }, keep, yes));
  yes.addEventListener("click", erase);
  keep.addEventListener("click", () => { ask.remove(); b.focus(); });
  (b.closest("p, .actions") || b).after(ask);
  keep.focus();
}));

const page = document.body.dataset.page;
const main = $("#content");

// Words we use (device and fix pages)
const glossary = $("#glossary");
if (glossary) {
  const dl = el("dl", { class: "glossary" });
  APP.glossary.forEach((g) => dl.append(el("dt", {}, g.term), el("dd", {}, g.def)));
  glossary.replaceChildren(el("details", { class: "details-plain" }, el("summary", {}, el("h2", {}, APP.glossaryTitle)), dl));
}
// On a phone, help and the words share one closed fold. The Help link opens it
const help = $("#help");
if (help && PHONE) {
  const title = $("#help-title");
  const rest = [...help.children].filter((n) => n !== title);
  if (glossary) {
    title.querySelector("[data-text]").textContent = APP.helpFold;
    rest.push(el("h3", {}, APP.glossaryTitle), glossary.querySelector("dl"));
    glossary.remove();
  }
  help.replaceChildren(foldTogether("help-fold", title, rest));
  const openHelp = () => { help.querySelector("details").open = true; };
  document.querySelectorAll('a[href="#help"]').forEach((a) => a.addEventListener("click", openHelp));
  if (location.hash === "#help") { openHelp(); help.scrollIntoView(); }
}

// The progress line shows where the user is; Act is ticked only when every step is
function markDone(li) {
  li.className = "is-done";
  li.removeAttribute("aria-current");
  li.querySelector(".progress-num").replaceChildren(icon("check"));
  li.querySelector(".progress-num").setAttribute("aria-hidden", "true");
  li.querySelector(".progress-label").insertBefore(el("span", { class: "visually-hidden" }, " (done)"), li.querySelector(".progress-desc"));
}
function untick(n, why) {
  const li = document.querySelector(".progress li:nth-child(" + n + ")");
  if (!li || !li.classList.contains("is-done")) return;
  li.classList.remove("is-done");
  li.classList.add("is-skipped");
  li.querySelector(".progress-num").setAttribute("aria-hidden", "true");
  li.querySelector(".progress-num").textContent = "\u2013";   // a dash: optional, not an unfinished step
  li.querySelector(".visually-hidden").textContent = " (" + why + ")";
}
// One rule for every page (I-41): Act needs every step. Check is done once the device page was read: its question is optional, so skipping it or getting it wrong leaves nothing open
function showStages(devices, states) {
  if (devices.some((d) => (states[d.id] || {}).outcome === "expected" && firstMissingStep(d, states[d.id].steps) >= 0)) untick(4, "not checked");
  if (devices.some((d) => firstMissingStep(d, (states[d.id] || {}).steps) >= 0)) untick(3, "not finished");
}
if (page === "fix" || page === "done") {
  const found = findDevice(params.get("id"));
  const r = loadState().devices[params.get("id")];
  if (found && found.device.steps && page === "fix") showStages([found.device], { [found.device.id]: r });
}

// --- 5a. Entry: choose a household and run the simulated check --------------------
if (page === "start") {
  setTitle(APP.startTitle);
  const startTitle = document.title;
  const box = $("#households");
  doneBusy(box);
  box.replaceChildren();
  HOUSEHOLDS.forEach((h) => box.appendChild(
    choice("radio", "household", "household-" + h.id, h.id,
      [el("span", { class: "choice-title" }, h.name), " ", el("span", { class: "hint block" }, h.summary)])));
  if (!HOUSEHOLDS.length) box.appendChild(el("p", { class: "empty" }, APP.noHouseholds));
  // The message is for one home, so that home is ready to check. The others are for the demo (v3.0)
  const sampleHome = $("#sample-home");
  const showHome = () => {
    const h = findHousehold(new FormData($("#start-form")).get("household"));
    sampleHome.textContent = h ? fill(APP.sampleHome, { household: h.name, summary: h.summary.replace(/\. .*$/, "") }) : "";
    const alert = h && h.alert;                      // the message is about this home, or there is none (v3.5)
    setTextSafe("#alert strong", alert ? APP.alertFrom : APP.noAlertFrom);
    setTextSafe("#alert blockquote", alert || APP.noAlertText);
    $("#real-message").hidden = !alert;
  };
  if (HOUSEHOLDS.length) box.querySelector("input").checked = true;
  trackChecked(box);
  box.addEventListener("change", showHome);
  showHome();

  // Someone who left halfway goes straight back to their list (I-61)
  const saved = loadState().devices;
  const begun = HOUSEHOLDS.filter((h) => h.devices.some((d) => saved[d.id]) && (householdSummary(h, saved).open || householdSummary(h, saved).unchecked));   // not checked is not finished (v3.3)
  if (begun.length) {
    $("#carry-on").replaceChildren(...begun.map((h) => {
      const s = householdSummary(h, saved);
      const words = s.open && s.unchecked ? fill(APP.carryOnBoth, { household: h.name, left: count(APP.devicesLeft, s.open), check: count(APP.stillToCheckShort, s.unchecked) })
        : count(s.open ? APP.carryOn : APP.carryOnCheck, s.open || s.unchecked, { household: h.name });
      return el("a", { class: "block", href: "network.html?h=" + h.id }, words);
    }));
    $("#carry-on").hidden = false;
  }

  // Someone who comes back after finishing sees that, not only the old message (v3.5)
  const finished = HOUSEHOLDS.filter((h) => { const s = householdSummary(h, saved); return s.flagged && s.fixed === s.flagged && !s.unchecked; });
  if (finished.length) {
    $("#carry-on").append(...finished.map((h) => el("a", { class: "block", href: "network.html?h=" + h.id }, fill(APP.homeFinished, { household: h.name }))));
    $("#carry-on").hidden = false;
  }

  // The same for the person's own list, for a message that names no device (v3.8)
  const own = loadState().which;
  const mine = own.says ? whichList(own.says, own.have).list : [];
  if (mine.length) {
    const left = mine.filter((k) => whichStatus(k, own.answers[k.id]) !== "yes").length;
    $("#carry-on").append(el("a", { class: "block", id: "carry-on-list", href: "which.html" }, left ? count(WHICH.carryOn, left, {}) : WHICH.carryOnDone));
    $("#carry-on").hidden = false;
  }

  // Reset notice (F-15): only when the results really are gone, and only once
  let nothingSaved = true;
  try { nothingSaved = !localStorage.getItem(STORE); } catch (e) { /* storage blocked: nothing is saved */ }
  if (params.get("reset") === "1" && nothingSaved) {
    history.replaceState(null, "", "index.html");
    const notice = el("div", { class: "notice notice-success", id: "reset-notice", role: "status" },
      icon("check-circle"), el("p", {}, APP.resetNotice),
      el("button", { type: "button", class: "link-button", id: "reset-dismiss" }, APP.dismiss));
    main.prepend(notice);
    const words = notice.querySelector("p");
    words.textContent = "";                          // a live region speaks only when its text changes after loading
    setTimeout(() => { words.textContent = APP.resetNotice; }, 150);
    notice.querySelector("button").addEventListener("click", () => { notice.remove(); $("#page-title").focus(); });
  }

  // About this demo (F-20)
  const about = $("#about-demo");
  if (about) {
    const cols = el("div", { class: "scope-grid" });
    ["simulated", "operational", "outOfScope"].forEach((k) => cols.appendChild(el("div", { class: "scope-col scope-" + k },
      el("h2", { class: "h3" }, APP.scopeTitles[k]), el("ul", {}, APP.scope[k].map((t) => el("li", {}, t))))));
    about.replaceChildren(
      el("summary", {}, APP.aboutDemoTitle),
      el("div", { class: "details-body" }, cols, el("p", {}, el("a", { href: "privacy.html" }, "Privacy: how HomeLens uses data"))));
  }
  const how = $("#how-it-works");
  if (how) {
    // Folded on a phone, where it stood below everything the user has to do
    how.replaceChildren(el("details", { class: "details-plain", open: !PHONE }, el("summary", {}, el("h2", {}, APP.howItWorksTitle)),
      el("ol", { class: "how" }, APP.howItWorks.map((s, i) => el("li", {},
        el("span", { class: "how-num", "aria-hidden": "true" }, String(i + 1)),
        el("span", {}, el("strong", {}, s.label), el("span", { class: "hint block" }, s.text)))))));
  }

  // Last on the page: the check and its error take the place of the form, above this fold
  if (PHONE) $("#scan-error").after(foldTogether("demo-fold", APP.demoFold, [about, how]));
  if (location.hash === "#about-demo") { about.open = true; openFolds(about); about.scrollIntoView(); }

  // Demo controls: make the next check fail (F-03)
  const toggle = $("#simulate-error");
  const toggleHint = $("#simulate-error-hint");
  if (wantsSimulatedError(location.search)) {
    toggle.checked = true;
    openFolds(toggle);
  }

  const form = $("#start-form");
  const scan = $("#scan");
  const scanError = $("#scan-error");
  const progress = $("#scan-progress");
  const status = $("#scan-status");
  const submit = form.querySelector("button[type=submit]");
  let timer = null;
  let current = null;
  let auto = false;                                 // true when "Check again" started the check
  toggle.addEventListener("change", () => { toggleHint.textContent = APP.simulateErrorHint; });

  function showForm(focusEl) {
    clearTimeout(timer);
    scan.hidden = true;
    scanError.hidden = true;
    form.hidden = false;
    document.title = startTitle;
    if (focusEl) focusEl.focus();
  }
  function startScan(h) {
    current = h;
    const fail = toggle.checked;
    const stages = APP.scanStages;
    const delay = scanDelay();
    showErrors(form, []);
    form.hidden = true;
    scanError.hidden = true;
    scan.hidden = false;
    setTextSafe("#scan-title", fill(APP.scanTitle, { household: h.name }));
    progress.max = stages.length;
    document.title = fill(APP.scanTitle, { household: h.name }) + " · " + APP.serviceName;
    $("#scan-title").focus();
    const step = (i, prefix) => {
      progress.value = i + 1;
      status.textContent = (prefix ? prefix + " " : "") + fill(APP.scanStepText, { n: i + 1, total: stages.length, text: stages[i] });
      timer = setTimeout(() => {
        if (fail && i === 2) return scanFailed();
        if (i + 1 < stages.length) return step(i + 1, i === 0 ? fill(APP.scanFound, { n: h.devices.length }) : "");
        const s = loadState();
        s.scans[h.id] = new Date().toISOString();
        saveState(s);
        const next = "network.html?h=" + encodeURIComponent(h.id);
        // "Check again" replaces its page, so the Back button does not run the check again
        if (auto) location.replace(next); else location.href = next;
      }, delay);
    };
    step(0, "");
  }
  function scanFailed() {
    scan.hidden = true;
    scanError.hidden = false;
    document.title = "Error: " + APP.scanErrorTitle + " · " + APP.serviceName;
    scanError.focus();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!scan.hidden) return;                      // no double submit
    const h = findHousehold(new FormData(form).get("household"));
    if (!h) {
      showErrors(form, [{ field: "households-group", text: APP.errorChooseHousehold }]);
      return;
    }
    startScan(h);
  });
  $("#scan-cancel").addEventListener("click", () => showForm(submit));
  $("#scan-retry").addEventListener("click", () => {
    toggle.checked = false;                         // try again without the simulated failure
    toggleHint.textContent = APP.simulateErrorOff;
    startScan(current);
  });
  $("#scan-choose-other").addEventListener("click", () => {
    form.querySelectorAll("input[name=household]").forEach((r) => (r.checked = false));
    box.dispatchEvent(new Event("change"));
    showForm($("#households-group legend"));
  });

  // "Check again" from the device list (F-25)
  const again = findHousehold(params.get("h"));
  if (again && params.get("autostart") === "1") {
    $("#household-" + again.id).checked = true;
    box.dispatchEvent(new Event("change"));
    auto = true;
    $("#alert").hidden = true;                       // the message was read before; the check itself comes first (I-65)
    startScan(again);
  }
}

// --- 5b. Find: the whole network for one household --------------------------------
if (page === "network") {
  const h = findHousehold(params.get("h"));
  if (!h) notFound(main, "household");
  else {
    setTitle(h.name);
    setTextSafe("#page-title", h.name + ": your devices");
    const state = loadState();
    const flagged = sortFlagged(h.devices, state.devices);
    const normal = h.devices.filter((d) => d.state !== "attention");
    const sum = householdSummary(h, state.devices);
    // The title is the first thing a screen reader says on a new page, so it carries the result of the check (I-76)
    setTitle(flagged.length ? (sum.open ? count(APP.listTitle, sum.open, { household: h.name }) : sum.unchecked ? count(APP.listTitleUnchecked, sum.unchecked, { household: h.name }) : fill(APP.listTitleDone, { household: h.name })) : h.name + ": " + APP.allClearTitle.toLowerCase());

    // When was it checked? (F-04 AC4)
    const scanned = state.scans[h.id] ? new Date(state.scans[h.id]) : null;
    if (scanned && !isNaN(scanned)) {
      const pad = (n) => String(n).padStart(2, "0");
      const time = pad(scanned.getHours()) + ":" + pad(scanned.getMinutes());
      const today = scanned.toDateString() === new Date().toDateString();
      const p = $("#scan-time");
      p.textContent = today ? fill(APP.scanTime, { time }) : fill(APP.scanTimeEarlier, { time, date: scanned.toLocaleDateString("en-GB") });
      p.hidden = false;
    }

    const summary = $("#summary");
    doneBusy(summary);
    if (!flagged.length) {
      summary.replaceChildren(
        el("div", { class: "panel-success" },
          el("div", { class: "panel-head" }, icon("check-circle", "icon-lg"), el("h2", { id: "all-clear" }, APP.allClearTitle)),
          el("p", {}, APP.allClearText),
          el("a", { class: "button button-secondary", href: "index.html" }, APP.checkAnother)));
    } else {
      const children = [];
      // Every step is done, but nobody has looked yet: a group of its own, not "What you did" (v3.2)
      const isToCheck = (d) => statusOf(d) === "fixed" && !isOpen(d, state.devices[d.id]) && state.devices[d.id].worked !== "yes";
      if (sum.open === 0) {
        const toCheck = flagged.filter(isToCheck);
        document.querySelectorAll(".progress li").forEach(markDone);
        showStages(flagged, state.devices);
        if (toCheck.length) untick(4, "not checked yet");             // Confirm is done when somebody has looked at every device (v3.3)
        const allFixed = flagged.every((d) => statusOf(d) === "fixed");   // never green: every step done does not mean safe (I-81)
        children.push(el("div", { class: allFixed && !toCheck.length ? "panel-done" : "panel-noted", id: "all-resolved" },
          el("div", { class: "panel-head" }, icon(toCheck.length ? "clock" : !allFixed ? "note" : "check-circle", "icon-lg"),
            el("h2", {}, fill(toCheck.length ? (allFixed ? APP.uncheckedTitle : APP.uncheckedMixed) : !allFixed ? APP.allAnsweredTitle : APP.allCheckedTitle, { household: h.name }))),
          el("p", {}, toCheck.length ? fill(APP.uncheckedText, { list: toCheck.map(displayName).join(", ") }) + (allFixed ? "" : " " + APP.allAnsweredText) : !allFixed ? APP.allAnsweredText : APP.allResolvedText)));
      }
      if (sum.open || !sum.unchecked) children.push(el("p", { class: "lead", id: "attention-count" },
        count(APP.attentionCount, sum.open, { total: h.devices.length })));
      if (sum.unchecked) children.push(el("p", { id: "check-count", class: sum.open ? null : "lead" }, count(APP.checkCount, sum.unchecked)));
      if (sum.expected) children.push(el("p", { id: "expected-count" }, fill(APP.expectedCount, { n: sum.expected })));
      const card = (d) => {
        const st = statusOf(d);
        const open = isOpen(d, state.devices[d.id]);
        const ticked = requiredSteps(d).length - unticked(d, (state.devices[d.id] || {}).steps).length;
        const check = isToCheck(d);    // done, but nobody has looked: straight to the question
        const waits = st === "blocked";                                              // someone else was asked: back to the steps to tick (I-116)
        const unsaved = st === "attention" && ticked === requiredSteps(d).length;    // only the answer is missing: go straight to it
        return el("a", { class: "card card-link device" + (st === "fixed" && !open && !check ? " is-resolved" : ""), href: (check ? "done.html?id=" : unsaved || waits ? "fix.html?id=" : "device.html?id=") + d.id + (check ? "&check=1" : "") },
          el("span", { class: "device-icon" }, deviceIcon(d)),
          el("span", { class: "device-body" },
            el("h3", { class: "title" }, displayName(d)),
            el("span", { class: "device-status" }, deviceTag(d, state.devices[d.id])),
            open && ticked ? el("span", { class: "hint block" }, unsaved ? APP.answerMissing : fill(APP.stepsTicked, { done: ticked, total: requiredSteps(d).length })) : null,
            waits ? el("span", { class: "block" }, APP.answeredCard) : null,
            el("span", { class: "hint block" }, d.type + " · " + d.room),
            // A finished device keeps the risk it had, so that the list never says less than the check did (I-94)
            open ? el("span", { class: "risk block" }, "Likely risk: ", el("strong", {}, d.risk), " ", riskMeter(d.risk)) : el("span", { class: "hint block risk-was" }, fill(APP.riskWas, { risk: d.risk })),
            el("span", { class: "cta" }, check ? APP.cardCtaCheck : waits ? APP.backToSteps : open ? APP.cardCta : APP.cardCtaDone, icon("arrow-right"))));
      };
      // Two groups, so a finished device never sits under "Needs attention"
      const group = (title, id, devices) => devices.length ? [el("h2", {}, title), el("div", { class: "list", id }, devices.map(card))] : [];
      children.push(el("div", { id: "flagged" },
        group(APP.attentionTitle, "still-open", flagged.filter((d) => isOpen(d, state.devices[d.id]))),
        group(APP.toCheckTitle, "to-check", flagged.filter(isToCheck)),
        group(APP.dealtWithTitle, "answered", flagged.filter((d) => !isOpen(d, state.devices[d.id]) && !isToCheck(d)))));
      summary.replaceChildren(...children);
    }
    const normalList = el("ul", { class: "normal-list" });
    normal.forEach((d) => normalList.appendChild(el("li", {},
      el("span", { class: "normal-icon" }, deviceIcon(d)), el("span", { class: "normal-name" }, d.name.toLowerCase().includes(d.type.toLowerCase()) ? d.name : d.name + " (" + d.type + ")"), tag("ok"))));
    $("#normal").replaceChildren(
      el("h2", {}, APP.normalTitle),
      el("details", { open: !flagged.length },
        el("summary", {}, normal.length + " devices look normal"),
        normalList));
    const again = $("#check-again");
    if (again) { again.href = "index.html?h=" + encodeURIComponent(h.id) + "&autostart=1"; again.hidden = false; }

    const rules = $("#risk-rules");
    if (rules) rules.replaceChildren(el("details", { class: "details-plain", open: !PHONE }, el("summary", {}, el("h2", {}, APP.riskRulesTitle)),
      el("dl", { class: "glossary" }, APP.riskRules.map((r) => [el("dt", {}, riskTag(r.level)), el("dd", {}, r.text)]))));
  }
}

// --- 5c. Check: what was seen, the explanation and the teach-back -----------------
if (page === "device") {
  const found = findDevice(params.get("id"));
  if (!found) notFound(main, "device");
  else if (found.device.state !== "attention") looksNormal(main, found.household, found.device);
  else {
    const { household: h, device: d } = found;
    const st = statusOf(d);
    setTitle(displayName(d));
    $("#back").href = "network.html?h=" + h.id;
    setTextSafe("#page-title", displayName(d));
    const r = loadState().devices[d.id];
    $("#meta").replaceChildren(deviceTag(d, r), " ", d.type + " · " + d.room);
    $("#router-name").replaceChildren(APP.routerName + " ", el("code", {}, d.techName));

    // Evidence (F-06): a real table, stacked on phones, with ARIA roles kept
    const label = (s) => (APP.anomalyTypes[s.type] || { label: "Unusual" }).label;
    const rows = d.seen.map((s) => el("tr", { role: "row" },
      el("td", { role: "cell", "data-label": APP.seenColumns.when }, el("span", {}, s.time)),
      el("td", { role: "cell", "data-label": APP.seenColumns.what }, el("span", {}, el("strong", { class: "anomaly" }, label(s) + ": "), s.what)),
      el("td", { role: "cell", "data-label": APP.seenColumns.usual }, el("span", {}, s.usual))));
    const seen = $("#seen");
    doneBusy(seen);
    // Closed on a phone, so the fix is not a long scroll away; open where there is room beside the explanation
    seen.replaceChildren(el("details", { id: "seen-details", open: !PHONE },
      el("summary", {}, el("h2", { id: "seen-title" }, APP.seenTitle), " ", el("span", { class: "tag tag-sim" }, APP.sampleBadge)),
      el("p", { class: "lead-sm", id: "seen-summary" }, (st === "fixed" ? APP.seenBefore + " " : "") + fill(APP.seenSummary, { n: d.seen.length, risk: d.risk })),
      el("p", { class: "hint", id: "seen-source" }, APP.seenSource),
      el("div", { class: "table-wrap" },
        el("table", { class: "log", role: "table" },
          el("caption", { class: "visually-hidden" }, fill(APP.seenCaption, { name: d.name })),
          el("thead", { role: "rowgroup" }, el("tr", { role: "row" },
            el("th", { scope: "col", role: "columnheader" }, APP.seenColumns.when),
            el("th", { scope: "col", role: "columnheader" }, APP.seenColumns.what),
            el("th", { scope: "col", role: "columnheader" }, APP.seenColumns.usual))),
          el("tbody", { role: "rowgroup" }, rows)))));

    // Simulated AI explanation (F-07): shown at once, no fake typing
    const ex = $("#explanation");
    doneBusy(ex);
    ex.replaceChildren(
      el("div", { class: "ai-head" },
        el("h2", { id: "explanation-title" }, icon("note"), APP.explanationTitle),
        el("span", { class: "badge", id: "ai-label" }, APP.explanationLabel)),
      el("p", { class: "risk" }, APP.likelyRisk + " ", riskTag(d.risk, d.risk)),
      el("p", { class: "in-short" }, el("strong", {}, APP.inShort + " " + d.explanation.short)),
      el("p", { class: "hint", id: "explanation-source" }, APP.explanationSource),
      el("h3", {}, APP.whatHappened), el("p", {}, d.explanation.what),
      el("h3", {}, APP.whyItMatters), el("p", {}, d.explanation.why),
      el("h3", {}, APP.whatElse), el("p", {}, d.explanation.other));

    // After the button, so the way on stays close to the explanation (I-99)
    $("#action").after(el("p", { class: "hint ai-note", id: "ai-note" }, APP.aiDisclosure));

    // Teach-back (F-08): does not block the fix
    renderTeachBack(d);

    // The same rule as the list decides if there is still something to do here
    if (!isOpen(d, r)) {
      setTextSafe("#teachback-intro", APP.teachBackIntroDone);
      // Steps done and nobody has looked: Confirm stays open here too, as on the list and the result (v3.5)
      const unlooked = r.outcome === "fixed" && r.worked !== "yes";
      const words = r.outcome === "fixed" ? APP.status[unlooked ? "fixedUnchecked" : "fixedChecked"] : APP.status[r.outcome];
      document.querySelectorAll(".progress li").forEach((li, i) => { if (i && !(unlooked && i === 3)) markDone(li); });
      showStages([d], { [d.id]: r });
      $(".compare").before(el("div", { class: "notice notice-plain", id: "finished-note" }, icon(unlooked ? "clock" : "note"), el("p", {}, fill(APP.finishedNote, { answer: words.toLowerCase() }))));
      $("#action").replaceChildren(
        el("div", { class: PANELS[r.outcome] },
          el("div", { class: "panel-head" }, icon(unlooked ? "clock" : r.outcome === "fixed" ? "check-circle" : "note", "icon-lg"), el("h2", {}, words)),
          el("p", {}, APP.recordedReference + " ", el("strong", { class: "mono" }, r.ref))),
        unlooked ? el("a", { class: "button button-primary", id: "check-now", href: "done.html?id=" + d.id + "&check=1" }, APP.workedTitle) : "",
        el("a", { class: "button button-secondary", id: "change-answer", href: "fix.html?id=" + d.id }, APP.changeAnswer),
        el("a", { class: "button button-secondary", href: "network.html?h=" + h.id }, APP.backToDevices));
    } else {
      $("#fix-link").href = "fix.html?id=" + d.id;
      if (r && r.outcome) {                             // answered but not finished: the reference and the message stay within reach
        $(".compare").before(el("div", { class: "notice notice-plain", id: "saved-answer" }, icon(TAG_ICONS[r.outcome]), el("p", {},
          APP.recordedReference + " ", el("strong", { class: "mono" }, r.ref), ". ", el("a", { href: "done.html?id=" + d.id }, APP.seeAnswer))));
      }
    }
  }
}

function renderTeachBack(d) {
  const section = $("#teachback");
  if (!section || !d.teachBack) return;
  const tb = d.teachBack;
  const form = el("form", { id: "teachback-form", novalidate: true },
    el("fieldset", { class: "field", id: "teachback-group" },
      el("legend", {}, tb.question),
      el("div", { class: "choices" }, tb.options.map((o) => choice("radio", "teachback", "tb-" + o.value, o.value, o.label)))),
    el("div", { class: "actions" }, el("button", { class: "button button-secondary", type: "submit" }, APP.teachBackButton)),
    el("div", { id: "teachback-result", role: "status", "aria-live": "polite", tabindex: "-1" }));
  // Closed: it is optional, and the fix comes first (I-86, and at every width since I-119)
  const box = el("details", { id: "teachback-details" },
    el("summary", {}, el("h2", { id: "teachback-title" }, APP.teachBackTitle)),
    el("p", { class: "hint", id: "teachback-intro" }, APP.teachBackIntro),
    form);
  section.replaceChildren(box);
  const sync = trackChecked(form);
  const result = form.querySelector("#teachback-result");

  const showRight = () => {
    result.className = "feedback-right";
    result.replaceChildren(icon("check-circle"), el("p", {}, el("strong", {}, APP.teachBackRight), " " + tb.why));
    if (isOpen(d, loadState().devices[d.id])) result.lastElementChild.append(" ", el("a", { href: "fix.html?id=" + d.id }, APP.fixButton));   // the main button is above, after the explanation
    form.querySelectorAll("input").forEach((i) => (i.disabled = true));
    form.querySelector(".actions").hidden = true;
    $("#teachback-intro").hidden = true;
  };
  const saved = (loadState().devices[d.id] || {}).teachBack;
  if (saved) box.open = true;
  if (saved && saved.correct) {
    $("#tb-" + tb.answer).checked = true;
    sync();
    showRight();
  }

  // An answer chosen but not checked still counts as an answer, so the result does not say "skipped" (I-63)
  $("#fix-link").addEventListener("click", () => {
    const answer = new FormData(form).get("teachback");
    const last = (loadState().devices[d.id] || {}).teachBack;
    if (!answer || last) return;
    const correct = checkTeachBack(d, answer) === "right";
    updateDevice(d.id, { teachBack: { attempts: 1, correct, firstTry: correct } });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const answer = new FormData(form).get("teachback");
    const verdict = checkTeachBack(d, answer);
    if (verdict === "missing") {
      result.className = "";
      result.replaceChildren();
      showErrors(form, [{ field: "teachback-group", text: APP.errorChooseAnswer }]);
      return;
    }
    showErrors(form, []);
    const prev = (loadState().devices[d.id] || {}).teachBack || { attempts: 0 };
    const attempts = (prev.attempts || 0) + 1;
    const correct = verdict === "right";
    updateDevice(d.id, { teachBack: { attempts, correct, firstTry: correct && attempts === 1 } });
    // the check button is hidden once the answer is right, so keep focus on the result (WCAG 2.4.3)
    if (correct) { showRight(); result.focus(); return; }
    result.className = "feedback-wrong";
    result.replaceChildren(icon("info"), el("p", {},
      el("strong", {}, APP.teachBackWrong), " " + tb.hint + " ",
      el("a", { href: "#explanation" }, APP.teachBackReread)));
    result.focus();                                 // as for a right answer (I-130)
    result.scrollIntoView({ block: "nearest" });    // never hidden behind the button bar (I-49)
  });
}

// --- 5d. Act: fix steps, outcome and optional name ----------------------------------
if (page === "fix") {
  const found = findDevice(params.get("id"));
  if (!found) notFound(main, "device");
  else if (found.device.state !== "attention") looksNormal(main, found.household, found.device);
  else {
    const { device: d } = found;
    setTitle("Fix: " + displayName(d));
    $("#back").href = "device.html?id=" + d.id;
    setTextSafe("#back-text", "Back to " + displayName(d));
    setTextSafe("#page-title", "Fix: " + displayName(d));
    setTextSafe("#cause", fill(APP.causeLine, { cause: d.cause }));
    if (d.risk !== "Low") {                         // the risk goes on while the steps are not done (I-74)
      setTextSafe("#meanwhile", APP.blockedMeanwhile);
      $("#meanwhile").hidden = false;
    }

    // Required steps are the checklist; optional ones are tips (F-09)
    const req = requiredSteps(d);
    const steps = $("#steps");
    doneBusy(steps);
    steps.replaceChildren(...req.map((s, i) => choice("checkbox", "step", "step-" + s.id, s.id,
      [el("strong", {}, fill(APP.stepLabel, { n: i + 1 }) + ":"), " ", s.text])));
    // How to do it stays outside the label, so a screen reader hears a short name for each tick box
    req.forEach((s, i) => s.how && $("#step-" + s.id).closest(".choice").after(
      el("details", { class: "details-plain how-to", id: "how-" + s.id, open: !!s.showHow }, el("summary", {}, fill(APP.howTo, { n: i + 1 })), el("p", {}, s.how))));
    const form = $("#fix-form");
    const counter = $("#steps-progress");
    const tickedNow = () => req.filter((s) => $("#step-" + s.id).checked).map((s) => s.id);
    const countSteps = () => {
      const done = req.filter((s) => $("#step-" + s.id).checked).length;
      counter.textContent = fill(APP.stepsProgress, { done, total: req.length });
    };
    // Bring back what was saved before, so nobody has to tick the same step twice
    const prev = STORAGE_OK ? loadState().devices[d.id] || {} : { steps: (new URLSearchParams(location.hash.slice(1)).get("done") || "").split(",") };
    req.forEach((s) => { $("#step-" + s.id).checked = (prev.steps || []).includes(s.id); });
    countSteps();
    const syncSteps = trackChecked(steps);
    // Save each tick at once: leaving the page must not lose work. An answer that the ticks
    // no longer support ("done" with a step missing, "can't" for a ticked step) is dropped.
    steps.addEventListener("change", () => {
      countSteps();
      const ticked = tickedNow();
      const was = loadState().devices[d.id] || {};
      const stale = (was.outcome === "fixed" && ticked.length < req.length) || (was.outcome === "blocked" && ticked.includes(was.blockedStep)) || (["later", "expected"].includes(was.outcome) && ticked.length === req.length);
      updateDevice(d.id, Object.assign({ steps: ticked }, stale ? { outcome: null, reason: null, blockedStep: null, alsoBlocked: [] } : {}));
      const picked = form.querySelector("input[name=outcome]:checked");
      const note = $("#answer-dropped");
      const cleared = note.textContent === APP.answerCleared && !picked;   // stays until there is an answer
      note.textContent = stale ? APP.answerDropped : cleared ? APP.answerCleared : "";
      if (ticked.length === req.length) {             // the last tick answers the question too, in sight of the reader (I-51)
        if (!picked || picked.value !== "fixed") note.textContent = APP.answerAuto;
        $("#outcome-fixed").checked = true;
      } else if (picked && picked.value === "fixed") {
        picked.checked = false;
        if (!stale) note.textContent = APP.answerCleared;   // never take an answer away in silence (I-108)
      }
      syncOutcomes();
      if (document.getElementById("outcome-group-error")) clearError(form, "outcome-group");
    });
    // The same page open in another tab: show the newer ticks
    window.addEventListener("storage", () => {
      const now = loadState().devices[d.id] || {};
      req.forEach((s) => { $("#step-" + s.id).checked = (now.steps || []).includes(s.id); });
      countSteps(); syncSteps(); showQuestions();
    });
    $("#steps-saved").hidden = !STORAGE_OK;
    // "Do step 2 again" leads to that step, not to the top of a long page (v3.5)
    const redo = req.find((s) => s.id === params.get("step")) && $("#step-" + params.get("step"));
    // Help for a finished step is folded, so the page gets shorter as the work is done; the failed step shows its own
    const fold = () => req.forEach((s) => { const how = $("#how-" + s.id); if (how && $("#step-" + s.id).checked) how.open = false; });
    fold();
    steps.addEventListener("change", fold);
    if (redo && $("#how-" + params.get("step"))) $("#how-" + params.get("step")).open = true;
    if (redo) setTimeout(() => { redo.closest(".choice").scrollIntoView({ block: "center" }); redo.focus({ preventScroll: true }); }, 0);

    const optional = d.steps.filter((s) => !s.required);
    const extra = $("#extra");
    if (optional.length) {
      extra.replaceChildren(el("summary", {}, APP.extraStepsTitle),
        el("ul", { id: "extra-steps" }, optional.map((s) => el("li", {}, s.text))));
      extra.hidden = false;
    }

    // The public advice behind these steps
    const advice = $("#advice");
    const used = Object.keys(APP.adviceSources).filter((k) => d.steps.some((s) => s.basis === k));
    advice.replaceChildren(el("summary", {}, APP.adviceTitle), el("p", {}, APP.adviceText),
      el("ul", {}, used.map((k) => el("li", {}, el("a", { href: APP.adviceSources[k].url, target: "_blank", rel: "noopener noreferrer" },
        APP.adviceSources[k].label + " " + APP.adviceNewTab)))));
    advice.hidden = !used.length;
    if (PHONE) {                                     // what is optional waits in one fold, after the answer
      form.querySelector(".action-bar").before(foldTogether("more-fold", APP.moreFold, [extra, advice, $("#name-extra")]));
      extra.open = true;                             // one press is enough to read the tips
    }

    const outcomes = $("#outcomes");
    APP.outcomes.forEach((o) => outcomes.appendChild(choice("radio", "outcome", "outcome-" + o.value, o.value,
      [el("span", { class: "choice-title" }, o.label), " ", o.hint ? el("span", { class: "hint block" }, o.hint) : null])));
    // "I can't do one of the steps" asks which step (if more than one is left) and why
    const stepGroup = $("#blocked-step-group"), reasonGroup = $("#reason-group");
    const stepChoices = $("#blocked-steps"), reasons = $("#reasons"), alsoGroup = $("#also-group"), alsoChoices = $("#also-steps");
    const alsoNow = () => req.filter((s) => $("#also-" + s.id).checked).map((s) => s.id);
    req.forEach((s, i) => stepChoices.appendChild(choice("radio", "blocked-step", "blocked-" + s.id, s.id, el("span", { class: "choice-title" }, fill(APP.stepLabel, { n: i + 1 }) + ": " + s.short))));
    APP.blockedReasons.forEach((r) => reasons.appendChild(choice("radio", "reason", "reason-" + r.value, r.value, el("span", { class: "choice-title" }, r.label))));
    req.forEach((s, i) => alsoChoices.appendChild(choice("checkbox", "also-step", "also-" + s.id, s.id, el("span", { class: "choice-title" }, fill(APP.stepLabel, { n: i + 1 }) + ": " + s.short))));
    const syncStepChoices = trackChecked(stepChoices), syncReasons = trackChecked(reasons), syncAlso = trackChecked(alsoChoices);
    const show = (input, on) => { input.closest(".choice").hidden = !on; if (!on) input.checked = false; };
    let autoStep = null;                             // the step chosen for the user because it was the only one left
    const showQuestions = () => {
      const left = unticked(d, tickedNow());
      if (autoStep && left.length > 1) $("#blocked-" + autoStep).checked = false;   // a tick was taken back: ask again (I-60)
      autoStep = null;
      const on = $("#outcome-blocked").checked && left.length > 0;
      // The hint promises only the questions that will be asked (I-100)
      const blocked = APP.outcomes.find((o) => o.value === "blocked");
      $("label[for=outcome-blocked] .hint").textContent = left.length > 1 ? blocked.hint : blocked.hintOneStep;
      req.forEach((s) => show($("#blocked-" + s.id), left.includes(s)));
      if (on && left.length === 1) {                 // only one step left: no need to ask
        $("#blocked-" + left[0].id).checked = true;
        autoStep = left[0].id;
        if (document.getElementById("blocked-step-group-error")) clearError(form, "blocked-step-group");
      }
      const chosen = req.find((s) => $("#blocked-" + s.id).checked);
      APP.blockedReasons.forEach((r) => {
        show($("#reason-" + r.value), !!chosen && possibleReasons(d, chosen.id).includes(r));
        const where = chosen && chosen.router ? r.labelOnRouter : chosen && chosen.onDevice ? r.labelOnDevice : null;
        $("label[for=reason-" + r.value + "] .choice-title").textContent = where || r.label;
      });
      // On a phone the save button stays in view only once there is an answer to save; until then it covers nothing (I-82)
      const picked = form.querySelector("input[name=outcome]:checked");
      form.classList.toggle("has-answer", !!picked && (picked.value !== "blocked" || !left.length || !!form.querySelector("input[name=reason]:checked")));
      stepGroup.hidden = !on || left.length < 2;
      reasonGroup.hidden = !on || !chosen;
      reasonGroup.querySelector("legend").textContent = chosen && req.length > 1 ? fill(APP.blockedQuestionStep, { n: req.indexOf(chosen) + 1 }) : APP.blockedQuestion;
      syncStepChoices(); syncReasons();
      showAlso();
    };
    // Asked last, and only about steps that the first message does not cover (I-97)
    function showAlso() {
      const reason = form.querySelector("input[name=reason]:checked");
      const chosen = req.find((s) => $("#blocked-" + s.id).checked);
      const rest = !reasonGroup.hidden && reason && chosen ? uncoveredSteps(d, { steps: tickedNow(), blockedStep: chosen.id, reason: reason.value }) : [];
      req.forEach((s) => show($("#also-" + s.id), rest.includes(s)));
      alsoGroup.hidden = !rest.length;
      if (!rest.length) alsoGroup.open = false;
      syncAlso();
    }
    // An answer chosen but not saved is kept too, and the page says so (I-66)
    const shown = prev.draft || prev;
    if (prev.draft) $("#answer-dropped").textContent = prev.draft.outcome === "fixed" ? APP.answerAuto : APP.draftKept;
    const failed = prev.worked === "no" && !prev.draft;   // the check said that a step did not take effect
    if (failed) { const n = req.findIndex((s) => s.id === d.worked.no.step) + 1; $("#answer-dropped").textContent = fill(APP.workedNo, { seen: d.worked.no.seen, n }); }
    if (shown.outcome && !failed) $("#outcome-" + shown.outcome).checked = true;
    else if (tickedNow().length === req.length) { $("#outcome-fixed").checked = true; $("#answer-dropped").textContent = APP.answerAuto; }
    if (findStep(d, shown.blockedStep) && !(prev.steps || []).includes(shown.blockedStep)) $("#blocked-" + shown.blockedStep).checked = true;
    showQuestions();
    if (shown.reason && !$("#reason-" + shown.reason).closest(".choice").hidden) $("#reason-" + shown.reason).checked = true;
    syncReasons();
    showAlso();
    req.forEach((s) => { const x = $("#also-" + s.id); if ((shown.alsoBlocked || []).includes(s.id) && !x.closest(".choice").hidden) { x.checked = true; alsoGroup.open = true; } });
    syncAlso();
    [steps, outcomes, stepChoices].forEach((n) => n.addEventListener("change", showQuestions));
    // The last tick brings the save bar into view; the step just ticked must not end up behind it (I-113)
    steps.addEventListener("change", (e) => e.target.closest(".choice").scrollIntoView({ block: "nearest" }));
    outcomes.addEventListener("change", () => { const note = $("#answer-dropped"); if (note.textContent === APP.answerCleared) note.textContent = ""; });
    reasons.addEventListener("change", showQuestions);
    [steps, outcomes, stepChoices, reasons, alsoChoices].forEach((n) => n.addEventListener("change", () => {
      const now = (name) => { const x = form.querySelector("input[name=" + name + "]:checked"); return x ? x.value : null; };
      const before = loadState().devices[d.id] || {};
      const same = before.outcome && before.outcome === now("outcome") && (before.blockedStep || null) === now("blocked-step") && (before.reason || null) === now("reason") && (before.alsoBlocked || []).join() === alsoNow().join();
      updateDevice(d.id, { draft: same ? null : { outcome: now("outcome"), blockedStep: now("blocked-step"), reason: now("reason"), alsoBlocked: alsoNow() } });
    }));
    // A new question opens below the one just answered: bring it into view (I-50)
    [outcomes, stepChoices].forEach((n) => n.addEventListener("change", () => {
      const next = [stepGroup, reasonGroup].find((g) => !g.hidden && !g.querySelector("input:checked"));
      const show = next ? next.querySelector(".choice:not([hidden])") : outcomes.querySelector("input:checked").closest(".choice");
      show.scrollIntoView({ block: "nearest" });     // the button bar has just appeared: the answer must not end up behind it
    }));
    if (prev.name) { $("#device-name").value = prev.name; openFolds($("#device-name")); }
    const syncOutcomes = trackChecked(outcomes);
    // After Back, the browser can restore ticks once the page has loaded: count them again
    window.addEventListener("pageshow", () => { countSteps(); syncSteps(); syncOutcomes(); showQuestions(); });

    form.querySelector("button[type=submit]").disabled = false;   // off in the HTML, so it is not a dead button without JavaScript
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const ticked = data.getAll("step");
      // Knowing why it happened does not show that the steps worked: with every step done, the question comes too (v3.5)
      const outcome = data.get("outcome") === "expected" && ticked.length === req.length ? "fixed" : data.get("outcome");
      const name = cleanDeviceName(data.get("device-name"));
      const reason = outcome === "blocked" ? data.get("reason") : null;
      const blockedStep = outcome === "blocked" ? data.get("blocked-step") : null;
      const alsoBlocked = outcome === "blocked" ? data.getAll("also-step") : [];
      const errors = validateFix(d, outcome, ticked, name, reason, blockedStep);
      if (errors.length) { showErrors(form, errors); return; }

      // One device, one reference, whatever the answer. Read again here: after Back, this page can be older than the saved answer
      const last = loadState().devices[d.id] || {};
      const ref = last.ref || makeReference();
      // A new name does not undo a check: same steps, same answer, only the name is different (v3.10)
      const onlyName = last.outcome === "fixed" && outcome === "fixed" && last.worked === "yes" && (last.name || null) !== (name || null) && [...(last.steps || [])].sort().join() === [...ticked].sort().join();
      const check = onlyName ? { worked: last.worked, workedAt: last.workedAt, at: last.at, recheckedAt: last.recheckedAt } : { worked: null, workedAt: null, at: new Date().toISOString(), recheckedAt: null };
      const ok = updateDevice(d.id, Object.assign({ outcome, reason, blockedStep, alsoBlocked, ref, name: name || null, steps: ticked, draft: null }, check));
      // No storage: carry the result in the URL (never the name) (F-16)
      location.href = ok ? "done.html?id=" + d.id
        : "done.html?id=" + d.id + "#outcome=" + encodeURIComponent(outcome) + "&ref=" + encodeURIComponent(ref) + "&done=" + encodeURIComponent(ticked.join(",")) + (reason ? "&reason=" + encodeURIComponent(reason) + "&step=" + encodeURIComponent(blockedStep) + (alsoBlocked.length ? "&also=" + encodeURIComponent(alsoBlocked.join(",")) : "") : "");
    });
  }
}

// "Did it work?" (v3.0). The person looks at something real, and the result depends on what they saw.
// "No" takes back the tick of the step that did not take effect, so the device is open again.
function saveWorked(d, record, worked, noStorage) {
  const steps = worked === "no" ? (record.steps || []).filter((id) => id !== d.worked.no.step) : record.steps;
  if (!noStorage) { updateDevice(d.id, { worked, steps, recheckedAt: null, workedAt: worked === "yes" || worked === "no" ? new Date().toISOString() : null }); location.replace("done.html?id=" + d.id + (new URLSearchParams(location.search).has("fast") ? "&fast=1" : "")); return; }
  location.hash = "outcome=fixed&ref=" + encodeURIComponent(record.ref) + "&done=" + encodeURIComponent(steps.join(",")) + (worked ? "&worked=" + worked : "");
  location.reload();
}
function askIfWorked(d, record, noStorage) {
  const options = [["yes", d.worked.yes.label], ["no", d.worked.no.label], ["later", APP.workedLater]];
  const form = el("form", { id: "worked-form", novalidate: true },
    el("fieldset", { class: "field", id: "worked-group", "aria-describedby": "worked-how" },
      el("legend", {}, d.worked.question),
      el("p", { class: "hint", id: "worked-how" }, d.worked.how),
      el("details", { class: "details-plain", id: "worked-helper", open: !!d.worked.find }, el("summary", {}, d.worked.find ? APP.workedHelpFind : APP.workedHelp), el("p", {}, (d.worked.find ? d.worked.find + " " : "") + APP.workedHelper)),
      el("div", { class: "choices" }, options.map(([value, label]) => choice("radio", "worked", "worked-" + value, value, label)))),
    el("div", { class: "actions action-bar" }, el("button", { class: "button button-primary", type: "submit" }, APP.workedSave)));
  $("#recheck").replaceChildren(form);
  trackChecked(form);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const worked = new FormData(form).get("worked");
    if (!worked) { showErrors(form, [{ field: "worked-group", text: APP.errorWorked }]); return; }
    saveWorked(d, record, worked, noStorage);
  });
}

// --- 5e. Confirm: what happened, proof, re-check, what next ---------------------------
if (page === "done") {
  const found = findDevice(params.get("id"));
  const saved = found && loadState().devices[found.device.id];
  // A result in the address counts only when this browser cannot save (ADR-004)
  const fromUrl = !STORAGE_OK && found ? parseFallbackResult(params.get("id"), location.hash) : null;
  const record = saved && saved.outcome ? saved : fromUrl;
  if (found && saved && !record && saved.ref) location.replace("fix.html?id=" + found.device.id);   // the ticks changed since: answer again
  else if (!found || found.device.state !== "attention" || !record) notFound(main, "result");
  else {
    const { household: h, device: d } = found;
    const name = fromUrl ? d.name : displayName(d);
    const devicesState = fromUrl ? Object.assign({}, loadState().devices, { [d.id]: record }) : loadState().devices;
    const stillOpen = sortFlagged(h.devices, devicesState).filter((x) => x.id !== d.id && isOpen(x, devicesState[x.id]));
    const sum = householdSummary(h, devicesState);
    const homeFinished = sum.fixed === sum.flagged;
    // Finished here, but another device was never checked: the title and the main button say so (v3.3)
    const toCheck = h.devices.filter((x) => x.id !== d.id && x.state === "attention" && statusFromRecord(x, devicesState[x.id]) === "fixed" && !["yes", "no"].includes(devicesState[x.id].worked));
    const onlyChecksLeft = !stillOpen.length && toCheck.length > 0 && record.outcome === "fixed" && record.worked === "yes";
    const titleText = onlyChecksLeft ? count(APP.stillToCheck, toCheck.length, { name, open: displayName(toCheck[0]) }) : resultTitle(d, record, name, stillOpen.map(displayName), homeFinished && !sum.unchecked ? h.name : null, sum.flagged);
    setTitle(titleText);
    const panel = $("#result");
    panel.className = PANELS[record.outcome] + " result" + (homeFinished && !sum.unchecked ? " is-finished" : "");   // green only then (I-117)
    const asking = record.outcome === "fixed" && (!record.worked || (record.worked === "later" && params.has("check")));            // the steps are done; nobody has looked yet
    const failed = record.outcome === "fixed" && record.worked === "no";
    $("#result-icon").replaceChildren(icon(asking ? "help" : record.outcome === "fixed" && record.worked === "later" ? "clock" : failed ? "triangle-alert" : TAG_ICONS[record.outcome], "icon-xl"));
    setTextSafe("#done-title", titleText);
    showStages([d], { [d.id]: record });
    // "Done and checked" could be read as "safe", so the limit stands under the title, not further down (v3.6)
    $("#not-safe").hidden = asking || failed || record.outcome !== "fixed";
    setTextSafe("#reference", record.ref);

    // Re-check (F-13)
    const recheck = $("#recheck");
    const showRecheck = () => recheck.replaceChildren(el("p", {}, d.worked.signal));
    if (record.outcome === "fixed" && !asking && !failed) recheck.classList.add("recheck-sim");   // yellow = simulated, even inside the green panel
    const runRecheck = (fail) => {
      recheck.setAttribute("aria-busy", "true");
      recheck.replaceChildren(el("span", { class: "spinner", "aria-hidden": "true" }), fill(APP.recheckRunning, { name }));
      setTimeout(() => {
        recheck.removeAttribute("aria-busy");
        if (fail) {
          const again = el("button", { type: "button", class: "button button-secondary", id: "recheck-again" }, APP.recheckAgain);
          recheck.replaceChildren(el("p", {}, APP.recheckError), again);
          again.addEventListener("click", () => { recheck.focus(); runRecheck(false); });
          return;
        }
        showRecheck();
        if (!fromUrl) updateDevice(d.id, { recheckedAt: new Date().toISOString() });
      }, recheckDelay());
    };
    if (record.outcome === "blocked") {
      // If someone else holds the app, only a step in another place can still be done alone.
      // The rest is named too: the result must say everything that is left (I-39)
      const sameHelp = sameHelpSteps(d, record);
      const second = alsoMessages(d, record);
      const others = uncoveredSteps(d, record).filter((s) => !second.some((m) => m.steps.includes(s)));
      recheck.replaceChildren(el("p", {}, reasonFor(d, record).next),
        sameHelp.length ? el("p", { id: "same-help" }, APP.blockedSameHelp) : "",
        others.length ? el("p", { id: "others" }, count(APP.blockedOthers, others.length, { list: others.map((s) => s.short).join("; ") })) : "",
        d.risk === "Low" ? "" : el("p", {}, APP.blockedMeanwhile));
      const text = $("#ask-text");
      text.textContent = helpMessage(d, record);
      copyOnClick("#ask-copy", "#ask-copied", text, () => text.textContent);
      $("#ask").addEventListener("click", (e) => {          // copied is not sent, and sent is not done (I-116)
        if (e.target.closest("#ask-copy")) $("#ask-answered").replaceChildren(el("strong", {}, APP.answeredQuestion), " ", APP.answeredNext);
      });
      $("#ask").hidden = false;
      recheck.firstElementChild.after($("#ask"));           // the message follows the sentence that announces it
      second.forEach((m) => {
        const id = "also-ask-" + m.place;
        const words = el("p", { class: "ask-text", id: id + "-text" }, m.text);
        $("#also-asks").append(el("section", { class: "message", id, "aria-labelledby": id + "-title" },
          el("h2", { class: "h3", id: id + "-title" }, fill(APP.alsoTitle, { who: APP.alsoWho[m.place] })), words, el("p", { class: "hint" }, APP.alsoNext[m.place]),
          el("button", { class: "button button-secondary", type: "button", id: id + "-copy", "aria-describedby": id + "-title" }, APP.copyButton),
          el("p", { class: "hint", id: id + "-copied", role: "status" })));
        copyOnClick("#" + id + "-copy", "#" + id + "-copied", words, () => words.textContent);
      });
      $("#also-asks").hidden = !second.length;
      $("#ask").after($("#also-asks"));
    }
    else if (record.outcome !== "fixed") {
      const left = unticked(d, record.steps).length;
      const key = record.outcome === "expected" && left ? (isOpen(d, record) ? "expectedRisk" : "expectedLow") : record.outcome;
      recheck.textContent = fill(APP.recheck[key], { left: count(APP.stepsNotDone, left), risk: d.risk });
    }
    else if (asking) askIfWorked(d, record, !!fromUrl);
    else if (failed) recheck.replaceChildren(el("p", {}, fill(APP.workedNo, { seen: d.worked.no.seen, n: requiredSteps(d).findIndex((s) => s.id === d.worked.no.step) + 1 })));
    else if (record.worked === "later") recheck.replaceChildren(el("p", {}, APP.signalWaits));   // a reassuring signal must not answer for the person (v3.2)
    else if (wantsSimulatedError(location.search)) runRecheck(true);
    else if (record.recheckedAt) showRecheck();
    else runRecheck(false);

    // What the person saw, in their own column: the provider's signal below it is a separate, simulated source
    // The last result speaks for the whole home, so it repeats the limit of the devices before it
    const earlier = !homeFinished || sum.unchecked ? "" : h.devices.filter((x) => x.id !== d.id && x.state === "attention" && (devicesState[x.id] || {}).worked === "yes" && wordOnly(x)).map((x) => " " + displayName(x) + ":" + wordOnly(x)).join("");
    if (!asking && record.outcome === "fixed" && (record.worked === "yes" || record.worked === "later")) {
      recheck.before(el("p", { id: "worked-result" }, record.worked === "yes" ? fill(APP.workedYes, { seen: d.worked.yes.seen }) + covers(d) + earlier : fill(APP.workedLaterText, { how: d.worked.how })));
      if (record.worked === "later") {
        const now = el("button", { class: "button button-secondary", type: "button", id: "worked-again" }, APP.workedAgain);
        now.addEventListener("click", () => saveWorked(d, record, null, !!fromUrl));
        $("#worked-result").after(el("p", {}, now));
      }
    }

    if (record.teachBack && record.teachBack.correct) {
      const when = record.teachBack.firstTry ? APP.teachBackFirstTry : fill(APP.teachBackAfter, { n: record.teachBack.attempts });
      const p = $("#teachback-summary");
      p.textContent = fill(APP.teachBackDone, { when });
      p.hidden = false;
    }

    setTextSafe("#cause", causeText(d, record));
    // The end says again what was wrong with every device, so the reason is there too, not only the steps (v3.10)
    if (homeFinished && !sum.unchecked && record.outcome === "fixed") {
      setTextSafe("#not-safe", APP.notSafe + " " + APP.notSafeEnd);
      if (sum.flagged > 1) setTextSafe("#cause", fill(APP.causeWasAll, { list: h.devices.filter((x) => x.state === "attention").map((x) => displayName(x) + ": " + x.cause).join(" ") }));
    } else $("#cause").hidden = homeFinished && sum.flagged > 1 && !sum.unchecked;
    setTextSafe("#household-progress", fill(APP.householdChecked, { n: sum.fixed - sum.unchecked, total: sum.flagged, household: h.name }) + (sum.unchecked ? ". " + fill(sum.open ? APP.leftBoth : APP.leftCheck, { u: sum.unchecked, o: sum.open }) : failed ? ". " + fill(APP.leftFix, { o: sum.open }) : "")
      + (sum.expected && record.outcome === "fixed" ? ". " + fill(APP.leftExpected, { n: sum.expected }) : "") + (homeFinished && record.outcome !== "fixed" ? ". " + APP.nothingLeft : "")
      + (record.outcome !== "fixed" && stillOpen.length ? ". " + count(APP.alsoOpen, stillOpen.length, { name: displayName(stillOpen[0]) }) : ""));
    const bar = $("#household-bar");
    bar.max = sum.flagged;
    bar.value = sum.fixed - sum.unchecked;   // the bar counts what is done and checked
    if (asking) recheck.after($("#cause"), $("#household-progress"), bar);   // the question comes straight after the title (v3.5)

    const carried = fromUrl ? "#done=" + encodeURIComponent((record.steps || []).join(",")) : "";   // no storage: the ticks travel in the address
    const ul = $("#next");
    const allTicked = firstMissingStep(d, record.steps) < 0;
    APP.nextSteps[record.outcome === "expected" && allTicked ? "expectedDone" : asking ? "fixedAsk" : failed ? "fixedFailed" : record.outcome === "fixed" && record.worked === "later" ? "fixedLater" : record.outcome].forEach((s) => ul.appendChild(el("li", {}, icon("arrow-right"), el("span", {}, s))));
    // The record covers every flagged device, whatever was answered last
    const lines = homeRecord(h, devicesState);
    const written = longDate(lastDate(h, devicesState));
    setTextSafe("#record-date", fill(APP.recordDate, { date: written }));
    setTextSafe("#record-title", fill(APP.recordTitle, { household: h.name }));
    $("#record-list").replaceChildren(...lines.map((x) => el("li", {}, deviceTag(x.device, devicesState[x.device.id]), linesOf(x.line))));
    copyOnClick("#record-copy", "#record-copied", $("#record-list"), () => [fill(APP.recordFirst, { household: h.name, date: written })].concat(lines.map((x) => x.line)).join("\n"), APP.copyRecordDone, APP.copyRecordFailed);
    $("#back-network").href = "network.html?h=" + h.id;
    if (isOpen(d, record)) {                            // not finished: the way back to the steps comes first
      const back = $("#back-steps");
      back.href = "fix.html?id=" + d.id + (failed ? "&step=" + d.worked.no.step : "") + carried;
      back.hidden = false;
      $("#back-network").className = "button button-secondary";
    } else if (firstMissingStep(d, record.steps) >= 0 && record.outcome === "expected") {   // finishing is optional: a second button
      const back = $("#back-steps");
      back.href = "fix.html?id=" + d.id + carried;
      back.className = "button button-secondary";
      back.hidden = false;
      $("#back-network").after(back);
    }
    if (record.outcome === "expected" && allTicked) {   // an answer can always be changed, also from here
      const change = el("a", { class: "button button-secondary", id: "change-answer", href: "fix.html?id=" + d.id + carried }, APP.changeAnswer);
      $("#back-network").after(change);
    }
    const waiting = stillOpen.filter((x) => statusFromRecord(x, devicesState[x.id]) === "blocked");
    const nextDevice = stillOpen.find((x) => !waiting.includes(x));      // a device that waits for someone is not the next thing to fix
    if (waiting.length) ul.appendChild(el("li", { id: "waiting" }, icon("help"), el("span", {}, fill(APP.waitingDevice, { name: waiting.map(displayName).join(", ") }))));
    if (nextDevice) {
      const a = $("#next-device");
      a.href = "device.html?id=" + nextDevice.id;
      a.textContent = fill(APP.nextDevice, { name: displayName(nextDevice) });
      a.hidden = false;
      if (!isOpen(d, record)) {                        // this one is finished: the next device is the main way on
        a.className = "button button-primary";
        $("#back-network").className = "button button-secondary";
        $("#back-network").before(a);
      }
    }
    if (onlyChecksLeft) {
      const a = $("#next-device");
      a.href = "done.html?id=" + toCheck[0].id + "&check=1";
      a.textContent = fill(APP.checkDevice, { name: displayName(toCheck[0]) });
      a.hidden = false;
      $("#back-network").className = "button button-secondary";
    }
    if (asking) $("#next-device").hidden = true;       // one question first; "I can't check now" is the way past it (v3.3)
    // The main way on is in the panel, under what is left, so it is on the first screen. The other ways follow below.
    // When someone else has to help, passing on the message is the main thing to do, so the button follows the message
    const wayOn = record.outcome === "blocked" ? $("#ask-copy") : onlyChecksLeft ? $("#next-device") : homeFinished && $("#worked-again") ? $("#worked-again") : homeFinished && !asking ? $("#record-copy") : isOpen(d, record) ? $("#back-steps") : nextDevice ? $("#next-device") : $("#back-network");
    if (record.outcome === "blocked") $("#back-steps").className = "button button-secondary";
    if (failed) $("#back-steps").textContent = fill(APP.workedNoTitle, { n: requiredSteps(d).findIndex((s) => s.id === d.worked.no.step) + 1 });
    if (homeFinished) $("#back-network").className = "button button-secondary";
    if (asking) { document.querySelectorAll(".other-actions .button").forEach((b) => (b.className = "button button-secondary")); }   // the question is the next thing to do
    else {
      wayOn.className = "button button-primary";
      $("#main-action").append(wayOn);
      if (wayOn.id === "record-copy") $("#main-action").append($("#record-copied"));
    }
    if (record.outcome === "blocked") { $("#ask-text").after($("#main-action")); $("#main-action").append($("#ask-copied"), $("#ask-answered"), $("#back-steps")); }   // each answer beside its button (I-126)
    // Another device can be fixed while this one waits: its button stays in the panel too, not at the end of the page (I-114)
    if (nextDevice && isOpen(d, record)) {
      if (record.outcome === "blocked") panel.append(el("div", { class: "actions", id: "next-action" }, $("#next-device")));
      else $("#main-action").append($("#next-device"));
    }
    // On a phone the record waits in a fold while the question is open: there is one thing to do first (v3.0)
    if (PHONE && asking) {
      const rest = [...$("#record").children].filter((n) => n.id !== "record-title");
      $("#record").replaceChildren(foldTogether("record-fold", $("#record-title"), rest));
    }
    $("#main-action").hidden = asking;
    $("#to-record").hidden = asking || !homeFinished;   // at high zoom the record is several screens further down
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";   // the heading of the new result, not the place of the old one (v3.3)
    window.scrollTo(0, 0);
    $("#done-title").focus();               // screen readers announce the result
  }
}

// --- 5f. Which device could it be? For a message that names none (v3.7, v3.8) ----------------
// General advice for the person's own devices. It gives an order to work in and keeps what was done; it never says "found".
if (page === "which") {
  setTitle(WHICH.title);
  setTextSafe("#which-intro", WHICH.intro);
  setTextSafe("#which-real", WHICH.real);
  let state = loadState().which;                       // without storage the answers last as long as the page
  const form = $("#which-form");
  const result = $("#which-result");
  const save = () => { const s = loadState(); s.which = state; return saveState(s); };
  const statusOf = (k) => whichStatus(k, state.answers[k.id]);
  const statusText = (k) => fill(WHICH.status[statusOf(k)], { n: ((state.answers[k.id] || {}).steps || []).length, total: k.steps.length, step: k.covers + 1 });

  const leftSteps = (k) => k.steps.map((_, n) => n + 1).filter((n) => !((state.answers[k.id] || {}).steps || []).includes(n - 1));
  const leftWords = (k) => { const n = leftSteps(k); return (n.length > 1 ? "steps " + n.slice(0, -1).join(", ") + " and " : "step ") + n[n.length - 1]; };
  const stuckText = (k) => fill(WHICH.stuckText, { name: k.name, steps: leftSteps(k).map((n) => n + ". " + k.steps[n - 1]).join("\n") });

  const showForm = () => {
    result.hidden = true;
    form.hidden = false;
    const says = el("fieldset", { id: "says-group", class: "field" }, el("legend", {}, el("h2", { class: "h3" }, WHICH.saysQuestion)),
      el("div", { class: "choices" }, WHICH.says.map((o) => choice("radio", "says", "says-" + o.value, o.value, o.label))));
    const have = el("fieldset", { id: "have-group", class: "field", "aria-describedby": "have-hint" }, el("legend", {}, el("h2", { class: "h3" }, WHICH.haveQuestion)),
      el("p", { class: "hint", id: "have-hint" }, WHICH.haveHint),
      el("div", { class: "choices choices-2" }, WHICH.kinds.map((k) => choice("checkbox", "have", "have-" + k.id, k.id, k.name))));
    form.replaceChildren(says, have, el("div", { class: "actions" }, el("button", { class: "button button-primary", type: "submit" }, WHICH.button)));
    if (state.says) $("#says-" + state.says).checked = true;
    state.have.forEach((id) => ($("#have-" + id).checked = true));
    [says, have].forEach(trackChecked);
  };

  // One short reason on the first device: the order has to make sense where the person starts (v3.11)
  const firstReason = (k) => !k.smart ? WHICH.first.computer : WHICH.first[k.id] || (state.says === "smart" ? WHICH.first.smart : WHICH.first.none);
  const showList = (focus) => {
    form.hidden = true;
    result.hidden = false;
    const { list, left } = whichList(state.says, state.have);
    const names = (kinds) => kinds.map((k) => k.name.charAt(0).toLowerCase() + k.name.slice(1)).join("; ");
    const progress = el("p", { id: "which-progress", role: "status" });
    const all = el("p", { id: "which-all", hidden: true }, WHICH.allChecked);
    const record = el("ul", { class: "record-list", id: "which-record" });
    const lines = () => list.map((k) => {
      const a = state.answers[k.id] || {};
      return fill(WHICH.recordLines[statusOf(k)], { name: k.name, n: (a.steps || []).length, total: k.steps.length, step: k.covers + 1, left: leftWords(k), steps: a.stepsAt ? longDate(a.stepsAt) : "", date: a.at ? longDate(a.at) : "" });
    });
    const update = () => {
      const n = list.filter((k) => statusOf(k) === "yes").length;
      progress.textContent = fill(WHICH.progress, { n, total: list.length });
      all.hidden = n < list.length;
      record.replaceChildren(...lines().map((x) => el("li", {}, x)));
    };
    const startAt = list.find((k) => statusOf(k) !== "yes");      // one device open at a time keeps the page short
    const cards = list.map((k, i) => {
      const now = el("span", { class: "which-now", id: "now-" + k.id }, statusText(k));
      const hidden = el("span", { class: "visually-hidden" }, " " + k.name);
      const steps = el("fieldset", { class: "field", id: "steps-" + k.id }, el("legend", {}, WHICH.stepsTitle, hidden),
        el("div", { class: "choices" }, k.steps.map((s, n) => choice("checkbox", "step-" + k.id, "step-" + k.id + "-" + (n + 1), n, n + 1 + ". " + s))));
      // The question comes only when every step is ticked. It is saved with a button, because arrow keys pass over the answers
      const check = el("form", { class: "which-check", id: "check-" + k.id, novalidate: true }, el("fieldset", { class: "field" }, el("legend", {}, WHICH.checkTitle, hidden.cloneNode(true)), el("p", { id: "look-" + k.id }, k.check),
        el("div", { class: "choices" }, WHICH.worked.map((o) => choice("radio", "worked-" + k.id, "worked-" + k.id + "-" + o.value, o.value, o.label)))),
        el("button", { class: "button button-primary", type: "submit", id: "save-" + k.id }, WHICH.saveCheck));
      const say = el("p", { class: "which-again", id: "say-" + k.id, role: "status" });          // above the question: what to do now
      const saved = el("p", { class: "which-again", id: "saved-" + k.id, role: "status" });      // under the button: the check is saved
      const boxes = [...steps.querySelectorAll("input")];
      const again = el("strong", { class: "which-redo", id: "redo-" + k.id, hidden: true }, WHICH.again);   // on the step itself, not only above the list (v3.11)
      boxes[k.covers].nextElementSibling.append(" ", again);
      // A step that the person cannot do: a message for somebody who can (v3.12)
      const stuck = el("button", { class: "button button-secondary", type: "button", id: "stuck-" + k.id, "aria-controls": "help-" + k.id }, WHICH.stuckButton, hidden.cloneNode(true));
      const words = el("p", { class: "ask-text", id: "help-text-" + k.id });
      const help = el("section", { class: "message", id: "help-" + k.id, "aria-labelledby": "help-title-" + k.id }, el("h4", { id: "help-title-" + k.id }, WHICH.stuckTitle), el("p", { class: "hint" }, WHICH.stuckWho[k.id] || WHICH.stuckWho.other), words,
        el("button", { class: "button button-secondary", type: "button", id: "help-copy-" + k.id, "aria-describedby": "help-title-" + k.id }, APP.copyButton), el("p", { class: "hint", id: "help-copied-" + k.id, role: "status" }));
      const draw = () => {
        const a = state.answers[k.id] || { steps: [] };
        stuck.hidden = a.steps.length === k.steps.length;
        help.hidden = stuck.hidden || !a.stuck;
        stuck.setAttribute("aria-expanded", String(!help.hidden));
        stuck.firstChild.textContent = a.stuck ? WHICH.stuckOff : WHICH.stuckButton;
        words.textContent = stuckText(k);
        boxes.forEach((b, n) => (b.checked = a.steps.includes(n)));
        check.hidden = a.steps.length < k.steps.length;
        check.querySelector("input[value=" + (a.worked === "yes" ? "yes" : "later") + "]").checked = true;
        now.textContent = statusText(k);
        again.hidden = statusOf(k) !== "no";
        say.textContent = fill(WHICH.say[statusOf(k)] || "", { step: k.covers + 1 });
        saved.textContent = statusOf(k) === "yes" ? WHICH.saved : "";
        syncSteps();
        syncCheck();
      };
      const syncSteps = trackChecked(steps), syncCheck = trackChecked(check);
      const keep = (a) => {
        if (a.steps.length || a.worked || a.stuck) state.answers[k.id] = a; else delete state.answers[k.id];
        const ok = save();
        draw();
        update();
        return ok;
      };
      steps.addEventListener("change", () => {
        const was = state.answers[k.id] || {}, at = new Date().toISOString();
        const a = { steps: boxes.filter((b) => b.checked).map((b) => Number(b.value)), at };
        const stillFailed = was.worked === "no" && !a.steps.includes(k.covers);
        if (a.steps.length === k.steps.length) a.stepsAt = at; else if (was.stuck) a.stuck = true;
        if (stillFailed) { a.worked = "no"; a.at = was.at; }      // still to do again, and the day of the failed check stays (v3.10)
        keep(a);
      });
      stuck.addEventListener("click", () => {
        const a = Object.assign({ steps: [], at: new Date().toISOString() }, state.answers[k.id]);
        if (a.stuck) delete a.stuck; else a.stuck = true;
        keep(a);
      });
      check.addEventListener("submit", (e) => {
        e.preventDefault();
        const worked = new FormData(check).get("worked-" + k.id), a = Object.assign({}, state.answers[k.id]);
        if (worked === "later") { delete a.worked; a.at = a.stepsAt || a.at; } else Object.assign(a, { worked, at: new Date().toISOString() });
        if (worked === "no") a.steps = a.steps.filter((n) => n !== k.covers);       // the step that the check covers did not work
        const ok = keep(a);
        // Every answer gets a reply, and it says "saved" only when it was (v3.10)
        if (worked !== "no") saved.textContent = !ok ? WHICH.savedNowhere : worked === "later" ? WHICH.savedLater : WHICH.saved;
        if (worked === "no") boxes[k.covers].focus();
      });
      draw();
      return el("li", { class: "card", id: "kind-" + k.id }, el("details", { class: "details-plain", open: k === startAt }, el("summary", {}, el("h3", {}, icon(k.icon), i + 1 + ". " + k.name), now),
        i === 0 && list.length > 1 ? el("p", { class: "which-first", id: "which-first" }, firstReason(k)) : "", steps, el("p", { class: "hint" }, WHICH.stepsHint), say, el("div", { class: "which-stuck" }, stuck), help, check, saved));
    });
    const ask = el("p", { class: "ask-text", id: "which-ask-text" }, WHICH.ask);
    const change = el("button", { class: "button button-secondary", type: "button", id: "which-change" }, WHICH.change);
    change.addEventListener("click", () => { showForm(); $("#says-group input:checked").focus(); });
    result.replaceChildren(
      ...(list.length ? [el("h2", { id: "which-title", tabindex: "-1" }, WHICH.listTitle), el("p", { id: "which-why" }, WHICH.why[state.says])] : [el("h2", { id: "which-title", tabindex: "-1" }, WHICH.onlyLeft)]),
      list.length && left.length ? el("p", { id: "which-left" }, fill(WHICH.left, { list: names(left) })) : "",
      el("p", { class: "hint", id: "which-limit" }, WHICH.limit),
      el("div", { class: "actions" }, change),
      el("ol", { class: "which-list", id: "which-list", hidden: !list.length }, cards),
      el("section", { class: "message", id: "which-ask", "aria-labelledby": "which-ask-title" }, el("h2", { class: "h3", id: "which-ask-title" }, WHICH.askTitle), el("p", { class: "hint" }, WHICH.askHint), ask,
        el("button", { class: "button button-secondary", type: "button", id: "which-ask-copy", "aria-describedby": "which-ask-title" }, APP.copyButton), el("p", { class: "hint", id: "which-ask-copied", role: "status" })),
      el("section", { class: "card", id: "which-done", "aria-labelledby": "which-done-title", hidden: !list.length }, el("h2", { class: "h3", id: "which-done-title" }, WHICH.recordTitle), progress, all, record,
        el("button", { class: "button button-secondary", type: "button", id: "which-record-copy" }, APP.recordCopy), el("p", { class: "hint", id: "which-record-copied", role: "status" })),
      el("p", { class: "hint", id: "which-source" }, WHICH.source));
    update();
    list.forEach((k) => copyOnClick("#help-copy-" + k.id, "#help-copied-" + k.id, $("#help-text-" + k.id), () => stuckText(k)));
    copyOnClick("#which-ask-copy", "#which-ask-copied", ask, () => ask.textContent);
    copyOnClick("#which-record-copy", "#which-record-copied", record, () => [WHICH.recordFirst].concat(lines()).join("\n"), APP.copyRecordDone, APP.copyRecordFailed);
    if (focus) { window.scrollTo(0, 0); $("#which-title").focus(); }
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const errors = [];
    if (!data.get("says")) errors.push({ field: "says-group", text: WHICH.errorSays });
    if (!data.getAll("have").length) errors.push({ field: "have-group", text: WHICH.errorHave });
    showErrors(form, errors);
    if (errors.length) return;
    state = { says: data.get("says"), have: data.getAll("have"), answers: state.answers };
    save();
    showList(true);
  });
  if (state.says && state.have.length) showList(false); else showForm();
}

// After Back, some browsers show a frozen copy of the page. Load it again so the
// statuses are true and a finished check does not stay on screen. The fix form keeps its answers.
window.addEventListener("pageshow", (e) => { if (e.persisted && page !== "fix") location.reload(); });
// The same when another tab saves something: these two pages must not show an old status (I-57)
// Not inside a frame: the test page changes the same storage while it works.
if ((page === "network" || page === "done") && window.top === window) window.addEventListener("storage", (e) => {
  if (e.key && e.key !== STORE) return;
  const now = loadState().devices[params.get("id")];
  if (page === "done" && now && !now.outcome) return;   // the other tab is halfway: wait for its answer
  location.reload();
});

// --- Storage unavailable (F-16): say so on every page ---------------------------------
if (!STORAGE_OK && main) {
  main.prepend(el("div", { class: "notice notice-warn", id: "storage-notice", role: "status" }, icon("info"), el("p", {}, APP.storageNotice)));
}

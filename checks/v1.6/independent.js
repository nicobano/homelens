// Fourteen cases written from the requirements only, without the code,
// the pages or the other tests, before any was run: docs/iteration/independent-cases-plan.md.
// Usage: node independent.js [address]
const { B, launch, openQuestion, openFolds } = require("../lib.js");
(async () => {
  const b = await launch();
  const out = [];
  const T = async (id, fn, options) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, permissions: ["clipboard-read", "clipboard-write"] }, options));
    const p = await c.newPage();
    p.setDefaultTimeout(7000);
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("dialog", (d) => { errs.push("DIALOG " + d.message()); d.dismiss(); });
    let r;
    try {
      r = await fn(p, c);
    } catch (e) {
      r = [["could not run", false, e.message.split("\n")[0]]];
    }
    if (errs.length) r.push(["no page error", false, errs.join()]);
    const bad = r.filter((x) => !x[1]);
    out.push(id + " " + (bad.length ? "FAIL" : "PASS") + " (" + r.length + " checks)" + bad.map((x) => "\n   - " + x[0] + (x[2] ? ": " + x[2] : "")).join(""));
    await c.close();
  };
  const text = (p, s = "main") => p.evaluate((q) => (document.querySelector(q) || { innerText: "" }).innerText.replace(/\s+/g, " ").trim(), s);
  const go = (p, u) => p.goto(B + u);
  const save = async (p) => {
    await p.click("#fix-form button[type=submit]");
    await p.waitForURL(/done/);
    await p.waitForTimeout(100);
  };
  const answer = async (p, id, steps, outcome, more = {}) => {
    await go(p, "fix.html?id=" + id);
    for (const box of await p.$$("#steps input[type=checkbox]")) {
      const want = steps.includes((await box.getAttribute("id")).replace("step-", ""));
      if ((await box.isChecked()) !== want) await box.setChecked(want);
    }
    await p.check("#outcome-" + outcome);
    if (more.step && (await p.isVisible("#blocked-" + more.step))) await p.check("#blocked-" + more.step);
    if (more.reason) await p.check("#reason-" + more.reason);
    if (more.name !== undefined) { await openFolds(p); await p.fill("#device-name", more.name); }
    await save(p);
  };
  const openCount = async (p, h) => {
    await go(p, "network.html?h=" + h);
    const m = (await text(p)).match(/(\d+) of (\d+) devices? needs? attention/);
    return m ? Number(m[1]) : 0;
  };
  const claimsDone = (s) => /\bSteps done:|\bdone\. .{1,60} still needs? attention|No required step is left|\bis safe\b|all safe|nothing left|nothing is left/i.test(s.replace(/not that the device is safe/gi, ""));

  await T("NT-01", async (p) => {
    await answer(p, "cam1", ["s1", "s2"], "fixed");
    await go(p, "fix.html?id=cam1");
    await p.uncheck("#step-s2");
    const n = await openCount(p, "h1");
    await go(p, "done.html?id=cam1");
    await p.waitForTimeout(300);
    const r = await text(p);
    return [["list shows it open", n === 2, n + " open"], ["result does not say done", !/Steps done: |camera done\. /.test(r), p.url().replace(B, "") + " " + r.slice(0, 160)]];
  });
  await T("NT-02", async (p) => {
    await answer(p, "cam1", ["s1"], "expected");
    const r = await text(p);
    const n = await openCount(p, "h1");
    await go(p, "device.html?id=cam1");
    const d = await text(p);
    return [["result says the risk stays", /risk/i.test(r) && !claimsDone(r), r.slice(0, 200)], ["list open", n === 2, n + " open"], ["device page offers the steps", await p.isVisible("#fix-link"), d.slice(0, 160)]];
  });
  await T("NT-03", async (p) => {
    await answer(p, "cam1", ["s1", "s2"], "fixed", { name: "Ana hall" });
    await answer(p, "tv1", ["s1"], "fixed");
    await go(p, "index.html");
    await p.check("input[value=h2]");
    await p.click("#start-form button[type=submit]");
    await p.waitForURL(/network/, { timeout: 15000 });
    const list = await text(p);
    const n = await openCount(p, "h2");
    await go(p, "fix.html?id=spk2");
    const ticks = await p.$$eval("#steps input:checked", (x) => x.length);
    await answer(p, "spk2", ["s1"], "later");
    const rec = await text(p);
    const a = await openCount(p, "h1");
    return [["home B starts open", n === 2, n + " open"], ["no tick in B", ticks === 0], ["B names nothing of A", !/Ana hall|Hallway camera|Living room TV/.test(list + rec)], ["A is all kept or all cleared", a === 0 || a === 2, a + " open"]];
  });
  await T("NT-04", async (p) => {
    await answer(p, "cam1", ["s1", "s2"], "fixed");
    const r = await text(p);
    const n = await openCount(p, "h1");
    return [["result counts 1 of 2", /1 of 2/.test(r), r.slice(0, 160)], ["result names the open one", /TV/.test(r)], ["list counts 1", n === 1, n + " open"], ["no claim that the home is safe", !/home is safe|nothing left|nothing is left|all safe/i.test(r)]];
  });
  await T("NT-05", async (p) => {
    await answer(p, "spk2", [], "blocked", { step: "s2", reason: "router" });
    const one = await text(p, "#ask-text");
    await answer(p, "spk2", [], "blocked", { step: "s1", reason: "person" });
    const two = await text(p, "#ask-text");
    const all = await text(p, "#result");
    return [["first asks for the router step", /UPnP/.test(one), one], ["second does not", !/UPnP|sign in/.test(two), two], ["second asks for both app steps", /remote access/.test(two) && /password/.test(two), two], ["who can help changed", /that person|to the person who has the app/i.test(all) && !/number on your bill/i.test(all), all.slice(0, 200)]];
  });
  await T("NT-06", async (p) => {
    await answer(p, "cam1", [], "blocked", { step: "s1", reason: "person", name: "Hall cam" });
    const shown = await p.evaluate(() => document.querySelector("#ask-text").textContent);
    await p.click("#ask-copy");
    await p.waitForTimeout(150);
    const copied = await p.evaluate(() => navigator.clipboard.readText());
    return [["copied text is the message", copied.trim() === shown.trim(), copied], ["names the device", /Hall cam/.test(copied)], ["both app steps", /password/.test(copied) && /update/.test(copied), copied], ["no blanks", !/undefined|null|\{|</.test(copied), copied], ["no claim of done", !/\bfixed\b|\bis safe\b/i.test(copied)]];
  });
  await T("NT-07", async (p) => {
    await go(p, "fix.html?id=spk2");
    await p.check("#step-s3");
    await p.check("#outcome-fixed");
    await p.click("#fix-form button[type=submit]");
    await p.waitForTimeout(200);
    const e = await text(p, "#error-summary");
    await p.click("#error-summary a");
    const at = await p.evaluate(() => document.activeElement.id);
    await p.reload();
    const kept = await p.isChecked("#step-s3");
    await p.check("#step-s1");
    await p.check("#step-s2");
    if (!(await p.isChecked("#outcome-fixed"))) await p.check("#outcome-fixed");
    await save(p);
    const r = await text(p);
    return [["names steps 1 and 2, not 3", /1/.test(e) && /2/.test(e) && !/step 3|and 3/i.test(e), e], ["link lands on step 1", at === "step-s1", at], ["last tick kept", kept], ["saves with no old error", /Steps done/.test(r) && !(await p.$("#error-summary:visible"))]];
  });
  await T("NT-08", async (p) => {
    await go(p, "index.html?simulate=error");
    if (!(await p.isChecked("#simulate-error"))) { await p.evaluate(() => { document.querySelectorAll("#demo-fold, #demo-controls").forEach((x) => (x.open = true)); }); await p.check("#simulate-error"); }
    await p.check("input[value=h1]");
    await p.click("#start-form button[type=submit]");
    await p.waitForSelector("#scan-error:visible", { timeout: 15000 });
    const e = await text(p, "#scan-error");
    await go(p, "network.html?h=h1");
    const typed = await text(p);
    await go(p, "index.html");
    if (await p.isChecked("#simulate-error").catch(() => false)) { await p.evaluate(() => { document.querySelectorAll("#demo-fold, #demo-controls").forEach((x) => (x.open = true)); }); await p.uncheck("#simulate-error"); }
    await p.check("input[value=h1]");
    await p.click("#start-form button[type=submit]");
    await p.waitForURL(/network/, { timeout: 15000 });
    const l = await text(p);
    return [["says it did not finish, offers a retry", /could not finish/i.test(e) && /try again/i.test(e), e], ["never 'no problems'", !/no problems|nothing needs|0 of 9/i.test(e + typed), typed.slice(0, 200)], ["then the full list, highest risk first", /2 of 9/.test(l) && l.indexOf("Hallway camera") >= 0 && l.indexOf("Hallway camera") > 0 && !/could not finish/.test(l), l.slice(0, 200)]];
  });
  await T("NT-09", async (p) => {
    await go(p, "fix.html?id=cam1");
    await p.check("#outcome-later");
    await save(p);
    await p.click("#back-steps");
    await p.waitForURL(/fix/);
    await p.check("#step-s1");
    await p.check("#step-s2");
    await p.check("#outcome-fixed");
    await save(p);
    const seen = [];
    for (let i = 0; i < 3; i++) {
      await p.goBack();
      await p.waitForTimeout(400);
      if (/done/.test(p.url())) seen.push(await text(p, "#done-title"));
    }
    for (let i = 0; i < 3; i++) { await p.goForward(); await p.waitForTimeout(300); }
    seen.push(await text(p, "#done-title"));
    await p.reload();
    seen.push(await text(p, "#done-title"));
    const rec = await p.$$eval("#record-list li", (x) => x.map((n) => n.textContent)).catch(() => []);
    const n = await openCount(p, "h1");
    return [["every result page shows the latest answer", seen.length > 1 && seen.every((s) => /done/i.test(s)), seen.join(" | ")], ["the record lists it once", rec.filter((x) => /camera/i.test(x)).length === 1, rec.join(" | ")], ["list agrees", n === 1, n + " open"]];
  });
  await T("NT-10", async (p) => {
    await answer(p, "cam1", ["s1", "s2"], "fixed", { name: "Ana's cam" });
    const url = p.url();
    const c2 = await b.newContext({ viewport: { width: 1280, height: 900 } });
    const q = await c2.newPage();
    await q.goto(url);
    await q.waitForTimeout(300);
    const other = await text(q);
    const way = await q.$$eval("main a[href*=html], main button", (x) => x.filter((n) => n.offsetHeight).length);
    await c2.close();
    await p.reload();
    return [["address has no name", !/Ana/.test(decodeURIComponent(url)), url], ["the other browser shows no result", !/Steps done|\bdone\. .{1,60} still needs? attention|No required step is left|Ana/.test(other), other.slice(0, 160)], ["it offers a way on", way > 0], ["the first still shows it", /Ana/.test(await text(p))]];
  });
  await T("NT-11", async (p, c) => {
    await answer(p, "cam1", ["s1", "s2"], "fixed", { name: "Zoe-Secret" });
    await answer(p, "tv1", [], "later");
    await answer(p, "spk2", [], "blocked", { step: "s1", reason: "person" });
    const q = await c.newPage();
    await go(q, "fix.html?id=cam1");
    await go(p, "done.html?id=cam1");
    if (await p.$("#record-delete")) await p.click("#record-delete");
    else await p.click("#reset");
    await p.waitForTimeout(500);
    const seen = [];
    for (let i = 0; i < 8; i++) {
      const back = await p.goBack().catch(() => null);
      await p.waitForTimeout(250);
      if (!back && !/html/.test(p.url())) break;
      seen.push(await p.evaluate(() => document.body.innerText + [...document.querySelectorAll("input")].map((x) => x.value).join(" ")).catch(() => ""));
    }
    const left = seen.filter((s) => /Zoe-Secret|Steps done:|\bdone\. .{1,60} still needs? attention|No required step is left|Could you please/.test(s)).length;
    await q.bringToFront();
    const tab = await q.evaluate(() => [...document.querySelectorAll("#steps input")].length);
    if (tab) await q.click("label[for=step-s1]");
    await q.waitForTimeout(200);
    const store = await q.evaluate(() => JSON.stringify(localStorage));
    const a = await openCount(p, "h1"), z = await openCount(p, "h2");
    const list = await text(p);
    return [["no deleted answer with Back", left === 0, left + " pages"], ["the old tab brings nothing back", !/Zoe-Secret|"(later|blocked|fixed)"/.test(store), store.slice(0, 260)], ["both homes open again", a === 2 && z === 2, a + " and " + z], ["no old name", !/Zoe/.test(list)]];
  });
  await T("NT-12", async (p) => {
    const evil = '"><img src=x onerror=alert(1)><b>BOLD</b>';
    const hurt = () => p.evaluate(() => !!document.querySelector("main img[src=x]") || [...document.querySelectorAll("main b")].some((x) => /BOLD/.test(x.textContent)));
    const r = [];
    await go(p, "fix.html?id=cam1");
    await p.check("#outcome-later");
    await openFolds(p); await p.fill("#device-name", evil);
    await p.click("#fix-form button[type=submit]");
    await p.waitForTimeout(250);
    r.push(["name refused with a message, or cleaned", /fix/.test(p.url()) ? (await text(p, "#error-summary")).length > 20 : !(await hurt()), p.url()]);
    const x = encodeURIComponent(evil);
    for (const u of ["network.html?h=" + x, "device.html?id=" + x, "fix.html?id=" + x, "done.html?id=" + x + "#outcome=" + x + "&ref=" + x, "done.html?id=cam1#outcome=" + x + "&ref=" + x + "&reason=" + x + "&step=" + x]) {
      await go(p, u);
      await p.waitForTimeout(150);
      r.push(["address " + u.slice(0, 14), !(await hurt()) && (await text(p)).length > 30]);
    }
    await answer(p, "cam1", [], "blocked", { step: "s1", reason: "person" }).catch(() => answer(p, "cam1", [], "later"));
    await p.evaluate((v) => { const k = Object.keys(localStorage).find((y) => /homelens/.test(y)); const s = JSON.parse(localStorage[k]); s.devices.cam1.name = v; localStorage[k] = JSON.stringify(s); }, evil);
    for (const u of ["fix.html?id=cam1", "network.html?h=h1", "device.html?id=cam1", "done.html?id=cam1"]) {
      await go(p, u);
      await p.waitForTimeout(150);
      r.push(["saved name on " + u.slice(0, 10), !(await hurt())]);
    }
    await p.evaluate(() => { const k = Object.keys(localStorage).find((y) => /homelens/.test(y)); localStorage[k] = "{broken"; });
    await go(p, "index.html");
    await p.check("input[value=h1]");
    await p.click("#start-form button[type=submit]");
    await p.waitForURL(/network/, { timeout: 15000 });
    r.push(["damaged data: the check still works", /2 of 9/.test(await text(p))]);
    return r;
  });
  await T("NT-13", async (p) => {
    // The part a script can judge: focus after each action, names and states in words. Speech needs a person.
    const r = [];
    const focus = () => p.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return { id: a.id, tag: a.tagName, text: (a.innerText || "").slice(0, 60), ring: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 }; });
    const tabTo = async (test, max = 60) => { for (let i = 0; i < max; i++) { await p.keyboard.press("Tab"); if (await p.evaluate(test)) return true; } return false; };
    await go(p, "index.html");
    r.push(["reach the households", await tabTo(() => document.activeElement.name === "household")]);
    await p.keyboard.press("Space");
    r.push(["reach the button", await tabTo(() => document.activeElement.type === "submit")]);
    r.push(["visible focus", (await focus()).ring]);
    await p.keyboard.press("Enter");
    await p.waitForURL(/network/, { timeout: 15000 });
    await p.waitForTimeout(300);
    let f = await focus();
    // A new page: a screen reader reads its title first, so the title has to hold the result
    r.push(["the end of the check is announced", f.tag !== "BODY" || /\d+ (of \d+ )?devices? needs? attention/.test(await p.title()), await p.title()]);
    await go(p, "device.html?id=cam1");
    await openQuestion(p);
    for (const option of await p.$$eval("input[name=teachback]", (x) => x.map((n) => n.id))) {
      await go(p, "device.html?id=cam1");
      await openQuestion(p);
      await p.focus("#" + option);
      await p.keyboard.press("Space");
      await tabTo(() => document.activeElement.type === "submit", 4);
      await p.keyboard.press("Enter");
      await p.waitForTimeout(150);
      if (/not quite/i.test(await text(p, "#teachback-result"))) break;
      await p.evaluate(() => localStorage.clear());   // that was the right answer: forget it and try another
    }
    f = await focus();
    r.push(["hint shown and announced", /not quite/i.test(await text(p, "#teachback-result")) && !!(await p.$("#teachback-result[aria-live], #teachback-result[role=status]")), JSON.stringify(f)]);
    await go(p, "fix.html?id=cam1");
    await tabTo(() => document.activeElement.id === "step-s1");
    await p.keyboard.press("Space");
    await tabTo(() => document.activeElement.name === "outcome");
    await p.keyboard.press("Space");
    await p.evaluate(() => { const o = document.querySelector("#outcome-fixed"); if (!o.checked) o.click(); });
    await tabTo(() => document.activeElement.type === "submit");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(250);
    f = await focus();
    r.push(["focus on the error", f.id === "error-summary" || /problem|error/i.test(f.text), JSON.stringify(f)]);
    await tabTo(() => document.activeElement.closest("#error-summary a"), 3);
    await p.keyboard.press("Enter");
    f = await focus();
    r.push(["the link goes to the missing step", f.id === "step-s2", JSON.stringify(f)]);
    await p.keyboard.press("Space");
    await tabTo(() => document.activeElement.type === "submit");
    await p.keyboard.press("Enter");
    await p.waitForURL(/done/);
    await p.waitForTimeout(250);
    f = await focus();
    r.push(["focus on the result", f.id === "done-title", JSON.stringify(f)]);
    await go(p, "network.html?h=h1");
    const words = await p.$$eval("a[href*='device.html']", (x) => x.map((a) => (a.closest("li,article,.device") || a).innerText.replace(/\s+/g, " ")));
    r.push(["risk and status in words", words.length > 1 && words.slice(0, 2).every((w) => /(low|medium|high)/i.test(w) && /(attention|done|fixed)/i.test(w)), words.slice(0, 2).join(" | ")]);
    return r;
  });
  await T(
    "NT-14",
    async (p) => {
      const r = [];
      const wide = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      await go(p, "fix.html?id=cam1");
      const max = Number(await p.getAttribute("#device-name", "maxlength")) || 60;
      await openFolds(p); await p.fill("#device-name", "W".repeat(60)).catch(() => {});
      await p.check("#outcome-fixed");
      await p.click("#fix-form button[type=submit]");
      await p.waitForTimeout(250);
      const e = await text(p, "#error-summary");
      const typed = (await p.inputValue("#device-name")).length;
      r.push(["the limit is stated", /\d+ characters|\d+ letters|or fewer/i.test(e) || (typed < 60 && /\d+/.test(await text(p, "#device-name-hint"))), e + " / typed " + typed + " / max " + max]);
      r.push(["fix page with an error: no sideways scroll", (await wide()) <= 0, (await wide()) + " px"]);
      await answer(p, "cam1", [], "blocked", { step: "s1", reason: "person", name: "W".repeat(30) }).catch(() => answer(p, "cam1", [], "later", { name: "W".repeat(30) }));
      for (const u of ["done.html?id=cam1", "network.html?h=h1", "device.html?id=cam1", "fix.html?id=cam1"]) {
        await go(p, u);
        await p.waitForTimeout(150);
        const hidden = await p.evaluate(() => [...document.querySelectorAll("main .button, main .tag")].filter((n) => n.offsetHeight).filter((n) => { const q = n.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth + 1; }).map((n) => n.textContent.trim().slice(0, 30)));
        r.push([u + ": no sideways scroll, nothing cut", (await wide()) <= 0 && !hidden.length, (await wide()) + " px " + hidden]);
      }
      await answer(p, "cam1", [], "later", { name: "     " });
      const names = [await text(p, "#done-title")];
      for (const u of ["network.html?h=h1", "device.html?id=cam1"]) { await go(p, u); names.push(await text(p)); }
      r.push(["only spaces: the original name", names.every((n) => /Hallway camera/.test(n)), names.map((n) => n.slice(0, 50)).join(" | ")]);
      return r;
    },
    { viewport: { width: 320, height: 640 } },
  );
  console.log(out.join("\n"));
  await b.close();
})();

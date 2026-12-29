// The scripted cases of the portfolio (Appendix D). It prints what each page said, so a person can compare it with the expected result.
// Usage: node cases.js [address] [width] [height]
const { B, launch, openQuestion, openFolds } = require("../lib.js");
const W = Number(process.argv[3]) || 390,
  H = Number(process.argv[4]) || 844;
const out = [];
(async () => {
  const b = await launch({ ignoreDefaultArgs: ["--disable-back-forward-cache"] });
  const T = async (id, fn) => {
    const c = await b.newContext({ viewport: { width: W, height: H } });
    const p = await c.newPage();
    p.setDefaultTimeout(6000);
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    let r;
    try {
      r = await fn(p);
    } catch (e) {
      r = "THROW " + e.message.split("\n")[0];
    }
    out.push(id + " | " + r + (errs.length ? " PAGEERR " + errs : ""));
    await c.close();
  };
  const t = (p, s) => p.textContent(s).then((x) => x.replace(/\s+/g, " ").trim());
  const act = (p) => p.evaluate(() => document.activeElement.id || document.activeElement.tagName);
  const start = async (p, h) => {
    await p.goto(B + "index.html?fast=1");
    await p.check("#household-" + (h || "h1"));
    await p.click("#start-form button[type=submit]");
    await p.waitForURL(/network/);
  };
  const fix = async (p, id, ticks, o, name) => {
    await p.goto(B + "fix.html?id=" + id);
    for (const s of ticks) await p.check("#step-" + s);
    if (o) await p.check("#outcome-" + o);
    if (name) { await openFolds(p); await p.fill("#device-name", name); }
    await p.click("#fix-form button[type=submit]");
    await p.waitForTimeout(150);
  };
  const side = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await T("TC-01", async (p) => {
    await start(p);
    await p.click("a[href*=cam1]");
    await p.click("#fix-link");
    await p.check("#step-s1");
    await p.check("#step-s2");
    await p.check("#outcome-fixed");
    await p.click("#fix-form button[type=submit]");
    await p.waitForURL(/done/);
    return [await t(p, "#done-title"), await t(p, "#reference"), await t(p, "#household-progress"), await act(p)].join(" ; ");
  });
  await T("TC-02", async (p) => {
    await p.goto(B + "index.html");
    await p.click("#start-form button[type=submit]");
    return [await t(p, "#error-summary"), await act(p), (await p.title()).slice(0, 6)].join(" ; ");
  });
  await T("TC-03", async (p) => {
    await p.goto(B + "index.html?simulate=error&fast=1");
    await p.check("#household-h1");
    await p.click("#start-form button[type=submit]");
    await p.waitForSelector("#scan-error:not([hidden])");
    const said = [await t(p, "#scan-error"), "focus " + (await act(p))];
    await p.click("#scan-error button");
    await p.waitForURL(/network/);
    return said.concat("then " + (await t(p, "h1"))).join(" ; ");
  });
  await T("TC-04", async (p) => {
    await p.goto(B + "device.html?id=cam1");
    await openQuestion(p);
    await p.check("#tb-b");
    await p.click("#teachback-form button");
    return [(await t(p, "#teachback-result")).slice(0, 50), await p.isVisible("#fix-link")].join(" ; ");
  });
  await T("TC-05", async (p) => {
    await fix(p, "cam1", ["s1"], "fixed", "<b>x</b>");
    const s = await t(p, "#error-summary");
    await p.click("#error-summary a");
    return [s.slice(18, 130), "link focus " + (await act(p)), "bold " + (await p.$$("main b")).length].join(" ; ");
  });
  await T("TC-07", async (p) => {
    await fix(p, "cam1", ["s1", "s2"], "fixed");
    await p.waitForURL(/done/);
    await p.goBack({ waitUntil: "commit" }).catch(() => {});
    await p.waitForTimeout(400);
    return (
      (await p.evaluate(() => [...document.querySelectorAll("#fix-form input:checked")].map((i) => i.value).join())) +
      " ; " +
      (await t(p, "#steps-progress"))
    );
  });
  await T("TC-08", async (p) => {
    await fix(p, "tv1", [], "later");
    await p.waitForURL(/done/);
    const a = [await t(p, "#done-title"), await t(p, "#recheck")];
    await p.goto(B + "network.html?h=h1");
    a.push(await t(p, "#flagged a[href*=tv1] .tag"));
    return a.join(" ; ");
  });
  await T("TC-10", async (p) => {
    await p.goto(B + "device.html?id=nope");
    return (await t(p, "h1")) + " ; " + (await t(p, "main .button"));
  });
  await T("TC-11", async (p) => {
    await fix(p, "cam1", ["s1", "s2"], "fixed");
    await fix(p, "tv1", [], "expected");
    await p.goto(B + "network.html?h=h1");
    return [await t(p, "#attention-count"), await t(p, "#all-resolved h2")].join(" ; ");
  });
  await T("TC-12", async (p) => {
    await start(p, "h3");
    return t(p, "#all-clear");
  });
  await T("TC-13", async (p) => {
    const r = [];
    for (const u of ["index.html", "network.html?h=h1", "device.html?id=cam1", "fix.html?id=cam1", "privacy.html"]) {
      await p.goto(B + u);
      r.push(await side(p));
    }
    await fix(p, "cam1", ["s1", "s2"], "fixed", "W".repeat(30)); // the longest name that is allowed
    r.push(await side(p));
    for (const u of ["network.html?h=h1", "device.html?id=cam1"]) {
      await p.goto(B + u);
      r.push(await side(p));
    }
    return "pixels of sideways scroll: " + r.join();
  });
  await T("TC-14", async (p) => {
    await fix(p, "cam1", ["s1", "s2"], "fixed");
    await p.click("#reset");
    await p.waitForURL(/index/);
    await p.waitForTimeout(400);
    const n = await t(p, "#reset-notice p");
    await p.goto(B + "network.html?h=h1");
    return n + " ; " + (await t(p, "#attention-count"));
  });
  await T("TC-15", async (p) => {
    await fix(p, "cam1", ["s1"], "later");
    await p.goto(B + "network.html?h=h1");
    await p.click("a[href*=cam1]");
    await p.click("#fix-link");
    await p.waitForSelector("#step-s1");
    return "step 1 ticked " + (await p.isChecked("#step-s1")) + " ; " + (await t(p, "#steps-progress"));
  });
  await T("TC-16", async (p) => {
    const found = [];
    for (const u of ["index.html", "network.html?h=h1", "network.html?h=h2", "network.html?h=h3"].concat(
      ["cam1", "tv1", "spk2", "plg2"].flatMap((id) => ["device.html?id=" + id, "fix.html?id=" + id]),
    )) {
      await p.goto(B + u);
      const said = await p.evaluate(() => document.querySelector("main").textContent);
      found.push(...(said.match(/https?:\/\/\S+|\b(searched for|visited|watched|viewing history)\b[^.]*/gi) || []));
    }
    return "sites, searches or viewing history found: " + (found.join(" / ") || "none");
  });
  await T("TC-17", async (p) => {
    await start(p);
    await p.waitForTimeout(200);
    const s = await p.context().newCDPSession(p);
    const ev = (x) =>
      Promise.race([
        s.send("Runtime.evaluate", { expression: x, returnByValue: true }).then((r) => r.result.value),
        new Promise((r) => setTimeout(() => r("TIMEOUT"), 2500)),
      ]);
    await ev("history.back()");
    await p.waitForTimeout(900);
    return ev(
      'location.pathname + " ; scan panel " + (document.querySelector("#scan").hidden ? "hidden" : "STILL SHOWN") + " ; form " + (document.querySelector("#start-form").hidden ? "HIDDEN" : "shown")',
    );
  });
  await T("TC-18", async (p) => {
    await fix(p, "spk2", [], "expected");
    await p.waitForURL(/done/);
    const a = [await t(p, "#done-title"), await t(p, "#recheck"), "panel " + (await p.getAttribute("#result", "class"))];
    await fix(p, "plg2", [], "expected");
    await p.goto(B + "network.html?h=h2");
    a.push(
      await t(p, "#attention-count"),
      (await p.$("#all-resolved")) ? await p.getAttribute("#all-resolved", "class") : "no all-resolved panel",
    );
    return a.join(" ; ");
  });
  await T("TC-19", async (p) => {
    await p.goto(B + "fix.html?id=spk2");
    if (!(await p.$("#outcome-blocked")))
      return (
        "NO SUCH ANSWER: " + (await p.$$eval("#outcomes label", (l) => l.map((x) => x.textContent.slice(0, 30)).join(" / ")))
      );
    await p.check("#step-s1");
    await p.check("#outcome-blocked");
    await p.click("#fix-form button[type=submit]");
    const e = await t(p, "#error-summary");
    if (await p.$("#blocked-s2")) await p.check("#blocked-s2");
    await p.check("#reason-router");
    await p.click("#fix-form button[type=submit]");
    await p.waitForURL(/done/);
    return [e, await t(p, "#done-title"), await t(p, "#ask-text")].join(" ; ");
  });
  await T("TC-22", async (p) => {
    const SHORT = { s1: "remote access", s2: "UPnP", s3: "account password" };
    const bad = [];
    let n = 0;
    for (const [step, reasons] of [
      ["s1", ["person", "setting"]],
      ["s2", ["person", "router", "setting"]],
      ["s3", ["person", "setting"]],
    ])
      for (const r of reasons) {
        n++;
        await p.goto(B + "fix.html?id=spk2");
        if (!(await p.$("#outcome-blocked"))) return "NO SUCH ANSWER";
        await p.check("#outcome-blocked");
        if (await p.$("#blocked-" + step)) await p.check("#blocked-" + step);
        if (!(await p.isVisible("#reason-" + r))) {
          bad.push(step + r + " not offered");
          continue;
        }
        await p.check("#reason-" + r);
        await p.click("#fix-form button[type=submit]");
        await p.waitForURL(/done/);
        const m = await t(p, "#ask-text"),
          next = await t(p, "#recheck");
        const has = Object.keys(SHORT).filter((k) => m.includes(SHORT[k]));
        const who = step === "s2" && r !== "person" ? /broadband provider/ : r === "person" ? (step === "s2" ? /Send that person|to whoever looks after the router/ : /Send that person|to the person who has the app/) : /maker/;
        // The message holds the blocked step and nothing that the helper cannot do. Whoever has the speaker's app can do s1 and s3
        const able = r === "person" && step !== "s2" ? ["s1", "s3"] : [step];
        if (!has.includes(step) || has.some((k) => !able.includes(k)) || !who.test(next))
          bad.push(step + " " + r + " -> " + has.join("+") + (who.test(next) ? "" : " wrong helper"));
      }
    return n + " combinations, wrong " + bad.length + ": " + bad.join(" / ");
  });
  await T("TC-23", async (p) => {
    await fix(p, "spk2", [], "expected");
    await p.goto(B + "device.html?id=spk2");
    await p.waitForTimeout(100);
    return (
      "list says " +
      (await p.goto(B + "network.html?h=h2"), await t(p, "#attention-count")) +
      " ; device page: " +
      (await p.goto(B + "device.html?id=spk2"),
      await p.$$eval("#action a", (x) => x.map((a) => a.textContent.trim()).join(" / ")))
    );
  });
  await T("TC-24", async (p) => {
    await p.goto(B + "index.html");
    return /never asks for a password/.test(await p.evaluate(() => document.querySelector("main").textContent))
      ? "says how to tell"
      : "NO ADVICE ON FAKE MESSAGES";
  });
  await T("TC-25", async (p) => {
    await p.goto(B + "fix.html?id=cam1");
    await p.check("#step-s1");
    await p.goto(B + "network.html?h=h1");
    await p.goto(B + "fix.html?id=cam1");
    await p.waitForSelector("#step-s1");
    return "step 1 ticked " + (await p.isChecked("#step-s1"));
  });
  await T("TC-27", async (p) => {
    // a lodger: the landlord looks after the router
    await p.goto(B + "fix.html?id=spk2");
    if (!(await p.$("#outcome-blocked"))) return "NO SUCH ANSWER";
    await p.check("#step-s1");
    await p.check("#step-s3");
    await p.check("#outcome-blocked");
    const labels = await p.$$eval("#reasons .choice", (x) => x.filter((n) => n.offsetHeight).map((n) => n.textContent.trim()));
    await p.check("#reason-router");
    await p.click("#fix-form button[type=submit]");
    await p.waitForURL(/done/);
    const said = await t(p, "#recheck");
    return (/router/.test(labels[0]) && /landlord/.test(said) ? "names the person who looks after the router" : "SENDS A LODGER TO THE PROVIDER") + ": " + labels.join(" / ") + " ; " + said.slice(0, 170);
  });
  await T("TC-28", async (p) => {
    // a flatmate has the camera's app, and both steps are in it
    await p.goto(B + "fix.html?id=cam1");
    if (!(await p.$("#outcome-blocked"))) return "NO SUCH ANSWER";
    await p.check("#outcome-blocked");
    if (await p.$("#blocked-s1")) await p.check("#blocked-s1");
    await p.check("#reason-person");
    await p.click("#fix-form button[type=submit]");
    await p.waitForURL(/done/);
    const m = await t(p, "#ask-text");
    return (/password/.test(m) && /update/.test(m) ? "asks for both steps" : "ASKS FOR HALF THE JOB") + ": " + m;
  });
  await T("TC-31", async (p) => {
    // a step ticked by mistake and taken back, while the page asks what is stopping the user
    await p.goto(B + "fix.html?id=spk2");
    if (!(await p.$("#outcome-blocked"))) return "NO SUCH ANSWER";
    await p.check("#step-s1");
    await p.check("#outcome-blocked");
    await p.check("#step-s2");
    await p.uncheck("#step-s2");
    if (!(await p.$("#blocked-s2"))) return "this version asks for no step";
    const kept = await p.isChecked("#blocked-s3");
    return kept ? "KEEPS A STEP THE USER NEVER CHOSE: step 3" : "asks again which step";
  });
  await T("TC-29", async (p) => {
    // every start position of the question on the screen
    await p.goto(B + "device.html?id=cam1");
    await openQuestion(p);
    const y0 = await p.evaluate(() => document.querySelector("#teachback-form button").getBoundingClientRect().top + scrollY);
    let hidden = [];
    for (let at = 60; at < H - 60; at += 20) {
      await p.reload();
      await openQuestion(p);
      await p.check("#tb-b");
      await p.evaluate((y) => scrollTo(0, y), y0 - at);
      const seen = await p.evaluate(() => { const b = document.querySelector("#teachback-form button").getBoundingClientRect(); const bar = document.querySelector(".action-bar"); return b.bottom <= (bar && Math.abs(bar.getBoundingClientRect().bottom - innerHeight) < 2 ? bar.getBoundingClientRect().top : innerHeight); });
      if (!seen) continue;
      await p.evaluate(() => document.querySelector("#teachback-form button").click());
      await p.waitForTimeout(60);
      const ok = await p.evaluate(() => { const r = document.querySelector("#teachback-result").getBoundingClientRect(); const bar = document.querySelector(".action-bar"); return r.top + 24 <= (bar && Math.abs(bar.getBoundingClientRect().bottom - innerHeight) < 2 ? bar.getBoundingClientRect().top : innerHeight); });
      if (!ok) hidden.push(at);
    }
    return hidden.length ? "FEEDBACK HIDDEN with the button " + hidden.join(", ") + " px down the screen" : "feedback in view from every position";
  });
  await T("TC-30", async (p) => {
    await p.goto(B + "fix.html?id=cam1");
    if (!(await p.$("#outcome-blocked"))) return "NO SUCH ANSWER";
    const hidden = [];
    for (let at = 60; at < H - 60; at += 20) {
      // since v1.6 an unsaved answer comes back after a reload, so every try starts from a reset demo
      await p.evaluate(() => localStorage.clear());
      await p.reload();
      const seen = await p.evaluate((at) => {
        const n = document.querySelector("label[for=outcome-blocked]"), bar = document.querySelector(".action-bar");
        scrollTo(0, n.getBoundingClientRect().top + scrollY - at);
        return n.getBoundingClientRect().bottom <= (bar && Math.abs(bar.getBoundingClientRect().bottom - innerHeight) < 2 ? bar.getBoundingClientRect().top : innerHeight);
      }, at);
      if (!seen) continue;
      await p.evaluate(() => document.querySelector("#outcome-blocked").click());
      await p.waitForTimeout(40);
      const ok = await p.evaluate(() => {
        const g = [...document.querySelectorAll("#blocked-step-group, #reason-group")].find((n) => n.offsetHeight);
        const c = [...g.querySelectorAll(".choice")].find((n) => n.offsetHeight).getBoundingClientRect(), bar = document.querySelector(".action-bar");
        return c.top + 24 <= (bar && Math.abs(bar.getBoundingClientRect().bottom - innerHeight) < 2 ? bar.getBoundingClientRect().top : innerHeight);
      });
      if (!ok) hidden.push(at);
    }
    const ok = !hidden.length;
    return ok ? "next question in view" : "NEXT QUESTION OUT OF VIEW with the answer " + hidden[0] + " to " + hidden[hidden.length - 1] + " px down the screen";
  });
  await T("TC-01 order of devices", async (p) => {
    await p.goto(B + "network.html?h=h2");
    const a = await p.$$eval("#flagged a[href*=device]", (x) =>
      x.map((n) => n.textContent.replace(/\s+/g, " ").trim().slice(0, 90)),
    );
    await p.goto(B + "network.html?h=h1");
    return (
      a.join(" // ") +
      " ## " +
      (
        await p.$$eval("#flagged a[href*=device]", (x) => x.map((n) => n.textContent.replace(/\s+/g, " ").trim().slice(0, 90)))
      ).join(" // ")
    );
  });
  await T("TC-21", async (p) => {
    await fix(p, "tv1", [], "later");
    await p.waitForURL(/done/);
    return (
      "links to fix: " +
      (await p.$$eval("main a[href*=fix]", (x) => x.filter((a) => a.offsetHeight && a.href.includes("tv1")).length))
    );
  });
  await T("hand-written result link", async (p) => {
    await p.goto(B + "done.html?id=cam1&outcome=fixed&ref=HL-12345#outcome=fixed&ref=HL-12345&done=s1,s2");
    return t(p, "h1");
  });
  await T("layout", async (p) => {
    await p.goto(B + "device.html?id=cam1");
    return p.evaluate(() => {
      const y = (q) => {
        const n = document.querySelector(q);
        return n && n.offsetHeight ? Math.round(n.getBoundingClientRect().top + scrollY) : "none";
      };
      return (
        "fix button y " +
        y("#fix-link") +
        " ; shortcut y " +
        y("#fix-shortcut") +
        " ; logo link h " +
        document.querySelector(".site-name").getBoundingClientRect().height
      );
    });
  });
  await T("TC-09", async (p) => {
    await p.goto(B + "device.html?id=cam1");
    await openQuestion(p);
    await p.focus("#tb-a");
    await p.keyboard.press("Space");
    await p.keyboard.press("Tab");
    await p.keyboard.press("Enter");
    return (await act(p)) + " ; " + (await p.evaluate(() => getComputedStyle(document.activeElement).outline));
  });
  console.log("== " + B + " width " + W + "\n" + out.join("\n"));
  await b.close();
})();

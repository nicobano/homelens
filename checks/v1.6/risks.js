// Ten cases written from the risks before any was run (docs/iteration/risk-cases-plan.md).
// Usage: node risks.js [address]
const { B, launch, openFolds } = require("../lib.js");
(async () => {
  const b = await launch();
  const out = [];
  const T = async (id, fn, options) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 } }, options));
    const p = await c.newPage();
    p.setDefaultTimeout(6000);
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    let r;
    try {
      r = await fn(p, c);
    } catch (e) {
      r = "THROW " + e.message.split("\n")[0];
    }
    out.push(id + " | " + r + (errs.length ? " PAGEERR " + errs : ""));
    await c.close();
  };
  const t = (p, s) => p.textContent(s).then((x) => x.replace(/\s+/g, " ").trim());
  const save = async (p) => {
    await p.click("#fix-form button[type=submit]");
    await p.waitForURL(/done/);
  };
  const finish = async (p, id, steps) => {
    await p.goto(B + "fix.html?id=" + id);
    for (const s of steps) await p.check("#step-" + s);
    await p.check("#outcome-fixed");
    await save(p);
  };
  const open = async (p) => (await p.textContent("main")).match(/\d+ of \d+ devices? needs? attention/)[0];

  await T("TC-32", async (p) => {
    await finish(p, "cam1", ["s1", "s2"]);
    await p.goto(B + "network.html?h=h1");
    await p.click("text=Check again");
    await p.waitForURL(/network/, { timeout: 15000 });
    await p.waitForTimeout(200);
    return (await open(p)) + " ; " + (await t(p, "a.device[href*=cam1], .device:has(a[href*=cam1])"));
  });
  await T("TC-33", async (p) => {
    await finish(p, "cam1", ["s1", "s2"]);
    const ref = await t(p, "#reference");
    await p.goto(B + "fix.html?id=cam1");
    await p.uncheck("#step-s2");
    await p.check("#outcome-later");
    await save(p);
    const r = [await t(p, "#done-title"), (await t(p, "#reference")) === ref ? "same reference" : "NEW REFERENCE"];
    await p.goto(B + "network.html?h=h1");
    r.push(await open(p));
    await p.goto(B + "device.html?id=cam1");
    r.push((await p.isVisible("#fix-link")) ? "device page offers the steps" : "NO WAY TO THE STEPS");
    return r.join(" ; ");
  });
  await T("TC-34", async (p) => {
    const bad = [];
    let n = 0;
    for (const s of ["s1", "s2", "s3"])
      for (const r of ["person", "router", "setting"]) {
        await p.goto(B + "fix.html?id=spk2");
        if (!(await p.$("#outcome-blocked"))) return "NO SUCH ANSWER";
        await p.check("#outcome-blocked");
        if (await p.$("#blocked-" + s)) await p.check("#blocked-" + s);
        if (!(await p.isVisible("#reason-" + r))) continue;
        await p.check("#reason-" + r);
        await save(p);
        n++;
        const m = await t(p, "#ask-text");
        if (/\d\d:\d\d|\d+\.\d+\.\d+|log-in attempts|server|Tuesday|yesterday/i.test(m)) bad.push(s + r + ": " + m);
      }
    return n + " messages, with private details: " + bad.length + " " + bad.join(" / ");
  });
  await T("TC-35", async (p) => {
    const r = [];
    for (const [what, name] of [["right-to-left mark", "Cam\u202Eera"], ["zero-width space", "Cam\u200Bera"], ["emoji", "Cam 📷"]]) {
      await p.goto(B + "fix.html?id=cam1");
      await p.check("#outcome-later");
      await openFolds(p); await p.fill("#device-name", name);
      await p.click("#fix-form button[type=submit]");
      await p.waitForTimeout(150);
      r.push(what + ": " + (/done/.test(p.url()) ? "SAVED" : "refused, " + (await t(p, "#error-summary li, #error-summary a"))));
    }
    return r.join(" ; ");
  });
  await T("TC-36", async (p) => {
    await finish(p, "cam1", ["s1", "s2"]);
    await p.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => /homelens/.test(x));
      const s = JSON.parse(localStorage[k]);
      s.devices.cam1.name = '<img src=x onerror="window.hacked=1">';
      localStorage[k] = JSON.stringify(s);
    });
    const r = [];
    for (const u of ["network.html?h=h1", "device.html?id=cam1", "done.html?id=cam1", "fix.html?id=cam1"]) {
      await p.goto(B + u);
      await p.waitForTimeout(150);
      const x = await p.evaluate(() => (window.hacked ? "SCRIPT RAN" : document.querySelector("main img") ? "ELEMENT CREATED" : "ok"));
      r.push(x);
    }
    return r.join(", ");
  });
  await T(
    "TC-37",
    async (p) => {
      await finish(p, "cam1", ["s1", "s2"]);
      const r = [];
      for (const u of ["done.html?id=cam1", "network.html?h=h1"]) {
        await p.goto(B + u);
        r.push(
          await p.evaluate(() =>
            [...document.querySelectorAll(".result, .device .tag, .device")]
              .filter((n) => n.offsetHeight)
              .filter((n) => {
                const c = getComputedStyle(n);
                return !n.textContent.trim() || !(parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== "none");
              })
              .map((n) => "NO BORDER " + n.className)
              .join(", "),
          ),
        );
      }
      return r.filter(Boolean).join(" ; ") || "every status has words and a border";
    },
    { forcedColors: "active" },
  );
  await T("TC-38", async (p) => {
    await p.goto(B + "fix.html?id=cam1");
    await p.check("#outcome-later");
    await p.evaluate(() => {
      const f = document.querySelector("#fix-form button[type=submit]");
      f.click();
      f.click();
    });
    await p.waitForSelector("#reference:not(:empty)");
    await p.waitForTimeout(300);
    const ref = await t(p, "#reference");
    await p.goBack();
    const back = p.url().replace(B, "");
    await p.goto(B + "done.html?id=cam1");
    return ((await t(p, "#reference")) === ref ? "one reference" : "TWO REFERENCES") + " ; Back goes to " + back;
  });
  await T("TC-39", async (p) => {
    await p.goto(B + "index.html");
    await p.check("#household-h1");
    await p.click("#start-form button[type=submit]");
    await p.waitForTimeout(700);
    await p.click("#scan-cancel");
    await p.check("#household-h2");
    const visits = [];
    p.on("framenavigated", (f) => visits.push(f.url().replace(B, "")));
    await p.click("#start-form button[type=submit]");
    await p.waitForURL(/network/, { timeout: 15000 });
    await p.waitForTimeout(3000);
    return visits.join(", ");
  });
  await T("TC-40", async (p) => {
    const long = [];
    let n = 0;
    for (const id of ["cam1", "tv1", "spk2", "plg2"])
      for (const u of ["device", "fix"]) {
        await p.goto(B + u + ".html?id=" + id);
        const parts = await p.evaluate(() =>
          [...document.querySelectorAll("main p, main li, main label, main dd, main td, main legend")]
            .filter((x) => x.offsetHeight || x.closest("details"))
            .filter((x) => !x.querySelector("p, li"))
            .map((x) => x.textContent.replace(/\s+/g, " ").trim()),
        );
        for (const s of new Set(parts.join(" ¶ ").split(/(?<=[.?!:])\s|¶/).map((x) => x.trim()).filter(Boolean))) {
          n++;
          const words = s.split(" ").filter((w) => /\w/.test(w)).length;
          if (words > 20 && !long.some((x) => x.endsWith(s))) long.push(words + " " + s);
        }
      }
    return n + " sentences, over 20 words: " + long.length + (long.length ? "\n    " + long.join("\n    ") : "");
  });
  await T(
    "TC-41",
    async (p) => {
      const r = [];
      for (const u of ["index.html", "device.html?id=cam1", "fix.html?id=spk2", "done.html?id=cam1"]) {
        if (/done/.test(u)) await finish(p, "cam1", ["s1", "s2"]);
        await p.goto(B + u);
        r.push(
          await p.evaluate(() => {
            const bar = document.querySelector(".action-bar");
            const fixed = bar && ["sticky", "fixed"].includes(getComputedStyle(bar).position) ? bar.offsetHeight / innerHeight : 0;
            const side = document.documentElement.scrollWidth - document.documentElement.clientWidth;
            return (fixed > 1 / 3 ? "BAR " : "bar ") + Math.round(fixed * 100) + "%" + (side > 0 ? " SIDEWAYS " + side : "");
          }),
        );
      }
      return r.join(", ");
    },
    { viewport: { width: 320, height: 256 } },
  );
  console.log("== " + B + "\n" + out.join("\n"));
  await b.close();
})();

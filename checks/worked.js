// "Did it work?" sweep (v3.0). For every flagged device and every answer, with and without storage:
// Each is run twice: saved as "I've done the steps" and as "I expected this", which must not skip the question (v3.5)
// W1 only "no" keeps the device open; W2 "later" is never called checked; W3 "no" takes back exactly one tick, the right one;
// W4 the list, the result and the record say the same; W6 the page of the device agrees too; W5 after "no", doing the step again and seeing it work closes the device
const { B, launch } = require("./lib.js");
(async () => {
  const b = await launch();
  let n = 0;
  const bad = [];
  for (const blocked of [false, true]) for (const w of [390, 1280]) for (const via of ["fixed", "expected"]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 } });
    if (blocked) await c.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }));
    const p = await c.newPage();
    p.on("pageerror", (e) => bad.push("page error " + e.message));
    await p.goto(B + "index.html");
    const all = await p.evaluate(() => HOUSEHOLDS.flatMap((h) => h.devices.filter((d) => d.steps).map((d) => ({ h: h.id, id: d.id, name: d.name, steps: d.steps.filter((s) => s.required).map((s) => s.id), back: d.worked.no.step }))));
    const doSteps = async (d) => {
      await p.goto(B + "fix.html?fast=1&id=" + d.id);
      for (const s of d.steps) await p.check("#step-" + s);
      await p.check("#outcome-" + via);
      await p.click("#fix-form button[type=submit]");
      await p.waitForURL(/done/);
    };
    const answer = async (a) => { await p.check("#worked-" + a); await Promise.all([p.waitForNavigation({ waitUntil: "load" }).catch(() => {}), p.click("#worked-form button")]); await p.waitForTimeout(1400); };
    for (const d of all) for (const a of ["yes", "no", "later", "no+yes"]) {
      n++;
      const label = `${d.id} ${a} ${via} ${w}${blocked ? " no storage" : ""}: `;
      try {
        if (!blocked) await p.evaluate(() => localStorage.clear());
        await doSteps(d);
        for (const [i, x] of a.split("+").entries()) { if (i) await doSteps(d); await answer(x); }
        const last = a.split("+").pop();
        const title = await p.textContent("#done-title"), line = await p.evaluate((name) => [...document.querySelectorAll("#record-list li")].map((x) => x.textContent).find((x) => x.includes(name)), d.name);
        if ((last === "no") !== /Not fixed yet/.test(title)) bad.push(label + "W1 title " + title);
        if (last === "later" && !/not checked/.test(title)) bad.push(label + "W2 title " + title);
        if (!({ yes: /Checked by you: /, no: /did not work/, later: /Not checked yet/ })[last].test(line)) bad.push(label + "W4 record " + line);
        if (/Not done:/.test(line) !== (last === "no")) bad.push(label + "W3 record " + line);
        if (!blocked) {
          await p.goto(B + "network.html?h=" + d.h);
          const open = await p.locator(`#still-open a[href*=${d.id}]`).count();
          if (!!open !== (last === "no")) bad.push(label + "W1 list");
          if (last === "later" && !/not checked/.test(await p.textContent(`#to-check a[href*=${d.id}]`))) bad.push(label + "W2 list");
          await p.goto(B + "device.html?id=" + d.id);
          const own = await p.textContent("#action");
          if (last === "later" ? !/not checked/.test(own) : last === "yes" ? !/Done and checked/.test(own) : !/See how to fix it/.test(own)) bad.push(label + "W6 device page " + own.trim().slice(0, 60));
          await p.goto(B + "fix.html?id=" + d.id);
          const off = await p.$$eval("#steps input", (x) => x.filter((i) => !i.checked).map((i) => i.value));
          if (off.join() !== (last === "no" ? d.back : "")) bad.push(label + "W3 ticks " + off);
        }
      } catch (e) { bad.push(label + "THROW " + e.message.split("\n")[0]); }
    }
    await c.close();
  }
  console.log(n, "combinations,", bad.length, "with a fault\n" + bad.join("\n"));
  await b.close();
})();

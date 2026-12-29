// Combination sweep, written before running it. Rules checked on every combination:
// R1 list, device page and result page agree on whether the device is still open
// R2 if a step is missing, no page says every step is done; if none is missing, no page says a step is not done
// R3 the result page count of devices with steps done equals the list's "Steps done" tags
// R4 ticks come back on the fix page
// R5 (added 23 Dec after a reviewer found the gap) the result of a step that cannot be done names every step that is left
// R6 (added 23 Dec after a reviewer found the gap) the progress line ticks Act only when no step is missing, on every page that shows it
// R7 (added 23 Dec after a simulated walkthrough) the message to the person who has the app or the login holds every step left that they can do
// A: right after saving. B: after saving, one step is ticked or unticked and nothing is saved again. C: storage blocked.
const { B, launch } = require("./lib.js");
const only = process.argv[3]; // optional: cam1, tv1, spk2 or plg2
const DEV = {
  cam1: ["h1", ["s5", "s1", "s2"], "High"],
  tv1: ["h1", ["s1"], "Low"],
  spk2: ["h2", ["s1", "s2", "s3"], "High"],
  plg2: ["h2", ["s1", "s2"], "Medium"],
};
const subs = (a) => a.reduce((r, x) => r.concat(r.map((s) => [...s, x])), [[]]);
(async () => {
  const b = await launch();
  const res = { A: [0, []], B: [0, []], C: [0, []] };
  const run = async (id, blocked) => {
    const [h, steps] = DEV[id];
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
    if (blocked)
      await c.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new Error("blocked");
          },
        }),
      );
    const p = await c.newPage();
    p.setDefaultTimeout(4000);
    const txt = (s) =>
      p.evaluate(
        (s) =>
          [...document.querySelectorAll(s)]
            .filter((n) => n.offsetParent)
            .map((n) => n.textContent)
            .join(" ")
            .replace(/\s+/g, " "),
        s,
      );
    const answer = async (t, o) => {
      await p.goto(B + "fix.html?fast=1&id=" + id);
      for (const s of steps) if ((await p.isChecked("#step-" + s)) !== t.includes(s)) await p.click("#step-" + s);
      await p.check("#outcome-" + o[0]);
      if (o[0] === "blocked") {
        if (await p.isVisible("#blocked-" + o[1])) await p.check("#blocked-" + o[1]);
        await p.check("#reason-" + o[2]);
      }
      await p.click("#fix-form button[type=submit]");
      await p.waitForURL(/done/);
    };
    const claims = (x) => ({
      all: /every step|Steps done:|\bdone\. .{1,60} still needs? attention|No required step is left|ticked every/i.test(x) && !/until every step/i.test(x),
      missing: /not done|Not fixed yet|steps left/i.test(x),
    });
    const check = async (kind, label, ticks) => {
      const missing = steps.some((s) => !ticks.includes(s)),
        bad = [];
      // The record at the end names every device of the home, so only this device's line counts here
      const [done, line] = await p.evaluate((id) => {
        const name = HOUSEHOLDS.flatMap((h) => h.devices).find((x) => x.id === id).name;
        const copy = document.querySelector("main").cloneNode(true);
        let own = "";
        copy.querySelectorAll("#record-list li").forEach((li) => (li.textContent.includes(name) ? (own = li.textContent) : li.remove()));
        return [copy.textContent.replace(/\s+/g, " ").trim(), own];
      }, id);
      if (line && /Not done/.test(line) !== missing) bad.push("R8 record: " + line.slice(0, 80));
      const
        back =
          (await p.isVisible("#back-steps")) &&
          (await p.evaluate(() => {
            // the way back is offered first, or right after "Copy the message" when someone else has to help
            const x = document.querySelector("#back-steps");
            const asksForHelp = !!document.querySelector("#ask") && !document.querySelector("#ask").hidden;
            return asksForHelp || !!x.closest("#main-action") || (!document.querySelector("#main-action") && /button-primary/.test(x.className));
          }));
      const n = +(done.match(/Done and checked: (\d)/) || [])[1] + +(done.match(/Still to check: (\d+)/) || [0, 0])[1];   // done = checked + still to check
      const url = p.url();
      const act = () => p.$$eval(".progress li:nth-child(3).is-done", (x) => x.length > 0);
      if ((await act()) === missing) bad.push("R6 result page: Act " + (missing ? "ticked with a step missing" : "not ticked"));
      if (missing && claims(done).all) bad.push("R2 result says all done");
      if (!missing && claims(done).missing)
        bad.push("R2 result says not done: " + (done.match(/[^.]*(not done|Not fixed yet)[^.]*/) || [""])[0].slice(0, 80));
      if (/needs someone's help|you could not find/.test(done)) {
        const sh = await p.evaluate(
          ([id, l]) =>
            HOUSEHOLDS.flatMap((h) => h.devices)
              .find((d) => d.id === id)
              .steps.filter((s) => l.includes(s.id))
              .map((s) => s.short),
          [id, steps.filter((s) => !ticks.includes(s))],
        );
        const miss = sh.filter((x) => !done.toLowerCase().includes(x.toLowerCase()));
        if (miss.length) bad.push("R5 not named: " + miss.join(" + "));
        if (kind === "A" && / person /.test(label + " ")) {
          const step = label.match(/blocked (s\d)/)[1];
          const lost = await p.evaluate(
            ([id, step, l]) => {
              const all = HOUSEHOLDS.flatMap((h) => h.devices).find((d) => d.id === id).steps;
              const at = !!all.find((s) => s.id === step).router;
              return all.filter((s) => l.includes(s.id) && !!s.router === at && !document.querySelector("#ask-text").textContent.toLowerCase().includes(s.short.toLowerCase())).map((s) => s.id);
            },
            [id, step, steps.filter((s) => !ticks.includes(s))],
          );
          if (lost.length) bad.push("R7 not asked for: " + lost.join(" + "));
        }
      }
      if (kind !== "C") {
        await p.goto(B + "network.html?h=" + h);
        const open = await p.evaluate((id) => !!document.querySelector("#still-open a[href*=" + id + "]"), id),
          tag = await txt(`#flagged a[href*=${id}] .tag`),
          tags = await p.$$eval("#flagged .tag-fixed", (x) => x.length);
        const all = await p.$$eval("#flagged .tag", (x) => x.filter((n) => /steps done/i.test(n.textContent)).length);
        await p.goto(B + "device.html?id=" + id);
        const fix = await p.isVisible("#fix-link").catch(() => false);
        if (!fix && (await act()) === missing)
          bad.push("R6 device page: Act " + (missing ? "ticked with a step missing" : "not ticked"));
        if (open !== fix) bad.push("R1 list open " + open + " device page " + fix);
        if (open !== back) bad.push("R1 list open " + open + " result way back " + back);
        if (missing && claims(tag).all) bad.push("R2 tag " + tag);
        if (!missing && claims(tag).missing) bad.push("R2 tag " + tag);
        if (n !== all) bad.push("R3 result " + n + " list " + all);
        await p.goto(B + "fix.html?id=" + id);
        for (const s of steps) if ((await p.isChecked("#step-" + s)) !== ticks.includes(s)) bad.push("R4 " + s);
      }
      res[kind][0]++;
      if (bad.length) res[kind][1].push(label + ": " + bad.join("; "));
      return url;
    };
    for (const t of subs(steps)) {
      const left = steps.filter((s) => !t.includes(s));
      const outs = [
        ...(left.length ? [["later"]] : []),
        ["expected"], // 'later' with nothing left is refused by the form (T-55)
        ...(left.length
          ? left.flatMap((s) =>
              (blocked ? ["person"] : ["person", "setting", ...(id === "spk2" && s === "s2" ? ["router"] : [])]).map((r) => [
                "blocked",
                s,
                r,
              ]),
            )
          : [["fixed"]]),
      ];
      for (const o of outs) {
        const lab = `${id} [${t}] ${o.join(" ")}`;
        try {
          await answer(t, o);
          const url = await check(blocked ? "C" : "A", lab, t);
          if (!blocked && o[2] !== "setting")
            for (const s of steps) {
              await answer(t, o);
              await p.goto(B + "fix.html?id=" + id);
              await p.click("#step-" + s);
              const nt = t.includes(s) ? t.filter((x) => x !== s) : [...t, s];
              await p.goto(url);
              await p.waitForTimeout(60);
              if (!/done/.test(p.url())) {
                res.B[0]++;
                for (const x of steps)
                  if ((await p.isChecked("#step-" + x)) !== nt.includes(x)) res.B[1].push(lab + " R4 after toggle " + s);
                continue;
              }
              await check("B", lab + " then toggle " + s, nt);
            }
        } catch (e) {
          res[blocked ? "C" : "A"][1].push(lab + " THROW " + e.message.split("\n")[0]);
        }
      }
    }
    await c.close();
  };
  const ids = only ? [only] : Object.keys(DEV);
  await Promise.all(ids.flatMap((d) => [run(d, false), run(d, true)]));
  for (const k in res) console.log(k, res[k][0], "combinations,", res[k][1].length, "with a fault\n  " + res[k][1].join("\n  "));
  await b.close();
})();

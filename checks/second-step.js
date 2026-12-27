// Every way to say "I can't" about more than one step: node second-step.js <address>
// Rules, written before the first run: every step that is left is named once (a message or "you may be able to do it");
// no message asks for a step that is done; app steps and router steps never share a message.
const { B, launch, openFolds } = require("./lib.js");
const subs = (a) => a.reduce((r, x) => r.concat(r.map((s) => [...s, x])), [[]]);
(async () => {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(B + "index.html");
  const devices = await p.evaluate(() => HOUSEHOLDS.flatMap((h) => h.devices).filter((d) => d.state === "attention").map((d) => ({ id: d.id, steps: d.steps.filter((s) => s.required).map((s) => ({ id: s.id, short: s.short, router: !!s.router })) })));
  let runs = 0;
  const bad = [];
  for (const d of devices)
    for (const ticks of subs(d.steps.map((s) => s.id))) {
      const left = d.steps.filter((s) => !ticks.includes(s.id));
      for (const first of left)
        for (const reason of ["person", "setting", ...(first.router ? ["router"] : [])]) {
          const rest = left.filter((s) => s !== first && !(reason === "person" && s.router === first.router));
          for (const also of subs(rest.map((s) => s.id))) {
            runs++;
            const label = `${d.id} [${ticks}] ${first.id} ${reason} also [${also}]`;
            await p.evaluate(() => localStorage.clear());
            await p.goto(B + "fix.html?fast=1&id=" + d.id);
            for (const t of ticks) await p.check("#step-" + t);
            await p.check("#outcome-blocked");
            if (await p.isVisible("#blocked-" + first.id)) await p.check("#blocked-" + first.id);
            await p.check("#reason-" + reason);
            await openFolds(p);
            for (const s of rest) if (!(await p.isVisible("#also-" + s.id))) bad.push(label + ": not offered " + s.id);
            for (const s of also) await p.check("#also-" + s);
            await p.click("#fix-form button[type=submit]");
            await p.waitForURL(/done/);
            const texts = await p.$$eval("#ask-text, .ask-text, #others", (x) => x.map((n) => n.textContent.toLowerCase()));
            for (const s of d.steps) {
              const n = texts.filter((t) => t.includes(s.short.toLowerCase())).length;
              if (n !== (ticks.includes(s.id) ? 0 : 1)) bad.push(`${label}: ${s.id} named ${n} times`);
            }
            const asks = await p.$$eval("#ask-text, .ask-text", (x) => x.map((n) => n.textContent.toLowerCase()));
            for (const t of asks) {
              const places = new Set(d.steps.filter((s) => t.includes(s.short.toLowerCase())).map((s) => s.router));
              if (places.size > 1) bad.push(label + ": app and router steps in one message");
            }
          }
        }
    }
  console.log(`${runs} runs, ${bad.length} faults`);
  bad.forEach((x) => console.log(x));
  await b.close();
})();

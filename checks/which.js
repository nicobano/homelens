// which.html (v3.7, v3.8): every answer to the two questions, the page without storage, and the whole page with the keyboard only
const { B, launch } = require("./lib.js");
(async () => {
  const b = await launch();
  const bad = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  p.on("pageerror", (e) => bad.push("page error " + e.message));
  await p.goto(B + "which.html");
  // 1. The list never loses a device in silence, never adds one, and keeps computers out or last unless the message points to them
  const n = await p.evaluate(() => {
    let n = 0;
    const out = [], ids = WHICH.kinds.map((k) => k.id);
    for (const { value: says } of WHICH.says) for (let m = 1; m < 1 << ids.length; m++) {
      n++;
      const have = ids.filter((_, i) => m & (1 << i)), { list, left } = whichList(says, have), got = list.concat(left).map((k) => k.id);
      if (got.slice().sort().join() !== have.slice().sort().join()) out.push(says + " " + have + " lost or added");
      const at = list.findIndex((k) => k.id === "computer");
      if (says === "smart" && at >= 0) out.push(says + " computer on the list");
      if (says === "none" && at >= 0 && at !== list.length - 1) out.push(says + " computer not last");
      if (says === "computer" && at > 0) out.push(says + " computer not first");
    }
    return { n, out };
  });
  bad.push(...n.out);
  console.log(n.n, "combinations of the two questions");
  // 2. Without storage the page still works until it is closed
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }));
  const q = await c.newPage();
  q.on("pageerror", (e) => bad.push("no storage: page error " + e.message));
  await q.goto(B + "which.html");
  await q.check("#says-none");
  await q.check("#have-camera");
  await q.click("#which-form button[type=submit]");
  for (const n of [1, 2, 3]) await q.check("#step-camera-" + n);
  await q.check("#worked-camera-yes");
  await q.click("#save-camera");
  if ((await q.textContent("#which-progress")) !== "1 of 1 checked") bad.push("no storage: progress");
  if (!(await q.isVisible("#storage-notice"))) bad.push("no storage: no notice");
  // 3. Keyboard only
  for (const w of [390, 1280]) {
    const k = await (await b.newContext({ viewport: { width: w, height: 844 } })).newPage();
    await k.goto(B + "index.html");
    let stops = 0;
    const tabTo = async (id) => {
      for (let i = 0; i < 60; i++) {
        await k.keyboard.press("Tab");
        stops++;
        const [now, ring] = await k.evaluate(() => { const e = document.activeElement, on = (x) => { const s = getComputedStyle(x); return s.outlineStyle !== "none" || s.boxShadow !== "none"; }; return [e.id || (e.closest("li[id]") || {}).id + " " + e.tagName, on(e) || on(e.closest(".choice") || e)]; });
        if (!ring) bad.push(`keyboard ${w}: no ring on ${now}`);
        if (now === id) return;
      }
      throw new Error("keyboard " + w + ": " + id + " not reached");
    };
    try {
      await tabTo("no-device");
      await k.keyboard.press("Enter");
      await k.waitForURL(/which/);
      await tabTo("says-smart");
      await k.keyboard.press("ArrowDown"); await k.keyboard.press("ArrowDown");
      await tabTo("have-camera"); await k.keyboard.press("Space");
      await tabTo("have-tv"); await k.keyboard.press("Space");
      await k.keyboard.press("Enter");
      await k.waitForSelector("#which-title");
      for (const n of [1, 2, 3]) { await tabTo("step-camera-" + n); await k.keyboard.press("Space"); }
      await tabTo("worked-camera-later");
      await k.keyboard.press("ArrowDown"); await k.keyboard.press("ArrowDown");      // past "yes" to "no": nothing is saved on the way
      if ((await k.textContent("#which-progress")) !== "0 of 2 checked") bad.push(`keyboard ${w}: an arrow key saved an answer`);
      await tabTo("save-camera"); await k.keyboard.press("Enter");
      if ((await k.evaluate(() => document.activeElement.id)) !== "step-camera-2") bad.push(`keyboard ${w}: focus did not go to the step to do again`);
      await k.keyboard.press("Space");
      await tabTo("worked-camera-later");
      await k.keyboard.press("ArrowDown");
      await tabTo("save-camera"); await k.keyboard.press("Enter");
      await tabTo("kind-tv SUMMARY"); await k.keyboard.press("Enter");
      await tabTo("step-tv-1");
      await tabTo("which-ask-copy"); await k.keyboard.press("Enter");
      await tabTo("which-record-copy");
      if ((await k.textContent("#which-progress")) !== "1 of 2 checked") bad.push(`keyboard ${w}: progress ` + (await k.textContent("#which-progress")));
      console.log("keyboard", w, "finished,", stops, "stops");
    } catch (e) { bad.push(e.message.split("\n")[0]); }
  }
  console.log(bad.length, "faults\n" + bad.join("\n"));
  await b.close();
})();

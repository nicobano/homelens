// TC-26: correct a refused answer, then press Save once, by touch at real coordinates
const { B, launch, openFolds } = require("./lib.js");
(async () => {
  const b = await launch();
  for (const [w, h] of [
    [320, 640],
    [390, 844],
    [1280, 900],
    [1280, 650],
  ]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true });
    const g = await c.newPage();
    const u = B;
    let out = [];
    for (const id of ["cam1", "tv1", "spk2", "plg2"]) {
      await g.goto(u + "index.html");
      await g.evaluate(() => localStorage.clear());
      await g.goto(u + "fix.html?id=" + id);
      for (const s of await g.$$("#steps input[type=checkbox]")) await s.check({ force: true });
      await g.check("#outcome-fixed", { force: true });
      await openFolds(g); await g.fill("#device-name", "Cam <1>");
      await g.locator("main button[type=submit]").click();
      await g.waitForTimeout(80);
      await g.locator("#device-name").tap();
      await g.locator("#device-name").fill("My device");
      const btn = g.locator("main button[type=submit]");
      await btn.scrollIntoViewIfNeeded();
      await g.waitForTimeout(80);
      const r = await btn.boundingBox();
      await g.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      await g.waitForTimeout(350);
      out.push(id + (g.url().includes("done") ? " ok" : " LOST"));
    }
    console.log(w + "x" + h, out.join(", "));
    await c.close();
  }
  await b.close();
})();

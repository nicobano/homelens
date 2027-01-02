// keyboard journey, 200% text, no JS, file://, storage blocked, blocked-outcome states, axe, external requests
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { B, launch, openFolds } = require("./lib.js");
const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const FILES = pathToFileURL(path.join(__dirname, "..")).href + "/";
(async () => {
  const b = await launch({ args: ["--no-sandbox", "--allow-file-access-from-files"] });
  const log = (...a) => console.log(...a);
  const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const jobs = [];
  for (const [w, h] of [
    [320, 640],
    [360, 740],
    [390, 844],
    [768, 1024],
    [820, 1180],
    [1280, 900],
  ])
    jobs.push(
      (async () => {
        const c = await b.newContext({ viewport: { width: w, height: h }, bypassCSP: true });
        const p = await c.newPage();
        const ext = [];
        p.on("request", (r) => {
          if (!r.url().startsWith(B) && !r.url().startsWith("data:")) ext.push(r.url());
        });
        p.on("pageerror", (e) => log("PE", e.message));
        let n = 0,
          bad = [];
        const chk = async (l) => {
          n++;
          const o = await over(p);
          await p.evaluate(axe);
          const v = await p.evaluate(async () => (await axe.run()).violations.map((v) => v.id));
          await p.evaluate(() => {
            document.documentElement.style.fontSize = "200%";
          });
          await p.waitForTimeout(30);
          const o2 = await over(p);
          await p.evaluate(() => {
            document.documentElement.style.fontSize = "";
          });
          if (o > 0 || v.length || o2 > 0) bad.push([l, o, v, o2]);
        };
        const save = async (id, o, ticks, r, name) => {
          await p.goto(B + "fix.html?id=" + id);
          for (const s of ticks || []) await p.check("#step-" + s);
          await p.check("#outcome-" + o);
          if (r) {
            await p.check("#blocked-s2");
            await p.check("#reason-" + r);
          }
          if (name) { await openFolds(p); await p.fill("#device-name", name); }
          await p.click("#fix-form button[type=submit]");
          await p.waitForURL(/done/);
          await p.waitForTimeout(100);
        };
        await p.goto(B + "index.html?simulate=error");
        await chk("start");
        if (!(await p.locator("#other-homes").evaluate((x) => x.open))) await p.click("#other-homes > summary");
        await p.check("#household-h2");
        await p.click("#start-form button[type=submit]");
        await p.waitForSelector("#scan-error:not([hidden])");
        await chk("scanerr");
        for (const d of ["cam1", "tv1", "spk2", "plg2"]) {
          await p.goto(B + "device.html?id=" + d);
          await p.evaluate(() => document.querySelectorAll("details").forEach((x) => (x.open = true)));
          await chk("dev " + d);
          await p.goto(B + "fix.html?id=" + d);
          await p.check("#outcome-blocked");
          await p.click("#fix-form button[type=submit]");
          await chk("fixerr " + d);
          if (await p.isVisible("#blocked-steps")) await p.check("#blocked-s1");
          await chk("reasons " + d);
        }
        for (const r of ["person", "router", "setting"]) {
          await save("spk2", "blocked", ["s1"], r, "Kitchenloudspeakerwithlongname");
          await chk("blocked " + r);
          if (w == 390) log(r, "|", await p.textContent("#ask-text"));
        }
        await save("spk2", "expected", []);
        await chk("exp high");
        if (w == 390) log(await p.textContent("#recheck"));
        await save("tv1", "expected", []);
        await chk("exp low");
        if (w == 390) log(await p.textContent("#recheck"));
        await save("cam1", "expected", ["s5", "s1", "s2"]);
        await chk("exp ticked");
        if (w == 390) log(await p.textContent("#recheck"), "| back link", await p.isVisible("#back-steps"));
        await save("cam1", "fixed", ["s5", "s1", "s2"]);
        await chk("did it work?");
        await p.click("#worked-form button");
        await chk("did it work, no answer");
        for (const a of ["no", "later", "yes"]) {
          if (a !== "no") { if (a === "later") await save("cam1", "fixed", ["s1"]); else await p.click("#worked-again"); }
          await p.check("#worked-" + a);
          await p.click("#worked-form button");
          await p.waitForTimeout(1500);
          await chk("worked " + a);
        }
        await p.goto(B + "network.html?h=h1");
        await chk("list split");
        await save("tv1", "later", []).catch((e) => log("later", e.message.slice(0, 80)));
        await chk("later");
        await p.goto(B + "which.html");
        await chk("which");
        await p.click("#which-form button[type=submit]");
        await chk("which, error");
        await p.check("#says-none");
        for (const id of ["camera", "storage", "router", "tv", "computer"]) await p.check("#have-" + id);
        await p.click("#which-form button[type=submit]");
        await p.evaluate(() => document.querySelectorAll("#which-list details").forEach((x) => (x.open = true)));
        await chk("which, list");
        await p.click("#stuck-router");
        await chk("which, a step that cannot be done");
        const all = async (id) => { for (const n of [1, 2, 3]) await p.check("#step-" + id + "-" + n); };
        for (const id of ["camera", "router", "tv"]) await all(id);
        for (const [id, a] of [["camera", "yes"], ["router", "no"]]) { await p.check("#worked-" + id + "-" + a); await p.click("#save-" + id); }
        await chk("which, one checked, one failed, one to check");
        await p.click("#reset");
        await chk("which, the question before deleting");
        await p.click("#reset-no");
        await p.click("#which-change");
        await p.check("#says-smart");
        for (const id of ["camera", "storage", "router", "tv"]) await p.uncheck("#have-" + id);
        await p.click("#which-form button[type=submit]");
        await chk("which, nothing on the list");
        for (const u of ["network.html?h=h1", "network.html?h=h2", "network.html?h=h3", "privacy.html", "device.html?id=x"]) {
          await p.goto(B + u);
          await chk(u);
        }
        log(w, "states", n, "bad", JSON.stringify(bad), "external", ext.length);
        await c.close();
      })(),
    );
  // keyboard only
  for (const w of [390, 1280])
    jobs.push(
      (async () => {
        const p = await b.newPage({ viewport: { width: w, height: 844 } });
        await p.goto(B + "index.html?fast=1");
        let stops = 0,
          noring = 0;
        const tabTo = async (f) => {
          for (let i = 0; i < 60; i++) {
            await p.keyboard.press("Tab");
            stops++;
            const r = await p.evaluate(() => {
              const e = document.activeElement,
                s = getComputedStyle(e),
                l = getComputedStyle(e.closest(".choice") || e);
              return [
                e.id,
                e.name || "",
                e.className || "",
                (e.textContent || "").trim(),
                s.outlineStyle != "none" || s.boxShadow != "none" || l.outlineStyle != "none" || l.boxShadow != "none",
                e.getAttribute("href") || "",
              ];
            });
            if (!r[4]) noring++;
            if (f(r)) return;
          }
          throw Error("not reached " + f);
        };
        await tabTo((r) => r[3] == "See my devices");
        await p.keyboard.press("Enter");
        await p.waitForURL(/network/);
        await tabTo((r) => /cam1/.test(r[5]));
        await p.keyboard.press("Enter");
        await p.waitForURL(/device/);
        await tabTo((r) => r[0] == "fix-link");
        await p.keyboard.press("Enter");
        await p.waitForURL(/fix/);
        await tabTo((r) => r[0] == "outcome-fixed");
        await p.keyboard.press("ArrowDown");
        await tabTo((r) => r[1] == "blocked-step");
        await p.keyboard.press("Space");
        await tabTo((r) => r[1] == "reason");
        await p.keyboard.press("ArrowDown");
        await tabTo((r) => /Save my/.test(r[3]));
        await p.keyboard.press("Enter");
        await p.waitForURL(/done/);
        await p.waitForTimeout(150);
        log("keyboard", w, "stops", stops, "no ring", noring, await p.textContent("#ask-text"));
        await tabTo((r) => r[0] == "back-steps");
        await p.keyboard.press("Enter");
        await p.waitForURL(/fix/);
        await p.focus("#step-s5");
        await p.keyboard.press("Space");
        for (const x of ["step-s1", "step-s2"]) {
          await tabTo((r) => r[0] == x);
          await p.keyboard.press("Space");
        }
        await tabTo((r) => /Save my/.test(r[3]));
        await p.keyboard.press("Enter");
        await p.waitForURL(/done/);
        await tabTo((r) => r[1] == "worked");
        await p.keyboard.press("Space");
        await tabTo((r) => /Save what/.test(r[3]));
        await Promise.all([p.waitForNavigation(), p.keyboard.press("Enter")]);
        await p.waitForTimeout(200);
        log("keyboard", w, "end", await p.textContent("#done-title"));
        await p.close();
      })().catch((e) => log("KB FAIL", w, e.message.slice(0, 200))),
    );
  jobs.push(
    (async () => {
      const p = await b.newPage();
      await p.goto(FILES + "index.html?fast=1");
      await p.check("#household-h1");
      await p.click("#start-form button[type=submit]");
      await p.waitForURL(/network/);
      await p.goto(FILES + "fix.html?id=cam1");
      await p.check("#outcome-blocked");
      await p.check("#blocked-s1");
      await p.check("#reason-person");
      await p.click("#fix-form button[type=submit]");
      await p.waitForURL(/done/);
      log("file://", await p.textContent("#done-title"));
    })(),
  );
  jobs.push(
    (async () => {
      const c = await b.newContext();
      await c.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new Error("blocked");
          },
        });
      });
      const p = await c.newPage();
      await p.goto(B + "fix.html?id=spk2");
      await p.check("#outcome-blocked");
      await p.check("#blocked-s2");
      await p.check("#reason-router");
      await openFolds(p); await p.fill("#device-name", "Secret");
      await p.click("#fix-form button[type=submit]");
      await p.waitForURL(/done/);
      log("no storage", p.url().split("/").pop(), "|", await p.textContent("#done-title"), "|", await p.textContent("#ask-text"));
    })(),
  );
  jobs.push(
    (async () => {
      const c = await b.newContext({ javaScriptEnabled: false });
      const p = await c.newPage();
      await p.goto(B + "index.html");
      log("noJS", (await p.locator("noscript").first().textContent()).includes("needs JavaScript"));
    })(),
  );
  const r = await Promise.allSettled(jobs);
  r.forEach((x) => x.reason && log("ERR", x.reason.message.slice(0, 300)));
  await b.close();
})();

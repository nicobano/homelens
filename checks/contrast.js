// Measures the contrast of every visible text on 16 page states, and lists the lowest ratios.
// WCAG 2.2 AA asks for 4.5:1, or 3:1 for large text (24 px, or 18.66 px bold).
const { B, launch } = require("./lib.js");

function measure() {
  const rgb = (c) => c.match(/[\d.]+/g).map(Number);
  const light = ([r, g, b]) => {
    const f = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  };
  const behind = (n) => {
    for (let e = n; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length < 4 || c[3] === 1) return c;
    }
    return [255, 255, 255];
  };
  const found = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode.textContent.trim();
    const n = walk.currentNode.parentElement;
    if (!text || !n.offsetParent || n.closest("script, noscript, .visually-hidden, :disabled")) continue;
    const s = getComputedStyle(n);
    const a = light(rgb(s.color));
    const b = light(behind(n));
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    found.push({ ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), need: large ? 3 : 4.5, text: text.slice(0, 40) });
  }
  return found;
}

(async () => {
  const browser = await launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const all = [];
  const look = async (state) => {
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    all.push(...(await page.evaluate(measure)).map((x) => Object.assign(x, { state })));
  };
  const answer = async (id, steps, outcome) => {
    await page.goto(B + "fix.html?fast=1&id=" + id);
    for (const s of steps) await page.check("#step-" + s);
    await page.check("#outcome-" + outcome);
    if (outcome === "blocked") {
      await page.check("#blocked-s2");
      await page.check("#reason-person");
    }
    await page.click("#fix-form button[type=submit]");
    await page.waitForURL(/done/);
    await page.waitForTimeout(1500);
    await look("result, " + outcome);
  };
  for (const url of [
    "index.html",
    "network.html?h=h1",
    "network.html?h=h2",
    "network.html?h=h3",
    "device.html?id=cam1",
    "privacy.html",
  ]) {
    await page.goto(B + url);
    await look(url);
  }
  await page.goto(B + "which.html");
  await look("which.html");
  await page.check("#says-none");
  for (const id of ["camera", "router", "computer"]) await page.check("#have-" + id);
  await page.click("#which-form button[type=submit]");
  await look("which.html, list");
  await page.click("#stuck-camera");
  await look("which.html, a step that cannot be done");
  await page.click("#stuck-camera");
  for (const n of [1, 2, 3]) await page.check("#step-camera-" + n);
  await look("which.html, did it work?");
  await page.check("#worked-camera-no");
  await page.click("#save-camera");
  await look("which.html, did not work");
  await page.click("#reset");
  await look("the question before deleting");
  await page.click("#reset-no");
  await page.goto(B + "fix.html?id=cam1");
  await page.click("#fix-form button[type=submit]");
  await look("fix.html with an error");
  await answer("spk2", ["s1"], "blocked");
  await answer("tv1", [], "expected");
  await answer("cam1", ["s1"], "later");
  await answer("cam1", ["s5", "s1", "s2"], "fixed");
  for (const a of ["later", "no"]) {
    if (a === "no") await page.click("#worked-again");
    await page.check("#worked-" + a);
    await page.click("#worked-form button");
    await page.waitForTimeout(1500);
    await look("result, check answered: " + a);
  }
  await answer("cam1", ["s1"], "fixed");
  await page.check("#worked-yes");
  await page.click("#worked-form button");
  await page.waitForTimeout(1500);
  await look("result, check answered: yes");
  await page.goto(B + "network.html?h=h1");
  await look("list, all answered");
  await browser.close();

  const seen = new Set();
  const lowest = all
    .sort((a, b) => a.ratio - b.ratio)
    .filter((x) => !seen.has(x.ratio.toFixed(2)) && seen.add(x.ratio.toFixed(2)));
  console.log(all.length + " texts measured, " + all.filter((x) => x.ratio < x.need).length + " under the WCAG 2.2 AA limit");
  lowest.slice(0, 8).forEach((x) => console.log(x.ratio.toFixed(2) + ":1 (needs " + x.need + ") | " + x.state + " | " + x.text));
})();

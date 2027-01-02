// Measures what contrast.js leaves out: the size of every control, and the contrast of borders, icons and the focus ring.
// Limits: 24 by 24 pixels (WCAG 2.2, 2.5.8; links inside a sentence are exempt) and 3:1 (1.4.11).
const { B, launch } = require("./lib.js");

function measure() {
  const rgb = (v) => v.match(/[\d.]+/g).map(Number);
  const light = (c) => {
    const [r, g, b] = c.slice(0, 3).map((x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
  const behind = (n) => {
    for (let e = n; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length < 4 || c[3] === 1) return c;
    }
    return [255, 255, 255];
  };
  const sizes = [], edges = [], rings = [];
  document.querySelectorAll("a[href], button, input, select, summary, textarea").forEach((n) => {
    if (!n.offsetParent || n.disabled || n.closest(".visually-hidden, .skip-link")) return;
    const what = (n.id || n.textContent || n.name).trim().slice(0, 40);
    const s = getComputedStyle(n);
    // a control may be pressed through its label
    const box = [n, ...(n.labels || [])].map((x) => x.getBoundingClientRect());
    const w = Math.max(...box.map((b) => b.width)), h = Math.max(...box.map((b) => b.height));
    const inSentence = n.tagName === "A" && s.display === "inline" && n.parentElement.textContent.trim() !== n.textContent.trim();
    sizes.push({ v: Math.min(w, h), what, inSentence });
    const out = behind(n.parentElement);
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(n.tagName)) {
      const native = n.tagName === "INPUT" && /radio|checkbox/.test(n.type) && s.appearance !== "none";
      const own = behind(n);
      const border = parseFloat(s.borderTopWidth) ? ratio(rgb(s.borderTopColor), out) : 0;
      // a button that is only underlined text has no edge: contrast.js measures its text
      if (native || border || ratio(own, out) > 1.01) edges.push({ v: Math.max(border, ratio(own, out)), what, native });
    }
    n.focus();
    const f = getComputedStyle(n);
    const ring = f.outlineStyle !== "none" && parseFloat(f.outlineWidth) ? ratio(rgb(f.outlineColor), out) : 0;
    const inner = /rgb/.test(f.boxShadow) ? ratio(rgb(f.boxShadow.match(/rgba?\([^)]*\)/)[0]), out) : 0;
    rings.push({ v: Math.max(ring, inner), what });
  });
  return { sizes, edges, rings };
}

(async () => {
  const browser = await launch();
  const all = { sizes: [], edges: [], rings: [] };
  await Promise.all([360, 1280].map(async (width) => {
    const page = await (await browser.newContext({ viewport: { width, height: 844 } })).newPage();
    const look = async (state) => {
      await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
      await page.keyboard.press("Tab");   // the ring shows only to people who use the keyboard
      const m = await page.evaluate(measure);
      for (const k in all) all[k].push(...m[k].map((x) => Object.assign(x, { state: state + " @" + width })));
    };
    const answer = async (id, steps, outcome) => {
      await page.goto(B + "fix.html?fast=1&id=" + id);
      for (const s of steps) await page.check("#step-" + s);
      await page.check("#outcome-" + outcome);
      if (outcome === "blocked") { await page.check("#blocked-s2"); await page.check("#reason-person"); }
      await page.click("#fix-form button[type=submit]");
      await page.waitForURL(/done/);
      await page.waitForTimeout(1200);
      await look("result, " + outcome);
    };
    for (const u of ["index.html", "network.html?h=h1", "device.html?id=cam1", "fix.html?id=cam1", "privacy.html"]) { await page.goto(B + u); await look(u); }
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
    await page.goto(B + "fix.html?id=cam1");
    await page.click("#fix-form button[type=submit]");
    await look("fix.html with an error");
    await answer("spk2", ["s1"], "blocked");
    await answer("cam1", ["s5", "s1", "s2"], "fixed");
    await page.check("#worked-yes");
    await page.click("#worked-form button");
    await page.waitForTimeout(1200);
    await look("result, checked");
  }));
  await browser.close();
  const say = (name, list, need) => {
    const bad = list.filter((x) => x.v < need);
    console.log(name + ": " + list.length + " measured, " + bad.length + " under " + need + ", lowest " + Math.min(...list.map((x) => x.v)).toFixed(2));
    new Set(bad.map((x) => x.v.toFixed(2) + " | " + x.what + " | " + x.state)).forEach((x) => console.log("  " + x));
  };
  say("Size of controls, pixels", all.sizes.filter((x) => !x.inSentence), 24);
  console.log("Links inside a sentence, exempt: " + all.sizes.filter((x) => x.inSentence).length);
  say("Edge of controls, contrast", all.edges.filter((x) => !x.native), 3);
  console.log("Ticks and radios drawn by the browser: " + all.edges.filter((x) => x.native).length);
  say("Focus ring, contrast", all.rings, 3);
})();

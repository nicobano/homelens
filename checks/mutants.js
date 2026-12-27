// Plants one small fault at a time in app.js and runs tests.html, to see if the tests notice (mutation testing).
// Usage: node mutants.js [address] [how many] [seed] [pages open at once]
// The files on disk do not change: the browser is given the faulty copy.
const { B, launch } = require("./lib.js");
const HOW_MANY = Number(process.argv[3]) || 120;
const SEED = Number(process.argv[4]) || 1;
const AT_ONCE = Number(process.argv[5]) || 4;
const LIMIT_MS = 150000;

// Each fault turns one rule round. Only code is changed, never comments or text in quotes.
const FAULTS = [
  [/ === /g, " !== "],
  [/ !== /g, " === "],
  [/ && /g, " || "],
  [/ \|\| /g, " && "],
  [/ >= 0/g, " > 0"],
  [/ < 0/g, " <= 0"],
  [/ > 1/g, " > 2"],
  [/ < 2/g, " < 1"],
  [/\(!(?=[\w$])/g, "("],
  [/\btrue\b/g, "false"],
  [/\bfalse\b/g, "true"],
  [/ \+ 1\b/g, ""],
];
const quoted = (line, at) => (line.slice(0, at).match(/"/g) || []).length % 2 === 1;

function candidates(source) {
  const found = [];
  source.split("\n").forEach((line, n) => {
    const code = line.split(/\s\/\/ |^\/\//)[0];
    FAULTS.forEach(([rule, to]) => {
      for (const m of code.matchAll(rule)) {
        if (quoted(code, m.index)) continue;
        found.push({ n, at: m.index, from: m[0], to });
      }
    });
  });
  return found;
}
// The same seed gives the same faults, so a second run can be compared
function shuffled(list, seed) {
  let s = seed;
  const random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return list.map((x) => [random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

(async () => {
  const source = await (await fetch(B + "app.js")).text();
  const all = candidates(source);
  const chosen = shuffled(all, SEED).slice(0, HOW_MANY);
  const lines = source.split("\n");
  const browser = await launch();
  const missed = [];
  let caught = 0;
  const work = async () => {
    while (chosen.length) {
      const f = chosen.shift();
      const faulty = lines.slice();
      faulty[f.n] = lines[f.n].slice(0, f.at) + f.to + lines[f.n].slice(f.at + f.from.length);
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await page.route("**/app.js", (r) => r.fulfill({ contentType: "text/javascript", body: faulty.join("\n") }));
      await page.goto(B + "tests.html");
      await page.click("#run");
      const end = await page
        .waitForFunction(() => document.querySelector("#results .fail") || /\d+ tests/.test(document.querySelector("#summary").textContent), null, { timeout: LIMIT_MS, polling: 250 })
        .then(() => page.evaluate(() => (document.querySelector("#results .fail") || { textContent: "" }).textContent.slice(0, 70)))
        .catch(() => "stopped: too slow");
      if (end) caught++;
      else missed.push(f);
      console.log((end ? "caught" : "MISSED") + " | line " + (f.n + 1) + " | " + f.from.trim() + " -> " + (f.to.trim() || "nothing") + " | " + (end || lines[f.n].trim().slice(0, 150)));
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  await browser.close();
  console.log(caught + " of " + (caught + missed.length) + " faults caught, from " + all.length + " possible places");
})();

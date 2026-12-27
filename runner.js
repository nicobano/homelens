// ==========================================================================
// runner.js: a tiny test runner for M40707. You do not need to edit this file.
// It opens your app in a frame, does what a user would do, and checks the
// result. Your tests live in tests.js.
//
// Run it from a web address (VS Code Live Preview or GitHub Pages).
// Browsers block tests on a file you double-click, for security.
// ==========================================================================
const TESTS = [];
function test(name, fn) { TESTS.push({ name, fn }); }

const frame = document.getElementById("app");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function loaded() {
  return new Promise((resolve) => {
    const done = () => { frame.removeEventListener("load", done); setTimeout(resolve, 50); };
    frame.addEventListener("load", done);
  });
}

// What a test can do with the app
const app = {
  get doc() { return frame.contentDocument; },
  async open(page) { const l = loaded(); frame.src = page; await l; },
  find(sel) {
    const el = this.doc.querySelector(sel);
    if (!el) throw new Error("Could not find " + sel + " on " + this.page());
    return el;
  },
  all(sel) { return [...this.doc.querySelectorAll(sel)]; },
  text(sel) { return this.find(sel).textContent.trim(); },
  page() { return frame.contentWindow.location.pathname.split("/").pop() || "index.html"; },
  async click(sel) {
    const el = this.find(sel);
    const l = loaded();
    el.click();
    await Promise.race([l, wait(800)]);   // some clicks do not change page
  },
  async choose(sel) { this.find(sel).checked = true; },
  focused() { return this.doc.activeElement; },
  reset() {                                // forget saved actions between tests
    try { Object.keys(localStorage).filter((k) => k.startsWith("m40707-")).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
  },
};

// Checks
function expect(actual) {
  const fail = (msg) => { throw new Error(msg); };
  return {
    toBe: (exp) => actual === exp || fail("Expected “" + exp + "” but got “" + actual + "”"),
    toContain: (exp) => String(actual).includes(exp) || fail("Expected “" + actual + "” to contain “" + exp + "”"),
    toMatch: (re) => re.test(String(actual)) || fail("Expected “" + actual + "” to match " + re),
    toBeTrue: (why) => actual === true || fail(why || "Expected true"),
  };
}

// Run every test in order and show the results
async function run() {
  const list = document.getElementById("results");
  const summary = document.getElementById("summary");
  list.innerHTML = "";
  let pass = 0;
  for (const t of TESTS) {
    const li = document.createElement("li");
    li.textContent = t.name + " … running";
    list.appendChild(li);
    app.reset();
    try {
      await t.fn(app);
      li.className = "pass"; li.textContent = "✓ " + t.name; pass++;
    } catch (e) {
      li.className = "fail"; li.textContent = "✗ " + t.name;
      const why = document.createElement("div"); why.className = "why"; why.textContent = e.message;
      li.appendChild(why);
    }
  }
  app.reset();
  await app.open("index.html");
  const failed = TESTS.length - pass;
  summary.textContent = pass + " passed, " + failed + " failed, " + TESTS.length + " tests";
  summary.className = failed ? "fail" : "pass";
  summary.focus();
}

window.addEventListener("load", () => {
  if (location.protocol === "file:") {
    document.getElementById("summary").textContent =
      "Open this page from a web address (Live Preview or GitHub Pages). Browsers block tests on a double-clicked file.";
    return;
  }
  document.getElementById("run").addEventListener("click", run);
});

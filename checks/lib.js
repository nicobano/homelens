// Shared by every check. Usage: node <check>.js [address of HomeLens], for example
//   node cases.js http://127.0.0.1:8000/
// CHROME may hold the path of a Chrome or Chromium program.
const { chromium } = require("playwright-core");

const given = process.argv[2] || "http://127.0.0.1:8000/";
const B = given.endsWith("/") ? given : given + "/";
const launch = (options) =>
  chromium.launch(
    Object.assign(
      process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" },
      { args: ["--no-sandbox"] },
      options,
    ),
  );

// The optional question is folded on a phone since v1.6; older versions have no such fold
const openQuestion = (page) =>
  page.evaluate(() => {
    const fold = document.querySelector("#teachback-details");
    if (fold) fold.open = true;
  });

// The optional name and the second step are folded since the last v1.6 build; since v2.0 the name is inside a second fold
const openFolds = (page) =>
  page.evaluate(() => document.querySelectorAll("#more-fold, #name-extra, #also-group:not([hidden])").forEach((x) => (x.open = true)));

module.exports = { chromium, B, launch, openQuestion, openFolds };

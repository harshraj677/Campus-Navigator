// Shared setup for the browser checks. See README "Testing" before running.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
const API = process.env.E2E_API_URL || "http://localhost:8080";
const results = [];

const check = (name, ok, detail = "") => results.push({ ok, line: `${ok ? "PASS" : "FAIL"} ${name} ${detail}` });

async function post(url, body) {
  const response = await fetch(API + url, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return response.json();
}

const deleteLocation = (id) => fetch(API + "/api/locations/" + id, { method: "DELETE" });

async function run(scenario) {
  if (process.env.E2E_ALLOW_DATA_CHANGES !== "1") {
    console.error(
      "These checks edit campus data and reset blocked paths. Start the backend with a throwaway\n" +
        "CAMPUS_DATA_FILE, then set E2E_ALLOW_DATA_CHANGES=1.",
    );
    process.exit(2);
  }
  const shots = path.join(__dirname, "screenshots");
  fs.mkdirSync(shots, { recursive: true });
  process.chdir(shots);

  const browser = await chromium.launch({ channel: process.env.E2E_BROWSER || "msedge", headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(10000);
  const problems = [];
  page.on("pageerror", (e) => problems.push(`${page.url()}: ${e.message}`));
  page.on("dialog", (d) => (problems.push(`unexpected alert: ${d.message()}`), d.dismiss()));

  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      check(name, false, e.message.split("\n").slice(0, 4).join(" | "));
      await page.screenshot({ path: `fail-${name}.png` });
    }
  };

  await scenario(page, step);
  await browser.close();

  check("no uncaught page errors", problems.length === 0, problems.slice(0, 5).join(" ; "));
  const failed = results.filter((r) => !r.ok).length;
  console.log(results.map((r) => r.line).join("\n"));
  console.log(`--- ${results.length - failed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

module.exports = { BASE, API, run, check, post, deleteLocation };

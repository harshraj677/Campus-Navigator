// Screenshots, seven viewport sizes, accessibility scan and keyboard check.
// Needs the backend (throwaway CAMPUS_DATA_FILE) and frontend running.
// Set AXE_PATH to axe-core's axe.min.js. Run from the project root.
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const { chromium } = require(path.join(ROOT, "frontend/node_modules/playwright-core"));

const BASE = "http://localhost:3000";
const API = "http://localhost:8080";
const OUT = path.join(ROOT, "presentation_research");
const SHOTS = path.join(OUT, "screenshots");
const PAGES = [["overview", "/"], ["navigation", "/navigation"], ["locations", "/locations"], ["visualizer", "/visualizer"], ["about", "/about"]];
const SIZES = [[1920, 1080], [1440, 900], [1280, 800], [1024, 768], [768, 1024], [390, 844], [360, 780]];
const post = (url, body) =>
  fetch(API + url, { method: "POST", headers: body ? { "Content-Type": "application/json" } : {}, body: body && JSON.stringify(body) });

(async () => {
  const browser = await chromium.launch({ channel: process.env.E2E_BROWSER || "msedge", headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()}: ${m.text()}`));
  const settle = () => page.waitForTimeout(1200);
  const shot = (name, fullPage = false) => page.screenshot({ path: path.join(SHOTS, name), fullPage });
  const report = { browser: browser.version(), viewports: [], accessibility: [], keyboard: [] };

  await post("/api/paths/reset");
  await page.goto(BASE);
  await page.locator(".leaflet-marker-icon").first().waitFor();
  await settle();
  await shot("01_overview.png");

  await page.goto(BASE + "/navigation?source=boys_hostel&destination=cse_lab");
  await page.getByText("Route found").waitFor();
  await settle();
  await shot("02_navigation_normal_route.png");

  await page.getByRole("switch", { name: /Main Ground to Boys Hostel|Boys Hostel to Main Ground/ }).click();
  await page.getByText("is blocked").waitFor();
  await page.waitForTimeout(5500); // let the toast clear
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("03_blocked_path.png");
  await post("/api/paths/reset");

  await page.goto(BASE + "/navigation?source=boys_hostel&destination=cse_lab");
  await page.getByText("Route found").waitFor();
  await page.getByRole("button", { name: "Alternative Route" }).click();
  await page.getByRole("heading", { name: "Alternative route" }).waitFor();
  await settle();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("04_alternative_route.png");

  await page.goto(BASE + "/visualizer");
  await page.getByRole("button", { name: "Step Forward" }).click();
  await page.getByText(/^Step 0 of/).waitFor();
  for (let i = 1; i <= 3; i++) {
    await page.getByRole("button", { name: "Step Forward" }).click();
    await page.getByText(new RegExp(`^Step ${i} of`)).waitFor();
  }
  await settle();
  await shot("05_astar_visualizer.png", true);
  for (let i = 4; i <= 5; i++) await page.getByRole("button", { name: "Step Forward" }).click();
  await settle();
  await shot("05b_astar_visualizer_final.png", true);

  await page.goto(BASE + "/locations");
  await page.getByLabel("Search locations").waitFor();
  await shot("06_locations_page.png");

  await post("/api/paths/block", { pathId: "cse_lab--sports_complex" });
  await post("/api/paths/block", { pathId: "main_ground--sports_complex" });
  await page.goto(BASE + "/navigation?source=library&destination=sports_complex");
  await page.getByText("No route", { exact: true }).waitFor();
  await settle();
  await shot("08_unreachable_destination.png");
  await post("/api/paths/reset");

  await page.goto(BASE + "/about");
  await settle();
  await shot("09_about_page.png");

  // ---- viewports --------------------------------------------------------------------------------
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const [name, url] of PAGES) {
      await page.goto(BASE + url);
      await settle();
      const facts = await page.evaluate(() => {
        const visible = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
        const map = document.querySelector(".leaflet-container");
        const clipped = [...document.querySelectorAll("main *")].filter(
          (el) => visible(el) && !el.closest(".leaflet-container, table, .sr-only") && el.scrollWidth > el.clientWidth + 1 &&
            ["hidden", "clip"].includes(getComputedStyle(el).overflowX) && el.textContent.trim() && el.clientWidth > 1);
        const controls = [...document.querySelectorAll("button, a[href], input, select, [role=switch]")].filter(
          (el) => visible(el) && !el.closest(".leaflet-container, aside"));
        const small = controls.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.height < 24 || r.width < 24;
        });
        return {
          overflowPx: document.documentElement.scrollWidth - window.innerWidth,
          map: map ? `${Math.round(map.clientWidth)}x${Math.round(map.clientHeight)}` : "",
          clippedTextElements: clipped.length,
          controls: controls.length,
          controlsUnder24px: small.length,
          smallExamples: small.slice(0, 3).map((el) => (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 30)),
        };
      });
      report.viewports.push({ width, height, page: name, ...facts });
      if (width === 390 || width === 1920) await shot(`vp_${width}_${name}.png`);
    }
  }

  // ---- accessibility (automated rules only) -----------------------------------------------------
  const axe = fs.readFileSync(process.env.AXE_PATH, "utf8");
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const [name, url] of PAGES) {
      await page.goto(BASE + url);
      await settle();
      await page.addScriptTag({ content: axe });
      const found = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] });
        return {
          passes: r.passes.length,
          violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length, help: v.help, example: v.nodes[0].target.join(" ") })),
        };
      });
      report.accessibility.push({ width, page: name, ...found });
    }
  }

  // ---- keyboard only ----------------------------------------------------------------------------
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + "/navigation");
  await page.getByRole("combobox", { name: "Start", exact: true }).waitFor();
  await settle();
  const focused = () => page.evaluate(() => {
    const el = document.activeElement;
    return { label: el.getAttribute("aria-label") || el.labels?.[0]?.textContent || el.textContent.trim().slice(0, 30), outline: getComputedStyle(el).outlineStyle !== "none" || getComputedStyle(el).boxShadow !== "none" };
  });
  const tabTo = async (label) => {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const f = await focused();
      report.keyboard.push(f);
      if (f.label === label) return true;
    }
    return false;
  };
  const choose = async (label, text) => {
    if (!(await tabTo(label))) return false;
    await page.keyboard.type(text);
    await page.keyboard.press("Enter");
    return true;
  };
  let completed = (await choose("Start", "Boys")) && (await choose("Destination", "Computer Science Lab")) && (await tabTo("Find Route"));
  if (completed) {
    await page.keyboard.press("Enter");
    completed = await page.getByText("Route found").waitFor().then(() => true, () => false);
  }
  report.keyboardRouteSearchCompleted = completed;
  report.tabStops = report.keyboard.length;
  report.tabStopsWithoutVisibleFocus = report.keyboard.filter((f) => !f.outline).map((f) => f.label);
  delete report.keyboard;
  report.pageErrors = errors;

  await browser.close();
  fs.writeFileSync(path.join(OUT, "evidence/ui_tests.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

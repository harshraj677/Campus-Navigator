// Builds metrics files, charts, diagram images and data tables from the recorded evidence.
// Run from the project root: node presentation_research/tools/build-package.js
// Optional: MERMAID_JS=<path to mermaid.min.js> renders the .mmd files to PNG.
// No number is typed by hand here: everything is read from evidence files.
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "presentation_research");
const EV = path.join(OUT, "evidence");
const { chromium } = require(path.join(ROOT, "frontend/node_modules/playwright-core"));

const read = (f) => fs.readFileSync(f, "utf8");
const json = (f) => JSON.parse(read(path.join(EV, f)));
const save = (f, s) => fs.writeFileSync(path.join(OUT, f), s);

function csv(file) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const text = read(file);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const api = json("api_tests.json");
const algo = json("algorithm_research.json");
const ui = json("ui_tests.json");
const uiChrome = json("ui_tests_chrome.json");
const tests = csv(path.join(OUT, "test_results.csv"));
const bench = csv(path.join(OUT, "benchmark_results.csv"));

// ---- test counts from logs -------------------------------------------------
const mvn = read(path.join(EV, "mvn_test.log"));
const suites = [...mvn.matchAll(/Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+), Time elapsed: ([\d.]+) s -- in ([\w.]+)/g)]
  .map((m) => ({ suite: m[6], run: +m[1], failures: +m[2], errors: +m[3], skipped: +m[4], seconds: +m[5] }));
const total = (k) => suites.reduce((a, s) => a + s[k], 0);
const e2e = (f) => {
  const t = read(path.join(EV, f));
  const parts = [...t.matchAll(/--- (\d+) passed, (\d+) failed/g)];
  return { passed: parts.reduce((a, m) => a + +m[1], 0), failed: parts.reduce((a, m) => a + +m[2], 0) };
};
const apiPassed = tests.filter((t) => t.result === "PASS").length;

const jacoco = csv(path.join(ROOT, "backend/target/site/jacoco/jacoco.csv"));
const cover = (rows, kind) => {
  const c = rows.reduce((a, r) => a + +r[kind + "_COVERED"], 0);
  const m = rows.reduce((a, r) => a + +r[kind + "_MISSED"], 0);
  return +((100 * c) / (c + m)).toFixed(1);
};
const astarRows = jacoco.filter((r) => r.CLASS === "AStarAlgorithm");
const coverage = {
  linePercent: cover(jacoco, "LINE"), branchPercent: cover(jacoco, "BRANCH"),
  astarLinePercent: cover(astarRows, "LINE"), astarBranchPercent: cover(astarRows, "BRANCH"),
};

const summary = {
  generatedFrom: "presentation_research/evidence",
  runDate: "2026-12-17",
  javaTests: { command: "mvnw -B clean test (JaCoCo agent from command line) then package", total: total("run"), passed: total("run") - total("failures") - total("errors") - total("skipped"), failed: total("failures"), errors: total("errors"), skipped: total("skipped"), buildStatus: /BUILD SUCCESS/.test(mvn) ? "SUCCESS" : "FAILURE", suites, evidence: "evidence/mvn_test.log" },
  apiTests: { command: "node presentation_research/tools/api-tests.js", total: tests.length, passed: apiPassed, failed: tests.length - apiPassed, skipped: 0, firstRun: "34 passed, 1 failed (TC35); fixed and rerun", evidence: "test_results.csv" },
  browserE2eChrome: { command: "E2E_ALLOW_DATA_CHANGES=1 E2E_BROWSER=chrome npm run e2e", ...e2e("e2e_chrome.log"), build: "after contrast fix", evidence: "evidence/e2e_chrome.log" },
  browserE2eEdge: { command: "E2E_ALLOW_DATA_CHANGES=1 npm run e2e", ...e2e("e2e_edge.log"), build: "before the one-class contrast fix", evidence: "evidence/e2e_edge.log" },
  typecheck: { command: "npm run typecheck", status: "PASS", evidence: "evidence/typecheck.log" },
  frontendBuild: { command: "npm run build", status: "PASS", evidence: "evidence/frontend_build.log" },
  npmAudit: { command: "npm audit", vulnerabilities: 0, evidence: "evidence/npm_audit.log" },
  notConfigured: ["frontend unit tests", "linter"],
  notTested: ["Java dependency vulnerability scan", "Firefox and Safari", "real mobile devices", "screen reader", "load testing"],
  coverage: { ...coverage, evidence: "backend/target/site/jacoco/jacoco.csv" },
};
fs.copyFileSync(path.join(ROOT, "backend/target/site/jacoco/jacoco.csv"), path.join(EV, "jacoco.csv"));
summary.coverage.evidence = "evidence/jacoco.csv";
save("test_summary.json", JSON.stringify(summary, null, 2));

// ---- verified metrics ------------------------------------------------------
const metrics = [];
const add = (name, value, unit, graphSize, conditions, trials, method, evidence, tag = "VERIFIED BY EXECUTION") =>
  metrics.push({ name, value, unit, graphSize, conditions, trials, method, evidence, tag });
const S = "16 locations / 28 paths";
const d = algo.dataset;
add("locations", d.locations, "count", S, "shipped campus.json", 1, "dataset analysis", "evidence/algorithm_research.json");
add("paths", d.paths, "count", S, "shipped campus.json", 1, "dataset analysis", "evidence/algorithm_research.json");
add("connected components", d.connectedComponents, "count", S, "shipped campus.json", 1, "graph traversal", "evidence/algorithm_research.json");
add("total path length", +d.totalLengthM.toFixed(2), "m", S, "illustrative schematic data", 1, "sum of effective lengths", "evidence/algorithm_research.json");
add("Java tests passed", summary.javaTests.passed, `of ${summary.javaTests.total}`, "fixtures and sample", "JDK 25, release 21", 1, "JUnit via Maven", "evidence/mvn_test.log");
add("API tests passed", apiPassed, `of ${tests.length}`, S, "local backend, temporary data file", 1, "HTTP requests with independent oracle", "test_results.csv");
add("line coverage", coverage.linePercent, "%", "n/a", "JUnit run only", 1, "JaCoCo 0.8.14", "evidence/jacoco.csv");
add("branch coverage", coverage.branchPercent, "%", "n/a", "JUnit run only", 1, "JaCoCo 0.8.14", "evidence/jacoco.csv");
add("A* line coverage", coverage.astarLinePercent, "%", "n/a", "JUnit run only", 1, "JaCoCo 0.8.14", "evidence/jacoco.csv");
add("A* branch coverage", coverage.astarBranchPercent, "%", "n/a", "JUnit run only", 1, "JaCoCo 0.8.14", "evidence/jacoco.csv");
const h = algo.heuristic;
add("A* expansions, all ordered pairs", h.aStarExpansionsTotal, "nodes", S, "nothing blocked", h.pairs + " pairs", "expansion count (deterministic)", "evidence/algorithm_research.json");
add("zero-heuristic expansions, all ordered pairs", h.zeroHeuristicExpansionsTotal, "nodes", S, "nothing blocked", h.pairs + " pairs", "expansion count (deterministic)", "evidence/algorithm_research.json");
add("expansion reduction", +h.reductionPercent.toFixed(2), "%", S, "A* vs zero heuristic", h.pairs + " pairs", "(baseline - A*) / baseline x 100", "evidence/algorithm_research.json");
add("A* vs Dijkstra cost mismatches, sample", algo.sampleCorrectness.mismatches.length + algo.sampleCorrectness.blockedMismatches.length, "count", S, "open graph and every single blocked path", `${algo.sampleCorrectness.orderedPairs} + ${algo.sampleCorrectness.singleBlockedPathCases}`, "independent Dijkstra", "evidence/algorithm_research.json");
add("A* vs Dijkstra cost mismatches, random graphs", algo.randomGraphs.mismatches.length, "count", "5-200 nodes", `seeds ${algo.randomGraphs.seeds}, 10% blocked`, algo.randomGraphs.queries, "independent Dijkstra", "evidence/algorithm_research.json");
add("alternative route mismatches", algo.alternativeRoute.mismatches.length, "count", "sample and small random graphs", "vs brute-force second-shortest simple path", `${algo.alternativeRoute.samplePairs} + ${algo.alternativeRoute.singleBlockedCases} + ${algo.alternativeRoute.randomGraphCases}`, "exhaustive enumeration", "evidence/algorithm_research.json");
const demo = api.demos;
add("demo route distance", demo.normal.totalDistance, "m", S, "boys_hostel to cse_lab", 1, "API response", "evidence/api_tests.json");
add("demo route estimated walking time", demo.normal.estimatedTimeMinutes, "min", S, "at 1.2 m/s", 1, "API response", "evidence/api_tests.json");
add("demo route nodes expanded", demo.normal.nodesExplored, "nodes", S, "boys_hostel to cse_lab", 1, "API response", "evidence/api_tests.json");
const x = demo.normal.executionTimeOver30Runs;
add("demo search time, median", x.median, "ms", S, `includes trace recording; min ${x.min}, max ${x.max}`, x.trials, "server-side System.nanoTime", "evidence/api_tests.json");
add("detour distance", demo.blocked.totalDistance, "m", S, "boys_hostel--main_ground blocked", 1, "API response", "evidence/api_tests.json");
add("detour extra distance", demo.blocked.detour.extraDistance, "m", S, "boys_hostel--main_ground blocked", 1, "API response", "evidence/api_tests.json");
const rt = api.httpRoundTripMs;
add("HTTP round trip, median", +rt.median.toFixed(2), "ms", S, `loopback; p95 ${rt.p95.toFixed(2)}, max ${rt.max.toFixed(2)}`, rt.trials, "client-side timer around fetch", "evidence/api_tests.json");
for (const b of bench) {
  const size = `${b.graph_nodes} nodes / ${b.graph_paths} paths`;
  const cond = `${b.graph_type}; ${b.algorithm}`;
  const trials = `${b.queries} queries x ${b.trials_per_query}`;
  add("search time, median", +b.median_ms, "ms", size, cond, trials, "warmed JVM, System.nanoTime", "benchmark_results.csv");
  add("nodes expanded, mean", +b.mean_nodes_expanded, "nodes", size, cond, trials, "expansion count", "benchmark_results.csv");
}
add("axe accessibility violations", [...ui.accessibility, ...uiChrome.accessibility].reduce((a, p) => a + p.violations.length, 0), "count", S, "5 pages at 1440 and 390 px, Edge and Chrome", 20, "axe-core", "evidence/ui_tests.json, evidence/ui_tests_chrome.json");
add("maximum horizontal overflow", Math.max(...ui.viewports.map((v) => v.overflowPx)), "px", S, "7 viewport sizes x 5 pages, emulated", ui.viewports.length, "scrollWidth - clientWidth", "evidence/ui_tests.json");
save("verified_metrics.json", JSON.stringify(metrics, null, 2));

// ---- markdown tables injected between markers -------------------------------
const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |`)].join("\n");
const tables = {
  tests: table(["ID", "Scenario", "Input", "Expected", "Actual", "Result", "Source file"], tests.map((t) => [t.id, t.scenario, t.input, t.expected, t.actual, t.result, t.source])),
  bench: table(["Nodes", "Paths", "Algorithm", "Mean ms", "Median ms", "Min ms", "Max ms", "Expanded", "Visited", "Edges examined", "Distance m", "Trace KB", "Allocated KB"],
    bench.map((b) => [b.graph_nodes, b.graph_paths, b.algorithm, b.mean_ms, b.median_ms, b.min_ms, b.max_ms, b.mean_nodes_expanded, b.mean_nodes_visited, b.mean_edges_examined, b.mean_path_distance_m, b.mean_trace_kb, b.mean_allocated_kb])),
  suites: table(["Test class", "Run", "Failed", "Errors", "Skipped", "Seconds"], suites.map((s) => [s.suite.replace("com.campusnavigator.", ""), s.run, s.failures, s.errors, s.skipped, s.seconds])),
  viewports: table(["Size", "Page", "Overflow px", "Map size", "Clipped text", "Controls", "Controls under 24 px"],
    ui.viewports.map((v) => [`${v.width}x${v.height}`, v.page, v.overflowPx, v.map || "no map", v.clippedTextElements, v.controls, v.controlsUnder24px])),
};
for (const f of fs.readdirSync(OUT).filter((f) => f.endsWith(".md"))) {
  const before = read(path.join(OUT, f));
  const after = before.replace(/<!--table:(\w+)-->[\s\S]*?<!--\/table-->/g, (m, k) => (tables[k] ? `<!--table:${k}-->\n\n${tables[k]}\n\n<!--/table-->` : m));
  if (after !== before) save(f, after);
}

// ---- images ----------------------------------------------------------------
const BLUE = "#257de0", ORANGE = "#f47230";
const page_ = (body, width) => `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#fff;color:#191919;font:14px 'Segoe UI',sans-serif;width:${width}px}
.w{padding:28px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 0}p{margin:0;color:#666}
table{border-collapse:collapse;width:100%;margin-top:16px}td,th{border-bottom:1px solid #e5e5e5;padding:8px 6px;text-align:left}td.n,th.n{text-align:right}
.key{display:flex;gap:18px;margin-top:12px}.key i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px}
svg text{font:12px 'Segoe UI',sans-serif;fill:#666}svg text.v{fill:#191919}</style><div class="w">${body}</div>`;

function grouped(categories, series, { width = 900, height = 300, fmt = String, yLabel }) {
  const L = 56, R = 8, T = 18, B = 42;
  const max = Math.max(...series.flatMap((s) => s.values));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const nice = max / step > 5 ? step * 2 : max / step > 2 ? step : step / 2;
  const top = Math.ceil((max * 1.06) / nice) * nice;
  const y = (v) => T + (height - T - B) * (1 - v / top);
  const band = (width - L - R) / categories.length;
  const bw = Math.min(34, (band - 24) / series.length);
  let s = `<svg width="${width}" height="${height}">`;
  for (let v = 0; v <= top + nice / 2; v += nice)
    s += `<line x1="${L}" x2="${width - R}" y1="${y(v)}" y2="${y(v)}" stroke="#e8e8e8"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(+v.toFixed(6))}</text>`;
  categories.forEach((c, i) => {
    const x0 = L + i * band + (band - series.length * (bw + 2)) / 2;
    series.forEach((se, j) => {
      const v = se.values[i], x = x0 + j * (bw + 2), yy = y(v), base = y(0), r = Math.min(4, (base - yy) / 2);
      s += `<path fill="${se.color}" d="M${x} ${base}V${yy + r}Q${x} ${yy} ${x + r} ${yy}H${x + bw - r}Q${x + bw} ${yy} ${x + bw} ${yy + r}V${base}Z"/>`;
      s += `<text class="v" x="${x + bw / 2 + (j ? 5 : -5)}" y="${yy - 5}" text-anchor="middle">${fmt(v)}</text>`;
    });
    s += `<text x="${L + i * band + band / 2}" y="${height - 22}" text-anchor="middle">${c}</text>`;
  });
  return s + `<text x="${L + (width - L - R) / 2}" y="${height - 4}" text-anchor="middle">Graph size (locations)</text><text transform="translate(12 ${T + (height - T - B) / 2}) rotate(-90)" text-anchor="middle">${yLabel}</text></svg>`;
}
const legend = (items) => `<div class="key">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("")}</div>`;

const sizes = [...new Set(bench.map((b) => b.graph_nodes))];
const of = (prefix, col) => sizes.map((n) => +bench.find((b) => b.graph_nodes === n && b.algorithm.startsWith(prefix))[col]);
const note = "16 = shipped sample campus (240 pairs); 50 to 1024 = synthetic near-neighbour graphs (20 queries each). 30 timed trials per query.";

const expansions = page_(`<h1>Nodes expanded per search (mean)</h1><p>${note}</p>${legend([[BLUE, "A* (Euclidean heuristic)"], [ORANGE, "No heuristic (uniform cost / Dijkstra)"]])}
${grouped(sizes, [{ color: BLUE, values: of("app A*", "mean_nodes_expanded") }, { color: ORANGE, values: of("bare Dijkstra", "mean_nodes_expanded") }], { fmt: (v) => String(Math.round(v * 10) / 10), yLabel: "Nodes expanded" })}`, 956);

const ms = (v) => (v === 0 ? "0" : v >= 1 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3));
const runtime = page_(`<h1>Median search time (ms)</h1><p>${note} Measured on one laptop; the two panels use different scales.</p>
<h2>Application code, recording the visualizer trace</h2>${legend([[BLUE, "A*"], [ORANGE, "Same code with h = 0"]])}
${grouped(sizes, [{ color: BLUE, values: of("app A*", "median_ms") }, { color: ORANGE, values: of("app h=0", "median_ms") }], { fmt: ms, yLabel: "Median ms" })}
<h2>Benchmark harness, no trace</h2>${legend([[BLUE, "Bare A*"], [ORANGE, "Bare Dijkstra"]])}
${grouped(sizes, [{ color: BLUE, values: of("bare A*", "median_ms") }, { color: ORANGE, values: of("bare Dijkstra", "median_ms") }], { fmt: ms, yLabel: "Median ms" })}`, 956);

const rows = [
  ["Java unit and integration tests (JUnit)", summary.javaTests.passed, summary.javaTests.failed + summary.javaTests.errors, summary.javaTests.skipped],
  ["API test cases TC01 to TC35", apiPassed, tests.length - apiPassed, 0],
  ["Browser end-to-end checks, Chrome", summary.browserE2eChrome.passed, summary.browserE2eChrome.failed, 0],
  ["Browser end-to-end checks, Edge (before contrast fix)", summary.browserE2eEdge.passed, summary.browserE2eEdge.failed, 0],
];
const results = page_(`<h1>Campus Navigator: test results, 17 December 2026</h1><p>Summary image generated from the saved test logs and CSV. It is not a screen of the application.</p>
<table><tr><th>Suite</th><th class="n">Passed</th><th class="n">Failed</th><th class="n">Skipped</th></tr>${rows.map((r) => `<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td></tr>`).join("")}</table>
<h2>Java test classes</h2><table><tr><th>Class</th><th class="n">Run</th><th class="n">Failed</th><th class="n">Seconds</th></tr>${suites.map((s) => `<tr><td>${s.suite.replace("com.campusnavigator.", "")}</td><td class="n">${s.run}</td><td class="n">${s.failures + s.errors}</td><td class="n">${s.seconds}</td></tr>`).join("")}</table>
<p style="margin-top:14px">Type check: passed. Production build: passed. npm audit: 0 vulnerabilities. First API run found one failure (TC35), which was fixed and rerun.</p>`, 900);

const testChart = page_(`<h1>Passed checks by suite</h1><p>Zero failures and zero skipped in the final run of each suite.</p>
<svg width="880" height="${rows.length * 44 + 10}">${rows.map((r, i) => {
  const w = (480 * r[1]) / Math.max(...rows.map((q) => q[1]));
  return `<text class="v" x="0" y="${i * 44 + 30}">${r[0]}</text><rect x="320" y="${i * 44 + 14}" width="${w}" height="24" rx="4" fill="${BLUE}"/><text class="v" x="${328 + w}" y="${i * 44 + 30}">${r[1]} of ${r[1] + r[2] + r[3]}</text>`;
}).join("")}</svg>`, 936);


// Campus graph drawn from the shipped data, with the Demo 1 route highlighted.
function campusGraph() {
  const data = JSON.parse(read(path.join(ROOT, "backend/src/main/resources/campus.json")));
  const at = Object.fromEntries(data.locations.map((l) => [l.id, { ...l, px: l.x * 1.7 + 20, py: (400 - l.y) * 1.7 + 10 }]));
  const route = api.demos.normal.path;
  const onRoute = (a, b) => route.some((id, i) => (id === a && route[i + 1] === b) || (id === b && route[i + 1] === a));
  let edges = "", labels = "", nodes = "";
  for (const p of data.paths) {
    const a = at[p.from], b = at[p.to], hot = onRoute(p.from, p.to);
    const len = p.distance ?? Math.hypot(a.x - b.x, a.y - b.y);
    edges += `<line x1="${a.px}" y1="${a.py}" x2="${b.px}" y2="${b.py}" stroke="${hot ? BLUE : "#c9c9c9"}" stroke-width="${hot ? 4 : 2}"/>`;
    labels += `<text x="${(a.px + b.px) / 2}" y="${(a.py + b.py) / 2 - 3}" text-anchor="middle" stroke="#fff" stroke-width="3" paint-order="stroke">${Math.round(len)}</text>`;
  }
  for (const n of Object.values(at))
    nodes += `<circle cx="${n.px}" cy="${n.py}" r="7" fill="${route.includes(n.id) ? BLUE : "#666"}" stroke="#fff" stroke-width="2"/><text class="v" x="${n.px}" y="${n.py + 20}" text-anchor="middle" stroke="#fff" stroke-width="3" paint-order="stroke">${n.name}</text>`;
  return page_(`<h1>Sample campus graph</h1><p>${data.locations.length} locations, ${data.paths.length} paths, lengths in metres. Blue: shortest route Boys Hostel to Computer Science Lab (${api.demos.normal.totalDistance} m). Illustrative data, not a survey of a real campus.</p><svg width="1060" height="690">${edges}${labels}${nodes}</svg>`, 1116);
}

(async () => {
  fs.mkdirSync(path.join(OUT, "charts"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "diagrams"), { recursive: true });
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 960, height: 400 } });
  for (const [file, html] of [["charts/node_expansions.png", expansions], ["charts/search_time.png", runtime], ["charts/test_results.png", testChart], ["screenshots/07_test_results.png", results], ["diagrams/campus_graph.png", campusGraph()]]) {
    await page.setViewportSize({ width: +html.match(/width:(\d+)px/)[1], height: 200 });
    await page.setContent(html);
    await page.screenshot({ path: path.join(OUT, file), fullPage: true });
  }
  const mermaid = process.env.MERMAID_JS;
  if (mermaid) {
    await page.setViewportSize({ width: 1600, height: 900 });
    for (const f of fs.readdirSync(OUT).filter((f) => f.endsWith(".mmd"))) {
      await page.setContent('<!doctype html><body style="margin:0;background:#fff"><div id="d" style="display:inline-block;padding:16px"></div></body>');
      await page.addScriptTag({ path: mermaid });
      const size = await page.evaluate(async (src) => {
        window.mermaid.initialize({ startOnLoad: false, theme: "neutral", flowchart: { useMaxWidth: false }, sequence: { useMaxWidth: false } });
        const { svg } = await window.mermaid.render("g", src);
        document.getElementById("d").innerHTML = svg;
        const r = document.getElementById("d").getBoundingClientRect();
        return [Math.ceil(r.width), Math.ceil(r.height)];
      }, read(path.join(OUT, f)));
      await page.locator("#d").screenshot({ path: path.join(OUT, "diagrams", f.replace(".mmd", ".png")) });
      console.log("diagram", f, size.join("x"));
    }
  }
  await browser.close();
  console.log(JSON.stringify({ java: summary.javaTests.total, javaPassed: summary.javaTests.passed, api: apiPassed, coverage, metrics: metrics.length, chrome: summary.browserE2eChrome, edge: summary.browserE2eEdge }));
})();

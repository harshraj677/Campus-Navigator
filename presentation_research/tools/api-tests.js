// Black-box API test cases, demo data and security observations.
// Starts its own backend on port 8080 with a temporary data file; campus.json is never touched.
// Run from the project root: node presentation_research/tools/api-tests.js
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "presentation_research");
const JAVA = path.join(process.env.JAVA_HOME || "C:/Program Files/Java/jdk-25", "bin", "java");
const JAR = path.join(ROOT, "backend/target/campus-navigator-1.0.0.jar");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "campus-research-"));
const DATA = path.join(TMP, "campus.json");
const API = "http://localhost:8080";

let server;
let serverLog = "";
async function start(dataFile = DATA) {
  serverLog = "";
  server = spawn(JAVA, ["-jar", JAR], { env: { ...process.env, CAMPUS_DATA_FILE: dataFile } });
  server.stdout.on("data", (d) => (serverLog += d));
  server.stderr.on("data", (d) => (serverLog += d));
  for (let i = 0; i < 90; i++) {
    if (server.exitCode !== null) return false;
    try {
      if ((await fetch(API + "/api/health")).ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}
async function stop() {
  if (server.exitCode === null) {
    const gone = new Promise((r) => server.once("exit", r));
    server.kill();
    await gone;
  }
}

async function call(method, url, body, headers = {}, base = API) {
  const raw = typeof body === "string" ? body : body === undefined ? undefined : JSON.stringify(body);
  const started = performance.now();
  const r = await fetch(base + url, {
    method,
    headers: raw === undefined ? headers : { "Content-Type": "application/json", ...headers },
    body: raw,
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text, headers: r.headers, ms: performance.now() - started };
}
const route = (source, destination) => call("POST", "/api/navigation/find-route", { source, destination });
const graph = async () => (await call("GET", "/api/graph")).json;
const block = (pathId) => call("POST", "/api/paths/block", { pathId });
const reset = () => call("POST", "/api/paths/reset");
const annex = (extra) => ({ name: "Annex", category: "FACILITY", x: 1, y: 1, ...extra });

/** Independent expected distance: Dijkstra over what /api/graph reports. */
function oracle(g, source, target) {
  const open = new Set(g.locations.filter((l) => l.available).map((l) => l.id));
  const pos = new Map(g.locations.map((l) => [l.id, l]));
  const length = (p) => (p.customDistance ? p.distance : Math.hypot(pos.get(p.from).x - pos.get(p.to).x, pos.get(p.from).y - pos.get(p.to).y));
  const dist = new Map([[source, 0]]);
  const done = new Set();
  for (;;) {
    let u = null;
    for (const [k, v] of dist) if (!done.has(k) && (u === null || v < dist.get(u))) u = k;
    if (u === null) return null;
    if (u === target) return Math.round(dist.get(u) * 10) / 10;
    done.add(u);
    for (const p of g.paths) {
      if (p.blocked || (p.from !== u && p.to !== u)) continue;
      const v = p.from === u ? p.to : p.from;
      if (!open.has(v)) continue;
      const d = dist.get(u) + length(p);
      if (d < (dist.get(v) ?? Infinity)) dist.set(v, d);
    }
  }
}
const usesPath = (ids, pathId) => ids.slice(1).some((n, i) => [ids[i], n].sort().join("--") === pathId);

const results = [];
async function test(id, scenario, input, expected, source, fn) {
  try {
    const [ok, actual] = await fn();
    results.push({ id, scenario, input, expected, actual, result: ok ? "PASS" : "FAIL", source });
  } catch (e) {
    results.push({ id, scenario, input, expected, actual: "test error: " + e.message, result: "FAIL", source });
  }
  await reset().catch(() => {});
}
const status = (r, want) => [r.status === want, `HTTP ${r.status}: ${r.json?.message ?? r.text.slice(0, 80)}`];

const NAV = "NavigationService.java";
const ALGO = "AStarAlgorithm.java";
const DTO = "LocationRequest.java";
const LOC = "LocationService.java";
const BG = "boys_hostel--main_ground";

(async () => {
  if (!(await start())) throw new Error("backend did not start:\n" + serverLog.slice(-2000));
  const evidence = {};

  await test("TC01", "Normal route", "boys_hostel -> cse_lab", "Shortest path, equal to independent Dijkstra", ALGO, async () => {
    const r = (await route("boys_hostel", "cse_lab")).json;
    const want = oracle(await graph(), "boys_hostel", "cse_lab");
    return [r.success && r.totalDistance === want, `${r.path.join(" > ")}; ${r.totalDistance} m (oracle ${want} m)`];
  });
  await test("TC02", "Source equals destination", "library -> library", "Rejected with HTTP 400", NAV, async () => status(await route("library", "library"), 400));
  await test("TC03", "Invalid source", "zzz -> library", "HTTP 404", ALGO, async () => status(await route("zzz", "library"), 404));
  await test("TC04", "Invalid destination", "library -> zzz", "HTTP 404", ALGO, async () => status(await route("library", "zzz"), 404));
  await test("TC05", "Empty source", 'source ""', "HTTP 400 validation error", "RouteRequest.java", async () => status(await route("", "library"), 400));
  await test("TC06", "Empty destination", 'destination ""', "HTTP 400 validation error", "RouteRequest.java", async () => status(await route("library", ""), 400));
  await test("TC07", "Blocked path", `block ${BG}; boys_hostel -> cse_lab`, "New shortest route that avoids the edge", ALGO, async () => {
    await block(BG);
    const r = (await route("boys_hostel", "cse_lab")).json;
    const want = oracle(await graph(), "boys_hostel", "cse_lab");
    return [r.success && !usesPath(r.path, BG) && r.totalDistance === want, `${r.path.join(" > ")}; ${r.totalDistance} m`];
  });
  await test("TC08", "Multiple blocked paths", `block ${BG}, boys_hostel--canteen`, "Another valid shortest route avoiding both", ALGO, async () => {
    await block(BG);
    await block("boys_hostel--canteen");
    const r = (await route("boys_hostel", "cse_lab")).json;
    const want = oracle(await graph(), "boys_hostel", "cse_lab");
    return [r.success && !usesPath(r.path, BG) && !usesPath(r.path, "boys_hostel--canteen") && r.totalDistance === want, `${r.path.join(" > ")}; ${r.totalDistance} m`];
  });
  await test("TC09", "No possible route", "block both Sports Complex paths; library -> sports_complex", "success=false with message, HTTP 200", ALGO, async () => {
    await block("cse_lab--sports_complex");
    await block("main_ground--sports_complex");
    const r = await route("library", "sports_complex");
    return [r.status === 200 && r.json.success === false && r.json.path.length === 0, `HTTP ${r.status}, success=${r.json.success}: ${r.json.message}`];
  });
  await test("TC10", "Disconnected location", "add location with no paths; route to it", "success=false", ALGO, async () => {
    const made = await call("POST", "/api/locations", annex({}));
    const r = (await route("library", "annex")).json;
    await call("DELETE", "/api/locations/annex");
    return [made.status === 201 && r.success === false, `create ${made.status} (warning: ${made.json.warnings[0]}); route success=${r.success}`];
  });
  const rejectLength = (id, scenario, value) =>
    test(id, scenario, `new path length ${value}`, "HTTP 400, nothing saved", DTO, async () => {
      const body = `{"name":"Annex","category":"FACILITY","x":1,"y":1,"connections":[{"to":"library","distance":${value}}]}`;
      const r = await call("POST", "/api/locations", body);
      const count = (await call("GET", "/api/locations")).json.length;
      const [ok, actual] = status(r, 400);
      return [ok && count === 16, `${actual}; ${count} locations`];
    });
  await rejectLength("TC11", "Zero-length edge", "0");
  await rejectLength("TC12", "Negative edge length", "-5");
  await rejectLength("TC13", "Infinite edge length", "1e999");
  await rejectLength("TC14", "NaN edge length", '"NaN"');
  await test("TC15", "Duplicate location", "name 'library' (different case)", "HTTP 409", LOC, async () =>
    status(await call("POST", "/api/locations", annex({ name: "library" })), 409));
  await test("TC16", "Missing identifier", "block request without pathId", "HTTP 400", "PathRequest.java", async () =>
    status(await call("POST", "/api/paths/block", {}), 400));
  await test("TC17", "Same request repeated", "boys_hostel -> cse_lab x100", "Identical path, distance and exploration order", ALGO, async () => {
    const seen = new Set();
    for (let i = 0; i < 100; i++) {
      const r = (await route("boys_hostel", "cse_lab")).json;
      seen.add(JSON.stringify([r.path, r.totalDistance, r.exploredNodes]));
    }
    return [seen.size === 1, `${seen.size} distinct result(s) in 100 requests`];
  });
  await test("TC18", "Many different requests at once", "all 240 ordered pairs, sent concurrently", "Each equals its own oracle distance", NAV, async () => {
    const g = await graph();
    const pairs = g.locations.flatMap((a) => g.locations.filter((b) => b !== a).map((b) => [a.id, b.id]));
    const replies = await Promise.all(pairs.map(([a, b]) => route(a, b)));
    const wrong = replies.filter((r, i) => r.status !== 200 || r.json.totalDistance !== oracle(g, ...pairs[i])).length;
    return [wrong === 0, `${pairs.length} requests, ${wrong} wrong`];
  });
  await test("TC19", "Location edit is used by routing", "give Boys Hostel a 400 m path to CSE Lab", "Next route uses the new 400 m path", LOC, async () => {
    const g = await graph();
    const hostel = g.locations.find((l) => l.id === "boys_hostel");
    const connections = g.paths.filter((p) => p.from === hostel.id || p.to === hostel.id)
      .map((p) => ({ to: p.from === hostel.id ? p.to : p.from, distance: p.customDistance ? p.distance : null }));
    connections.push({ to: "cse_lab", distance: 400 });
    const put = await call("PUT", "/api/locations/boys_hostel", { ...hostel, connections });
    const r = (await route("boys_hostel", "cse_lab")).json;
    return [put.status === 200 && r.totalDistance === 400, `PUT ${put.status}; ${r.path.join(" > ")} ${r.totalDistance} m`];
  });
  await test("TC20", "Restart persistence", "edit, block, restart the backend", "Edits and blocks kept; route history cleared", "JsonCampusDataRepository.java", async () => {
    await block(BG);
    await stop();
    if (!(await start())) return [false, "restart failed"];
    const g = await graph();
    const stats = (await call("GET", "/api/statistics")).json;
    const kept = g.paths.some((p) => p.id === "boys_hostel--cse_lab") && g.paths.find((p) => p.id === BG).blocked;
    await stop();
    fs.rmSync(DATA);
    if (!(await start())) return [false, "restart after deleting data failed"];
    const restored = (await graph()).paths.length === 28;
    return [kept && stats.recentRoutes.length === 0 && restored,
      `edit and block kept=${kept}; recent routes=${stats.recentRoutes.length}; sample restored after deleting data file=${restored}`];
  });

  await test("TC21", "Closed location is avoided", "close main_ground; boys_hostel -> cse_lab", "Route does not pass through it", ALGO, async () => {
    const g = await graph();
    const ground = g.locations.find((l) => l.id === "main_ground");
    await call("PUT", "/api/locations/main_ground", { ...ground, available: false });
    const r = (await route("boys_hostel", "cse_lab")).json;
    const to = (await route("boys_hostel", "main_ground")).json;
    await call("PUT", "/api/locations/main_ground", ground);
    return [!r.path.includes("main_ground") && to.success === false, `${r.totalDistance} m without it; to closed: ${to.message}`];
  });
  await test("TC22", "Alternative route", "alternative boys_hostel -> cse_lab", "Different valid route, not shorter than the best", NAV, async () => {
    const best = (await route("boys_hostel", "cse_lab")).json;
    const alt = (await call("POST", "/api/navigation/alternative-route", { source: "boys_hostel", destination: "cse_lab" })).json;
    return [alt.success && alt.path.join() !== best.path.join() && alt.totalDistance >= best.totalDistance, `${alt.path.join(" > ")}; ${alt.totalDistance} m vs best ${best.totalDistance} m`];
  });
  await test("TC23", "Invalid JSON", "{oops", "HTTP 400", "GlobalExceptionHandler.java", async () => status(await call("POST", "/api/navigation/find-route", "{oops"), 400));
  await test("TC24", "Wrong content type", "text/plain", "HTTP 415", "GlobalExceptionHandler.java", async () =>
    status(await call("POST", "/api/navigation/find-route", "x", { "Content-Type": "text/plain" }), 415));
  await test("TC25", "Wrong method", "GET find-route", "HTTP 405", "GlobalExceptionHandler.java", async () => status(await call("GET", "/api/navigation/find-route"), 405));
  await test("TC26", "Numeric category", '"category": 0', "HTTP 400", "application.properties", async () => status(await call("POST", "/api/locations", annex({ category: 0 })), 400));
  await test("TC27", "Oversized name", "10,000 characters", "HTTP 400", DTO, async () => status(await call("POST", "/api/locations", annex({ name: "a".repeat(10000) })), 400));
  await test("TC28", "Out-of-range coordinate", "x = 1e12", "HTTP 400", DTO, async () => status(await call("POST", "/api/locations", annex({ x: 1e12 })), 400));
  await test("TC29", "Very large request body", "20,000 duplicate connections", "Rejected with 4xx, server stays up", DTO, async () => {
    const r = await call("POST", "/api/locations", annex({ connections: Array(20000).fill({ to: "library" }) }));
    const up = (await call("GET", "/api/health")).status === 200;
    return [r.status >= 400 && r.status < 500 && up, `HTTP ${r.status} in ${r.ms.toFixed(0)} ms; server up=${up}`];
  });
  await test("TC30", "Delete location", "add Annex with a path, delete it", "Location and its path removed", LOC, async () => {
    await call("POST", "/api/locations", annex({ x: 450, y: 160, connections: [{ to: "library" }] }));
    const d = await call("DELETE", "/api/locations/annex");
    const g = await graph();
    return [d.status === 200 && g.locations.length === 16 && g.paths.length === 28, `HTTP ${d.status}; ${g.locations.length} locations, ${g.paths.length} paths`];
  });
  await test("TC31", "Statistics match the data", "block one path", "16 locations, 28 paths, 27 available, 1 blocked", "StatisticsController.java", async () => {
    await block(BG);
    const s = (await call("GET", "/api/statistics")).json;
    return [s.totalLocations === 16 && s.totalPaths === 28 && s.availablePaths === 27 && s.blockedPaths === 1, `${s.totalLocations}/${s.totalPaths}/${s.availablePaths}/${s.blockedPaths}`];
  });
  await test("TC32", "Reset all paths", "block two, reset", "No blocked path; original route returns", "CampusGraphService.java", async () => {
    await block(BG);
    await block("boys_hostel--canteen");
    await reset();
    const blocked = (await graph()).paths.filter((p) => p.blocked).length;
    const r = (await route("boys_hostel", "cse_lab")).json;
    return [blocked === 0 && r.totalDistance === 470.3, `${blocked} blocked; ${r.totalDistance} m`];
  });
  await test("TC33", "Foreign web origin", "Origin: http://evil.example", "HTTP 403", "CorsConfig.java", async () =>
    status(await call("POST", "/api/paths/reset", undefined, { Origin: "http://evil.example" }), 403));
  await test("TC34", "Error response format", "unknown location", "timestamp, status, message, fieldErrors", "GlobalExceptionHandler.java", async () => {
    const r = await call("GET", "/api/locations/zzz");
    const keys = Object.keys(r.json).sort().join(",");
    return [keys === "fieldErrors,message,status,timestamp", `HTTP ${r.status}; keys ${keys}`];
  });

  // ---- demo data --------------------------------------------------------------------------------
  const timed = async (s, d) => {
    const times = [];
    for (let i = 0; i < 30; i++) times.push((await route(s, d)).json.executionTimeMs);
    times.sort((a, b) => a - b);
    return { trials: 30, median: times[15], min: times[0], max: times[29] };
  };
  const demo1 = (await route("boys_hostel", "cse_lab")).json;
  const demo1Time = await timed("boys_hostel", "cse_lab");
  await block(BG);
  const demo2 = (await route("boys_hostel", "cse_lab")).json;
  await reset();
  await block("cse_lab--sports_complex");
  await block("main_ground--sports_complex");
  const demo3 = await route("library", "sports_complex");
  const demo3Health = (await call("GET", "/api/health")).status;
  await reset();
  evidence.demos = {
    normal: { ...demo1, executionTimeOver30Runs: demo1Time },
    blocked: demo2,
    unreachable: { status: demo3.status, body: demo3.json, healthAfter: demo3Health },
  };

  // ---- security observations (not pass/fail) ----------------------------------------------------
  const lan = Object.values(os.networkInterfaces()).flat().find((i) => i.family === "IPv4" && !i.internal && !i.address.startsWith("169.254"));
  const sec = { noOriginResetStatus: (await reset()).status };
  if (lan) {
    try {
      const viaLan = await call("POST", "/api/paths/block", { pathId: BG }, {}, `http://${lan.address}:8080`);
      sec.editThroughNetworkAddressStatus = viaLan.status;
      sec.note = "Sent from this computer to its own network address; reachability from other devices depends on the firewall.";
    } catch (e) {
      sec.editThroughNetworkAddressStatus = "unreachable: " + e.message;
    }
    await reset();
  }
  const h = (await call("GET", "/api/health")).headers;
  sec.securityHeaders = Object.fromEntries(["x-content-type-options", "x-frame-options", "content-security-policy", "strict-transport-security"].map((k) => [k, h.get(k)]));
  evidence.security = sec;
  const trip = [];
  for (let i = 0; i < 100; i++) trip.push((await route("boys_hostel", "cse_lab")).ms);
  trip.sort((a, b) => a - b);
  evidence.httpRoundTripMs = { trials: 100, median: trip[50], p95: trip[95], max: trip[99] };
  await stop();

  // ---- hand-edited data files at server start ---------------------------------------------------
  const sample = JSON.parse(fs.readFileSync(path.join(ROOT, "backend/src/main/resources/campus.json")));
  evidence.badDataStartup = [];
  for (const field of ["category", "name", "x"]) {
    const copy = structuredClone(sample);
    delete copy.locations.find((l) => l.id === "library")[field];
    const file = path.join(TMP, `missing-${field}.json`);
    fs.writeFileSync(file, JSON.stringify(copy));
    const started = await start(file);
    const row = { missingField: field, serverStarted: started };
    if (started) {
      row.graphStatus = (await call("GET", "/api/graph")).status;
      row.statisticsStatus = (await call("GET", "/api/statistics")).status;
      row.routeStatus = (await route("main_entrance", "library")).status;
    }
    evidence.badDataStartup.push(row);
    await stop();
  }
  const accepted = evidence.badDataStartup.filter((r) => r.serverStarted);
  results.push({
    id: "TC35", scenario: "Incomplete hand-edited data file", input: "campus.json with a missing category, name or x",
    expected: "Server refuses to start and names the problem",
    actual: accepted.length ? "Server started anyway: " + accepted.map((r) => `missing ${r.missingField} (graph ${r.graphStatus}, statistics ${r.statisticsStatus}, route ${r.routeStatus})`).join("; ") : "Refused",
    result: accepted.length ? "FAIL" : "PASS", source: "CampusGraph.java",
  });

  fs.rmSync(TMP, { recursive: true, force: true });
  const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const columns = ["id", "scenario", "input", "expected", "actual", "result", "source"];
  fs.writeFileSync(path.join(OUT, "test_results.csv"), [columns.join(","), ...results.map((r) => columns.map((c) => csv(r[c])).join(","))].join("\n") + "\n");
  fs.writeFileSync(path.join(OUT, "evidence/api_tests.json"), JSON.stringify({ results, ...evidence }, null, 2));
  for (const r of results) console.log(r.id, r.result, r.result === "FAIL" ? r.actual : "");
  console.log(JSON.stringify({ security: evidence.security, http: evidence.httpRoundTripMs, bad: evidence.badDataStartup }));
  const d = evidence.demos;
  console.log(JSON.stringify([d.normal, d.blocked].map(({ algorithmTrace, directions, ...rest }) => ({ ...rest, steps: algorithmTrace.length }))));
})().catch(async (e) => {
  console.error(e);
  await stop();
  process.exit(1);
});

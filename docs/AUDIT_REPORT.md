# Readiness Audit Report

> **Later run (17 December 2026):** 37 Java tests pass after data-loading validation was added. See [the research package](../presentation_research/08_Test_Cases_and_Results.md); the figures below describe the earlier run.

**Project:** Campus Navigator, AI-based campus walking navigation using A\*
**Audit date:** 17 December 2026
**Environment:** Windows 11, JDK 25 (compiling for Java 21), Spring Boot 3.5.16, Node 22.19, Next.js 16, Microsoft Edge (headless)

## Summary

The application is **ready for an academic demonstration** on a local machine. It is **not ready for public deployment**, because anyone who can reach it can change campus data.

The audit found defects that the earlier tests had missed. They are fixed and listed in section 2. The architecture and the A\* implementation's behaviour are unchanged.

---

## 1. Verified results

### 1.1 Test runs on the final code

| Check | Result |
| --- | --- |
| Java tests (`mvnw test`) | 32 passed, 0 failed (29 before the audit) |
| Frontend type check and production build | Passed |
| Browser journey checks (`e2e/smoke.js`) | 29 passed |
| Browser regression checks (`e2e/regression.js`) | 28 passed |
| `npm audit` (run before adding the test-only `playwright-core`; its install also reported none) | 0 known vulnerabilities |
| Line / branch coverage, all Java code (JaCoCo) | 91.9% / 71.6% |
| Line / branch coverage, `AStarAlgorithm` | 99.1% / 91.3% |

### 1.2 A\* code audit

| Item | Finding | Evidence |
| --- | --- | --- |
| g(n) | Parent's g plus the edge length; replaced only when strictly better | Tests 2b, 10 |
| h(n) | Euclidean distance to the goal; consistent on the sample data | Consistency test over every node, goal and edge |
| f(n) | g + h, used as the queue's primary key | Trace test checks f = g + h at every step |
| Priority queue | Ordered by f, then h, then id. Outdated entries are skipped, standing in for "decrease key" | Code review, tests 2b and 10 |
| Path reconstruction | Follows parent links from the goal; the start has no parent | Tests 1, 2, 9 |
| Blocked edges | Never relaxed, and reported as `BLOCKED` in the trace | Tests 3, 4, 9, API tests |
| Edge cases | Unknown ids, same start and goal, disconnected nodes, closed locations | Tests 5 to 8 and closed-location test |
| Optimality | Same distance as an independent Dijkstra on 200 random graphs and every pair of sample locations | Tests 10, 10b |
| Alternative route | Equals the brute-force second-shortest simple path for all 240 ordered pairs | `AlternativeRouteTest` |

No correctness defect was found in the algorithm.

### 1.3 Heuristic benefit

Measured over all 240 ordered pairs of sample locations, comparing A\* with the same code using h = 0 (which behaves as Dijkstra):

| | Average nodes expanded |
| --- | --- |
| A\* | 3.71 |
| h = 0 | 9.00 |

A\* expanded 59% fewer nodes: fewer on 224 pairs, the same on 16, more on none. Route lengths were identical.

### 1.4 Campus data validation

| Check | Result |
| --- | --- |
| Locations / paths | 16 / 28, ids, names and path pairs all unique |
| Connectivity | Connected |
| Single points of failure | None: no one path or location whose removal splits the campus |
| Paths per location | 2 to 5, average 3.50 |
| Paths shorter than the straight line | 0 |
| Path lengths | 9 explicit, 19 computed from positions; at most 8% longer than the straight line |
| Paths crossing without a junction (on the schematic) | 0 |
| Total path length | 3716.3 m |

These checks show the sample is **internally consistent**. They say nothing about any real campus.

### 1.5 API and input handling

| Input | Response |
| --- | --- |
| Unknown location or path | 404 |
| Same start and destination, missing fields, malformed JSON | 400 with a message |
| Coordinates `NaN` or `Infinity` | 400 |
| Path length negative, `1e308` or `1e999` | 400 |
| Numeric category | 400 |
| Wrong content type | 415 |
| Markup in a location name | Stored, and displayed as plain text |
| Request from a foreign web origin | 403 |
| Blocked path, then server restart | Still blocked |

### 1.6 UI

All five pages were checked at 1440×900, 1024×768, 768×1024 and 390×844 for sideways scrolling; screenshots were reviewed for desktop, tablet and phone layouts (not every page at every size). Route search, swap, clear, alternative route, blocking from the list and the map, reset, visualizer controls, location add, view, edit, delete, search and filter, loading state, and the server-unreachable state with retry were exercised by script.

---

## 2. Issues found and fixed

| # | Severity | Issue | Fix |
| --- | --- | --- | --- |
| 1 | High | The API accepted unlimited path lengths, including infinity, which corrupted the statistics total | 10,000 m limit, and the graph rejects non-finite lengths |
| 2 | Medium | After choosing a location, typing appended to its name ("LibraryCan") and found nothing | The name is selected, so typing replaces it |
| 3 | Medium | At 1024 px the map was about 300 px wide, labels overlapped and path names were cut to "Administrati…" | Columns stack below 1280 px; path names wrap |
| 4 | Medium | Tests read the live `campus.json`, so entering real data would have broken them | Tests use a frozen copy; a new test validates whatever data ships |
| 5 | Low | `"category": 0` was accepted as Entrance | Numbers rejected for enums |
| 6 | Low | Visualizer's Start button stayed enabled if a preselected location had been deleted | Both locations must exist |
| 7 | Low | Phone menu stayed open after tapping the current page or pressing Escape | Both close it |
| 8 | Low | On phones the server status had no text for screen readers | Text kept for assistive technology |
| 9 | Low | On narrow maps labels collided, and the map notice covered the zoom button | Labels hidden below 512 px; notice moved |
| 10 | Low | Informational deletion messages were styled as errors; a failed delete's message could sit behind the dialog (found by reading the code) | Amber warnings; dialog closes first. Neither has an automated check |
| 11 | Low | A grammatical slip in the trace explanation; "not valid JSON" shown for a wrong value type | Reworded |
| 12 | Low | Browser checks were not part of the project, so the results could not be reproduced | Added as `npm run e2e` |

---

## 3. Open issues (not fixed)

### 3.1 Security

| Risk | Detail |
| --- | --- |
| **No authentication or authorisation** | Anyone who can reach port 8080 can add, edit and delete locations and block or reset paths |
| **Listens on all network interfaces** | Both servers bind `0.0.0.0`, so others on the same Wi-Fi may reach them, subject to the firewall |
| CORS is not access control | It stops other websites' browser scripts. A direct request with no `Origin` header can still change data (confirmed) |
| No rate limiting | A-star requests and edits can be repeated without limit |
| No security headers | `X-Content-Type-Options`, `X-Frame-Options` and `Content-Security-Policy` are not sent |
| No HTTPS | Expected for a local demo |
| Java dependencies | Not scanned for known vulnerabilities |

### 3.2 Functional and quality

- The full trace is returned with every route and grows roughly with the square of the graph size (table below).
- Service and model branch coverage is moderate, and file persistence has no automated Java test (verified by hand in this audit).
- The frontend has no unit tests; it relies on the browser checks.
- Below 1280 px the visualizer's state panel sits under the map. **Present on a window at least 1280 px wide.**
- Rounded direction distances may not add up exactly to the total.
- Closed featured locations still appear under popular destinations.
- A name with no Latin letters or digits cannot be turned into an id and is rejected.
- Route history and popularity counts are lost on restart.
- The data file path is relative to the folder the backend is started from.

| Grid graph, corner to corner | Nodes expanded | Median search time | Trace size |
| --- | --- | --- | --- |
| 16 nodes | 11 | 0.28 ms | 11 KB |
| 100 nodes | 83 | 2.21 ms | 151 KB |
| 484 nodes | 443 | 12.00 ms | 1.9 MB |
| 1024 nodes | 963 | 31.57 ms | 7.1 MB |

Times are from one laptop and include trace recording. A grid is an unfavourable shape for a straight-line heuristic.

### 3.3 Not tested

Browsers other than Edge, real phones and tablets, touch gestures, screen readers, load or concurrent users, and macOS or Linux.

---

## 4. Recommendations

### Before the demonstration

1. Delete `backend/data/campus.json` if it exists, to start from the sample campus.
2. Start both servers and run the demonstration once on the presentation machine.
3. Use a window at least 1280 px wide.
4. On a shared network, limit the servers to your own computer. These are standard Spring Boot and Next.js options that this audit did not test:
   - Backend: `$env:SERVER_ADDRESS = "127.0.0.1"`
   - Frontend: `npm run dev -- -H 127.0.0.1`

### Before any public deployment

1. Add Spring Security: route search stays public; every `POST`, `PUT` and `DELETE` under `/api/locations` and `/api/paths` requires an administrator role.
2. Serve over HTTPS behind a reverse proxy, with rate limiting and security headers.
3. Return the trace only when requested, and cap graph size.
4. Move data to a database with backups and a record of who changed what.
5. Scan Java dependencies, for example with OWASP Dependency-Check.

Authentication was deliberately **not** added: it would complicate the academic demonstration without improving the AI content.

---

## 5. Replacing the sample data with PESITM data

No real coordinates are included, and none should be guessed.

### 5.1 Collect

For each place: name, category, latitude and longitude (from a phone GPS at the entrance, or an official site plan). For each walkway: its two ends and its **walked** length (measuring wheel or pacing). Add junctions wherever walkways meet or bend sharply.

### 5.2 Convert to local metres

Pick a reference point (lat0, lon0) south-west of the whole campus, then for each place:

```
x = (longitude - lon0) * 111320 * cos(lat0 in radians)
y = (latitude  - lat0) * 110574
```

This flat-plane approximation is accurate enough at campus scale, keeps the Euclidean heuristic unchanged and needs no code change. This conversion has not been tried on real data.

### 5.3 Enter

1. Edit `backend/src/main/resources/campus.json`: replace `locations` and `paths`, and set `campusName` and `notice`.
2. Positions must be between 0 and 2000 m and lengths at most 10,000 m.
3. Where GPS error makes a measured length shorter than the straight line, omit `distance` so the straight line is used, and check that position.
4. Run `mvnw test`. `ShippedCampusDataTest` fails if the data is invalid or any open location is unreachable.
5. Delete `backend/data/campus.json` and restart.

### 5.4 Also update

- The map notice "Schematic sample map" in `frontend/components/map/CampusMap.tsx`, only once positions are verified.
- The limitations on the About page (`frontend/app/about/page.tsx`).
- The preselected visualizer locations (`frontend/app/visualizer/page.tsx`), if the ids change.
- The browser checks in `frontend/e2e/`, which expect the sample names.

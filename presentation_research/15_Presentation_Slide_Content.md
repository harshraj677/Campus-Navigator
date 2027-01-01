# 15. Presentation Slide Content (12 slides)

Fill every `[...]`. Nothing about the team or college was invented. Images are in `screenshots/`, `charts/` and `diagrams/`.

## Slide 1: Title
**AI-Based Campus Walking Navigation System Using A\* Search**
Team: [names] · Roll numbers: [ ] · Department: [ ] · College: [confirm] · Guide: [ ] · Date: [ ]

## Slide 2: Problem and objectives
- Newcomers do not know the shortest walk; paths can be closed.
- Objectives: weighted campus graph; hand-written A*; blocked paths; visual trace; editable data.

## Slide 3: Agent design
- PEAS: see `diagrams/peas_diagram.png`.
- Fully observable, deterministic, sequential, static during search, discrete, single agent, known.
- Goal-based search agent with path cost. Informed search, not machine learning.

## Slide 4: Problem formulation
- Initial state: start location. States: 16 locations.
- Actions: walk an open path. Transition: u → v.
- Goal test: at destination. Path cost: metres.

## Slide 5: A* algorithm
- f(n) = g(n) + h(n); h = straight-line distance.
- Admissible and consistent, so the route is optimal.
- Loop: take lowest f → goal? → else update neighbours.
- Visual: `diagrams/astar_flowchart.png` or the pseudocode in file 05.

## Slide 6: Implementation
- Next.js + TypeScript + Tailwind + Leaflet ↔ REST/JSON ↔ Java Spring Boot ↔ JSON file.
- Visual: `diagrams/architecture.png`; code: the snippet in file 06.

## Slide 7: Live demo
- Normal: 470.3 m, 6.5 min, 5 nodes expanded.
- Blocked Main Ground ↔ Boys Hostel: 478.9 m (+8.6 m, +1.83%).
- Sports Complex cut off: "No walkable route", no crash.
- Backup screenshots: 02, 05, 03, 08.

## Slide 8: Test cases
| Case | Expected | Actual |
|---|---|---|
| Normal route | Shortest | 470.3 m, matches Dijkstra |
| Same start and end | Rejected | HTTP 400 |
| Unknown destination | Rejected | HTTP 404 |
| Path blocked | New route | 478.9 m |
| No route | Message | "No walkable route..." |
| Incomplete data file | Refuse to start | Failed first, fixed, now passes |

Totals: 37 Java, 35 API, 57 browser checks, all passing.

## Slide 9: Evaluation
- Same distances as Dijkstra: 0 mismatches in 240 + 6,720 + 5,000 queries.
- Expansions on sample: 3.71 vs 9.00 mean (58.8% fewer).
- At 1024 synthetic nodes: 168.7 vs 481.05 expanded; bare median 0.068 vs 0.34 ms.
- Visuals: `charts/node_expansions.png`, `charts/search_time.png`.
- Footnote: one laptop; synthetic graphs above 16 nodes.

## Slide 10: Limitations and ethics
- Sample map, no GPS, no login, distance only, not tested on real phones.
- Outdated data can mislead; shortest may not be step-free.

## Slide 11: Conclusion and future work
- A working campus route planner with a verified A* and a visible search.
- Next: surveyed data, login, step-free routes, optional trace.

## Slide 12: Contributions and questions
| Member | Contribution |
|---|---|
| [name] | [actual work] |

Likely viva topics: heuristic admissibility, A* vs Dijkstra, blocked paths, alternative route, testing, security (file 14).

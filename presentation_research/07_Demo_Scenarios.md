# 07. Demo Scenarios

Category: **VERIFIED BY EXECUTION** (`evidence/api_tests.json`). All distances are on the sample campus. Start with "Reset all paths".

## Demo 1: normal route, Boys Hostel to Computer Science Lab
1. Campus Navigation: choose start and destination, press **Find Route**.
2. Press **Watch A\* search** and step through.

| Measure | Value |
|---|---|
| Route | Boys Hostel → Main Ground → CSE Department → Computer Science Lab |
| Distance | 470.3 m |
| Estimated walking time | 6.5 min |
| Locations on route | 4 |
| Nodes expanded | 5: Boys Hostel, Canteen, Main Ground, CSE Department, Computer Science Lab |
| Trace steps | 0 to 5 |
| Search time (30 runs, includes trace) | median 1.38 ms, min 0.50, max 9.50 |

Visualizer observations: at step 3 Main Ground is chosen with f = 265.0 + 150.4 = 415.4; the next best is Central Junction (f = 481.6). CSE Department then enters the queue with f = 470.3.

![Normal route](screenshots/02_navigation_normal_route.png)
![Visualizer](screenshots/05_astar_visualizer.png)

The search time on screen changes from run to run; quote the median, not the on-screen value.

## Demo 2: blocked path
1. In "Walking paths", switch off **Main Ground ↔ Boys Hostel**.
2. The route and a detour notice update.

| Measure | Value |
|---|---|
| Blocked path | Main Ground ↔ Boys Hostel (265 m) |
| Original route | 470.3 m |
| New route | Boys Hostel → Canteen → Main Ground → CSE Department → Computer Science Lab |
| New distance | 478.9 m, 6.7 min |
| Difference | +8.6 m (+1.83%) |
| Nodes expanded | 5 |

![Blocked path](screenshots/03_blocked_path.png)

**Alternative Route** (with nothing blocked) shows the same 478.9 m route: ![Alternative](screenshots/04_alternative_route.png)

## Demo 3: unreachable destination
1. Block **both** Sports Complex paths: Sports Complex ↔ Main Ground and Computer Science Lab ↔ Sports Complex.
2. Choose Library → Sports Complex and press Find Route.

| Measure | Value |
|---|---|
| Input | `{"source":"library","destination":"sports_complex"}` |
| Expected | No route, clear message, no crash |
| Actual | HTTP 200, `success: false`, "No walkable route from Library to Sports Complex." |
| Nodes expanded | 15 (every other location) |
| Server afterwards | Healthy (HTTP 200) |

![Unreachable](screenshots/08_unreachable_destination.png)

Invalid input, if asked: an unknown id returns HTTP 404 "Unknown destination location: 'zzz'." (TC04).

**After the demo press "Reset all paths"**: blocks are saved and survive a restart.

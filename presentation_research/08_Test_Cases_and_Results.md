# 08. Test Cases and Results

Category: **VERIFIED BY EXECUTION** on 17 December 2026.

![Summary](screenshots/07_test_results.png)

## Suites
| Suite | Command | Total | Passed | Failed | Skipped | Time |
|---|---|---|---|---|---|---|
| Java (JUnit) | `mvnw clean test` | 37 | 37 | 0 | 0 | 62 s Maven total |
| API cases | `node presentation_research/tools/api-tests.js` | 35 | 35 | 0 | 0 | not recorded |
| Browser, Chrome | `npm run e2e` | 57 | 57 | 0 | 0 | about 85 s |
| Browser, Edge (before the contrast fix) | `npm run e2e` | 57 | 57 | 0 | 0 | about 78 s |
| Type check | `npm run typecheck` | n/a | passed | | | about 8 s |
| Production build | `npm run build` | n/a | passed | | | about 17 s |
| Dependency audit (frontend) | `npm audit` | n/a | 0 vulnerabilities | | | |

No linter and no frontend unit tests are configured (**NOT TESTED**).

## Java test classes
<!--table:suites-->

| Test class | Run | Failed | Errors | Skipped | Seconds |
|---|---|---|---|---|---|
| algorithm.AStarAlgorithmTest | 17 | 0 | 0 | 0 | 2.308 |
| algorithm.ShippedCampusDataTest | 1 | 0 | 0 | 0 | 0.205 |
| ApiIntegrationTest | 13 | 0 | 0 | 0 | 26.32 |
| repository.DataFileValidationTest | 5 | 0 | 0 | 0 | 0.411 |
| service.AlternativeRouteTest | 1 | 0 | 0 | 0 | 0.65 |

<!--/table-->

## Coverage (JaCoCo, Java tests only)
All Java code: 92.2% lines, 74.4% branches. `AStarAlgorithm`: 99.1% lines, 91.3% branches. The frontend has no coverage measurement.

## Failures found during this run
| Found | Problem | Resolution |
|---|---|---|
| TC35, first API run | **FAILED**: a data file missing category, name or x still started the server | Fixed; passes on rerun. Before: `evidence/test_results_before_fix.csv` |
| axe scan | **FAILED**: serious contrast violation on 16 location ids | Fixed; 0 violations on rerun. Before: `evidence/ui_tests_before_contrast_fix.json` |

## API test cases
"Independent oracle" means a separate Dijkstra written for testing. Raw data: [test_results.csv](test_results.csv).

<!--table:tests-->

| ID | Scenario | Input | Expected | Actual | Result | Source file |
|---|---|---|---|---|---|---|
| TC01 | Normal route | boys_hostel -> cse_lab | Shortest path, equal to independent Dijkstra | boys_hostel > main_ground > cse_department > cse_lab; 470.3 m (oracle 470.3 m) | PASS | AStarAlgorithm.java |
| TC02 | Source equals destination | library -> library | Rejected with HTTP 400 | HTTP 400: Start and destination must be different locations. | PASS | NavigationService.java |
| TC03 | Invalid source | zzz -> library | HTTP 404 | HTTP 404: Unknown source location: 'zzz'. | PASS | AStarAlgorithm.java |
| TC04 | Invalid destination | library -> zzz | HTTP 404 | HTTP 404: Unknown destination location: 'zzz'. | PASS | AStarAlgorithm.java |
| TC05 | Empty source | source "" | HTTP 400 validation error | HTTP 400: Choose a start location. | PASS | RouteRequest.java |
| TC06 | Empty destination | destination "" | HTTP 400 validation error | HTTP 400: Choose a destination. | PASS | RouteRequest.java |
| TC07 | Blocked path | block boys_hostel--main_ground; boys_hostel -> cse_lab | New shortest route that avoids the edge | boys_hostel > canteen > main_ground > cse_department > cse_lab; 478.9 m | PASS | AStarAlgorithm.java |
| TC08 | Multiple blocked paths | block boys_hostel--main_ground, boys_hostel--canteen | Another valid shortest route avoiding both | boys_hostel > health_center > library > central_junction > cse_department > cse_lab; 543.6 m | PASS | AStarAlgorithm.java |
| TC09 | No possible route | block both Sports Complex paths; library -> sports_complex | success=false with message, HTTP 200 | HTTP 200, success=false: No walkable route from Library to Sports Complex. | PASS | AStarAlgorithm.java |
| TC10 | Disconnected location | add location with no paths; route to it | success=false | create 201 (warning: Not connected to the rest of the campus: Annex.); route success=false | PASS | AStarAlgorithm.java |
| TC11 | Zero-length edge | new path length 0 | HTTP 400, nothing saved | HTTP 400: Path length must be greater than zero.; 16 locations | PASS | LocationRequest.java |
| TC12 | Negative edge length | new path length -5 | HTTP 400, nothing saved | HTTP 400: Path length must be greater than zero.; 16 locations | PASS | LocationRequest.java |
| TC13 | Infinite edge length | new path length 1e999 | HTTP 400, nothing saved | HTTP 400: Path length can be at most 10000 m.; 16 locations | PASS | LocationRequest.java |
| TC14 | NaN edge length | new path length "NaN" | HTTP 400, nothing saved | HTTP 400: Path length can be at most 10000 m.; 16 locations | PASS | LocationRequest.java |
| TC15 | Duplicate location | name 'library' (different case) | HTTP 409 | HTTP 409: A location with id 'library' already exists. | PASS | LocationService.java |
| TC16 | Missing identifier | block request without pathId | HTTP 400 | HTTP 400: A path id is required. | PASS | PathRequest.java |
| TC17 | Same request repeated | boys_hostel -> cse_lab x100 | Identical path, distance and exploration order | 1 distinct result(s) in 100 requests | PASS | AStarAlgorithm.java |
| TC18 | Many different requests at once | all 240 ordered pairs, sent concurrently | Each equals its own oracle distance | 240 requests, 0 wrong | PASS | NavigationService.java |
| TC19 | Location edit is used by routing | give Boys Hostel a 400 m path to CSE Lab | Next route uses the new 400 m path | PUT 200; boys_hostel > cse_lab 400 m | PASS | LocationService.java |
| TC20 | Restart persistence | edit, block, restart the backend | Edits and blocks kept; route history cleared | edit and block kept=true; recent routes=0; sample restored after deleting data file=true | PASS | JsonCampusDataRepository.java |
| TC21 | Closed location is avoided | close main_ground; boys_hostel -> cse_lab | Route does not pass through it | 482.4 m without it; to closed: Main Ground is currently closed. | PASS | AStarAlgorithm.java |
| TC22 | Alternative route | alternative boys_hostel -> cse_lab | Different valid route, not shorter than the best | boys_hostel > canteen > main_ground > cse_department > cse_lab; 478.9 m vs best 470.3 m | PASS | NavigationService.java |
| TC23 | Invalid JSON | {oops | HTTP 400 | HTTP 400: The request body is not valid JSON, or a value has the wrong type. | PASS | GlobalExceptionHandler.java |
| TC24 | Wrong content type | text/plain | HTTP 415 | HTTP 415: Content-Type 'text/plain;charset=UTF-8' is not supported. | PASS | GlobalExceptionHandler.java |
| TC25 | Wrong method | GET find-route | HTTP 405 | HTTP 405: Method 'GET' is not supported. | PASS | GlobalExceptionHandler.java |
| TC26 | Numeric category | "category": 0 | HTTP 400 | HTTP 400: The request body is not valid JSON, or a value has the wrong type. | PASS | application.properties |
| TC27 | Oversized name | 10,000 characters | HTTP 400 | HTTP 400: Name can be at most 60 characters. | PASS | LocationRequest.java |
| TC28 | Out-of-range coordinate | x = 1e12 | HTTP 400 | HTTP 400: X must be between 0 and 2000. | PASS | LocationRequest.java |
| TC29 | Very large request body | 20,000 duplicate connections | Rejected with 4xx, server stays up | HTTP 400 in 616 ms; server up=true | PASS | LocationRequest.java |
| TC30 | Delete location | add Annex with a path, delete it | Location and its path removed | HTTP 200; 16 locations, 28 paths | PASS | LocationService.java |
| TC31 | Statistics match the data | block one path | 16 locations, 28 paths, 27 available, 1 blocked | 16/28/27/1 | PASS | StatisticsController.java |
| TC32 | Reset all paths | block two, reset | No blocked path; original route returns | 0 blocked; 470.3 m | PASS | CampusGraphService.java |
| TC33 | Foreign web origin | Origin: http://evil.example | HTTP 403 | HTTP 403: Invalid CORS request | PASS | CorsConfig.java |
| TC34 | Error response format | unknown location | timestamp, status, message, fieldErrors | HTTP 404; keys fieldErrors,message,status,timestamp | PASS | GlobalExceptionHandler.java |
| TC35 | Incomplete hand-edited data file | campus.json with a missing category, name or x | Server refuses to start and names the problem | Refused | PASS | CampusGraph.java |

<!--/table-->

# 02. Architecture and Technology

![Architecture](diagrams/architecture.png)

Source: [architecture.mmd](architecture.mmd). Request flow: ![Sequence](diagrams/sequence_diagram.png)

## Technology (VERIFIED BY EXECUTION: versions resolved by the builds)
| Layer | Technology | Version |
|---|---|---|
| Language (backend) | Java, compiled with release 21 on JDK 25 | 21 target |
| Framework | Spring Boot / Spring Web MVC | 3.5.16 / 6.2.19 |
| Server | Embedded Tomcat | 10.1.55 |
| JSON, validation | Jackson, Hibernate Validator | 2.21.4, 8.0.3 |
| Tests | JUnit Jupiter, Mockito, JaCoCo | 5.12.2, 5.17.0, 0.8.14 (command line) |
| Frontend | Next.js, React, TypeScript | 16.5.2, 19.3.1, 5.9.3 |
| Styling, map, icons | Tailwind CSS, Leaflet, react-leaflet, lucide-react | 4.3.5, 1.9.4, 5.0.0, 1.93.0 |
| Browser tests | playwright-core, axe-core | 1.66.0 |
| Storage | JSON files (no database) | |

`npm ls` also lists three extraneous packages (`@emnapi/runtime`, `@img/sharp-wasm32`, `tslib`).

## File inventory (VERIFIED BY SOURCE CODE)
Paths are relative to the project root. `B` = `backend/src/main/java/com/campusnavigator`. All listed items exist.

| Component | File path | Purpose | Status |
|---|---|---|---|
| Application entry | `B/CampusNavigatorApplication.java` | Starts Spring Boot | Tested |
| A* search | `B/algorithm/AStarAlgorithm.java` | Priority-queue search and trace | Tested |
| Heuristic | `B/algorithm/Heuristic.java`, `EuclideanHeuristic.java` | Straight-line estimate | Tested |
| Unknown location error | `B/algorithm/UnknownLocationException.java` | 404 for bad ids | Tested |
| Graph model | `B/model/CampusGraph.java` | Adjacency list and data rules | Tested, changed in this run |
| Other models | `B/model/{Node, Edge, Category, CampusData, AlgorithmStep, PathResult}.java` | Data types | Tested |
| Controllers | `B/controller/{Navigation, Location, CampusGraph, Statistics}Controller.java` | REST API | Tested |
| Services | `B/service/{CampusGraph, Location, Navigation}Service.java`, `DirectionsBuilder.java`, `Rounding.java` | Business logic | Tested |
| Request and response types | `B/dto/` (11 files) | JSON shapes and validation | Tested |
| Persistence | `B/repository/CampusDataRepository.java`, `JsonCampusDataRepository.java` | Load and save JSON | Tested, changed in this run |
| Errors | `B/exception/` (4 files) | One error format | Tested |
| CORS | `B/config/CorsConfig.java` | Allowed web origins | Tested |
| Settings, data | `backend/src/main/resources/{application.properties, campus.json}` | Ports, speed, sample campus | Tested |
| Java tests | `backend/src/test/java/com/campusnavigator/` (6 files), `backend/src/test/resources/campus.json` | 37 tests and fixture | Passing |
| Pages | `frontend/app/{page.tsx, navigation, locations, visualizer, about}` | Five pages | Tested; `locations` changed in this run |
| Components | `frontend/components/{layout, map, navigation, locations, ui}` | Interface parts | Tested through pages |
| Client code | `frontend/{lib, hooks, types}` | API calls and types | Tested through pages |
| Browser tests | `frontend/e2e/{harness.js, smoke.js, regression.js}` | End-to-end checks | Passing |
| Documents | `README.md`, `docs/` (8 files) | Project documentation | Test counts there predate this run |
| Research tools | `presentation_research/tools/` | Benchmarks, API and UI tests, this package | Added in this run |

## API
| Method and path | Purpose |
|---|---|
| POST `/api/navigation/find-route` | Shortest route with trace |
| POST `/api/navigation/alternative-route` | Second-shortest route |
| GET, POST `/api/locations`; GET, PUT, DELETE `/api/locations/{id}` | Manage locations |
| GET `/api/graph`, `/api/paths`, `/api/health` | Read the campus |
| POST `/api/paths/block`, `/unblock`, `/reset` | Block paths |
| GET `/api/statistics` | Counts and recent routes |

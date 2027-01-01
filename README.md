# Campus Navigator

**AI-Based Campus Walking Navigation System Using the A\* Search Algorithm**

Campus Navigator finds the shortest walking route between two campus locations, draws it on an interactive map, and replays step by step how A\* found it. The algorithm is written by hand in Java; the web interface is built with Next.js.

> **The campus is a sample.** Location names, positions and distances are illustrative. They are not a survey of PESITM or any other real campus. Edit them to match your own.

## Problem statement

New students and visitors often do not know where places are or which way is shortest, and paths get closed for repairs or events. A printed map answers neither problem.

## Objectives

- Implement A\* correctly and verify that its routes are optimal.
- Recalculate routes when paths are blocked.
- Show the search process for learning and project demonstration.
- Keep campus data easy to edit.

## Features

| Page | What it does |
| --- | --- |
| Overview | Live statistics, mini map, popular destinations, quick planner, recent routes |
| Campus Navigation | Searchable selectors, shortest and alternative route, directions, distance, estimated time, blocking paths |
| Campus Locations | Search, filter, view, add, edit and delete locations and their paths |
| A\* Visualizer | Start, pause, resume, step, reset; g, h, f, priority queue and neighbour decisions from the real Java trace |
| About Project | Plain-language explanation for evaluation |

## Technology stack

| Layer | Technology |
| --- | --- |
| Backend | Java 21+, Spring Boot 3.5, Spring Web, Validation, Jackson, Maven (wrapper included) |
| Algorithm | Hand-written A\* with `PriorityQueue`, `HashMap`, `HashSet`, Euclidean heuristic |
| Testing | JUnit 5, Spring Boot Test, MockMvc |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide, Leaflet, React Leaflet |
| Data | JSON file behind a repository interface |

## Architecture

```mermaid
flowchart LR
    UI["Next.js frontend<br/>:3000"] -- REST / JSON --> C["Controllers<br/>:8080"]
    C --> S["Services"]
    S --> A["AStarAlgorithm"]
    S --> G["CampusGraph"]
    S --> R["CampusDataRepository"]
    A --> G
    R --> J[("campus.json")]
```

## The A\* algorithm in brief

A\* always expands the queued node with the lowest

```
f(n) = g(n) + h(n)
```

- **g(n)**: distance actually walked from the start to `n`
- **h(n)**: straight-line distance from `n` to the destination
- **f(n)**: estimated length of the whole route through `n`

The graph refuses any path shorter than the straight line between its ends, so the heuristic is admissible and consistent and the first route found to the destination is a shortest one. Details and a worked example: [docs/ASTAR_EXPLANATION.md](docs/ASTAR_EXPLANATION.md).

## Folder structure

```
.
├── backend/
│   ├── src/main/java/com/campusnavigator/
│   │   ├── algorithm/    AStarAlgorithm, Heuristic
│   │   ├── controller/   REST endpoints
│   │   ├── service/      navigation, locations, paths, directions
│   │   ├── model/        Node, Edge, CampusGraph, PathResult, AlgorithmStep
│   │   ├── dto/          request and response records
│   │   ├── repository/   JSON storage
│   │   ├── exception/    central error handling
│   │   └── config/       CORS
│   ├── src/main/resources/campus.json    <- the campus data
│   ├── src/test/java/
│   └── pom.xml
├── frontend/
│   ├── app/              pages
│   ├── components/       layout, map, ui, navigation, locations
│   ├── hooks/  lib/  types/
└── docs/
```

## Running it

You need **JDK 21 or newer** and **Node.js 20.9 or newer**. Maven is downloaded by the included wrapper.

### 1. Backend (terminal 1)

PowerShell:

```powershell
cd backend
$env:JAVA_HOME = "C:\Program Files\Java\jdk-25"   # your JDK 21+ folder
.\mvnw.cmd spring-boot:run
```

macOS / Linux / Git Bash:

```bash
cd backend
export JAVA_HOME=/path/to/jdk-21
./mvnw spring-boot:run
```

The API is at <http://localhost:8080/api/health>.

> If the build reports `release version 21 not supported`, `JAVA_HOME` points at an older Java (for example Java 8). Set it as shown above.

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>. For a production build use `npm run build` then `npm start`.

### Configuration

| Variable | Default | Used by |
| --- | --- | --- |
| `PORT` | `8080` | backend port |
| `WALKING_SPEED_MPS` | `1.2` | walking time estimate |
| `CAMPUS_DATA_FILE` | `data/campus.json` | where edits are saved |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | allowed frontends |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | frontend (copy `frontend/.env.example` to `.env.local`) |

## Editing the campus

Use the **Campus Locations** page, or edit [backend/src/main/resources/campus.json](backend/src/main/resources/campus.json).

Changes made in the app are saved to `backend/data/campus.json`, which then takes priority over the bundled file. **Delete `backend/data/campus.json` and restart to return to the sample campus**, or after editing the bundled file.

## API

See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## Testing

```powershell
cd backend
.\mvnw.cmd test
```

The suite covers the A\* cases (shortest, alternative, blocked, unreachable and invalid input, optimality against an independent Dijkstra) and the REST API end to end.

```bash
cd frontend
npm run typecheck
npm run build
```

### Browser checks

These drive the running app in Microsoft Edge (set `E2E_BROWSER=chrome` for Chrome). **They edit campus data and reset blocked paths**, so start the backend with a throwaway data file, and restart it for a fresh run. They expect the sample campus.

```powershell
# Terminal 1: backend with disposable data
cd backend
$env:CAMPUS_DATA_FILE = "$env:TEMP\campus-e2e.json"
Remove-Item $env:CAMPUS_DATA_FILE -ErrorAction SilentlyContinue
.\mvnw.cmd spring-boot:run

# Terminal 2
cd frontend
npm run dev

# Terminal 3
cd frontend
$env:E2E_ALLOW_DATA_CHANGES = "1"
npm run e2e
```

The results reported in the audit were run against the production build (`npm run build`, `npm start`).

## Academic documents

- [Academic report](docs/ACADEMIC_REPORT.md): abstract, diagrams, analysis, test cases
- [Audit report](docs/AUDIT_REPORT.md): verified results, issues and recommendations
- [Viva preparation](docs/VIVA_PREPARATION.md): questions and answers

## Suggested demonstration

1. **Overview**: point out the live counts.
2. **Visualizer**: Boys Hostel to Computer Science Lab is preselected. Use *Step Forward* and explain f = g + h.
3. **Navigation**: run the same route (470.3 m), then block *Main Ground ↔ Boys Hostel*. The detour is 478.9 m.
4. **Reset all paths** and show *Alternative Route*.
5. **Locations**: add a location with a path and route to it.

## Limitations

- Sample data; schematic map, not geographic.
- No GPS or live position.
- Fixed walking speed; no stairs, slopes or accessibility information.
- All paths are two-way.
- No authentication: anyone who can reach the app can edit the data. Do not expose it publicly as it is.
- Route history is held in memory.

## Future scope

Surveyed coordinates with a haversine heuristic, PostgreSQL storage, step-free routing, indoor multi-floor navigation, live GPS guidance and an administrator login.

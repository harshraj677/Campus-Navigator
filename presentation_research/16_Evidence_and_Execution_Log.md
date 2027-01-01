# 16. Evidence and Execution Log

## Evidence categories
| Tag | Meaning |
|---|---|
| VERIFIED BY EXECUTION | Run on 17 December 2026; output saved |
| VERIFIED BY SOURCE CODE | Read in the code, not separately executed |
| THEORETICAL EXPLANATION | Textbook reasoning, not a measurement |
| PREVIOUSLY REPORTED, NOT RE-VERIFIED | From an earlier document |
| NOT TESTED | Not attempted or not possible |
| FAILED | Failed when run (both instances were fixed and rerun) |

Each metric with its value, unit, graph size, conditions, trials, method and evidence file is in [verified_metrics.json](verified_metrics.json). Suite counts are in [test_summary.json](test_summary.json).

## Environment
Windows 11 Home; Intel Core Ultra 5 125H, 15.4 GB RAM; JDK 25; Maven 3.10.1 (wrapper); Node 22.19.0, npm 10.9.3; Edge 159.0.4402.55; Chrome 159.0.8154.59; no Firefox. The default `JAVA_HOME` on this machine is Java 8, so it must be set.

## What was run, in order
| Step | Result | Log in `evidence/` |
|---|---|---|
| Compile | success, about 31 s | `mvn_compile.log` |
| Baseline tests | 32 of 32 | superseded in `mvn_test.log` |
| Package, dependency list | success | `mvn_package.log` |
| Type check, frontend build, npm audit, npm ls | passed, 0 vulnerabilities | `typecheck.log`, `frontend_build.log`, `npm_audit.log`, `npm_ls.log` |
| API tests, first run | 34 passed, 1 failed | `api_tests_before_fix.log` |
| Fix data loading, rerun | 37 Java, 35 API | `mvn_test.log`, `api_tests.log` |
| Algorithm research and benchmarks | 0 mismatches | `algorithm_research.json`, `research_run.log` |
| Browser end to end, Edge | 57 of 57 | `e2e_edge.log` |
| UI scan, found contrast failure | 1 serious violation | `ui_tests_before_contrast_fix.json` |
| Fix, rebuild, Chrome end to end | 57 of 57 | `e2e_chrome.log` |
| UI scans, Edge and Chrome | 0 violations | `ui_tests.json`, `ui_tests_chrome.json` |
| Final rebuild with coverage | 37 of 37, success | `final_build.log` |

The benchmark CSV comes from the final harness run.

## Data safety
Every run that changed data used a temporary data file outside the project. There was no `backend/data` folder beforehand, so there were no saved edits to protect. The bundled `campus.json` was not modified.

## Reproduce (Git Bash, from the project root)
```bash
export JAVA_HOME="C:/Program Files/Java/jdk-25"

# Java tests and jar (add the JaCoCo agent goals to regenerate coverage)
(cd backend && ./mvnw.cmd -B clean org.jacoco:jacoco-maven-plugin:0.8.14:prepare-agent package org.jacoco:jacoco-maven-plugin:0.8.14:report)

# Frontend checks
(cd frontend && npm ci && npm run typecheck && npm run build && npm audit)

# API tests (starts its own backend on 8080; nothing else may use that port)
node presentation_research/tools/api-tests.js

# Algorithm checks and benchmarks
(cd backend && ./mvnw.cmd -B dependency:build-classpath -Dmdep.outputFile=target/cp.txt &&
 "$JAVA_HOME/bin/java.exe" -cp "target/classes;$(cat target/cp.txt)" ../presentation_research/tools/Research.java ../presentation_research/evidence)

# Browser tests: in two other terminals
#   cd backend && CAMPUS_DATA_FILE="$TEMP/cn-test.json" "$JAVA_HOME/bin/java.exe" -jar target/campus-navigator-1.0.0.jar
#   cd frontend && npm run start
(cd frontend && E2E_ALLOW_DATA_CHANGES=1 E2E_BROWSER=chrome npm run e2e)
# UI scan: AXE_PATH points to axe-core's axe.min.js (install axe-core outside the project)
AXE_PATH=/path/to/axe.min.js node presentation_research/tools/ui-tests.js

# Charts, metric files and tables (MERMAID_JS optional, renders the diagrams)
node presentation_research/tools/build-package.js
```
Stop the test servers afterwards. Stopping `npm run start` can leave its `node` process on port 3000.

The first command (build, tests and coverage) was run exactly as written as a final check: 37 of 37 passed, build success, 44 s (`evidence/final_build.log`).

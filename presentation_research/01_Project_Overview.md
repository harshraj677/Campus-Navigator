# 01. Project Overview

**Title:** AI-Based Campus Walking Navigation System Using A* Search (Campus Navigator)

Data collected on 17 December 2026. Evidence tags used in every file are defined in [16_Evidence_and_Execution_Log.md](16_Evidence_and_Execution_Log.md).

## Problem
A new student or visitor knows the destination but not the shortest walk to it, and a path may be closed. The system finds the shortest walking route on a campus graph, avoids blocked paths and shows how A* reached the answer.

## Objectives
1. Model a campus as a weighted graph.
2. Find shortest walking routes with a hand-written A* search.
3. Recalculate when paths are blocked or locations closed.
4. Show the search step by step from the real execution trace.
5. Let a user add, edit and remove locations and paths.

## What exists (VERIFIED BY EXECUTION)
| Page | Behaviour observed in the browser |
|---|---|
| Overview | Map with markers, server status, quick route planner that returns a route |
| Campus Navigation | Find, swap, clear; alternative route; block a path from the list or the map; detour notice; reset; "no route" explanation |
| Campus Locations | Search, category filter, empty state, add with form validation, view, edit, delete; markup typed into a name is shown as text |
| A* Visualizer | Step forward and back, play, pause, reset, speed; ends at the route or at an empty queue; cannot start without a start location |
| About | Loads and describes the project |
| All pages | Collapsible sidebar, mobile menu (closes with Escape), loading state, retry button when the server is down |

Evidence: `evidence/e2e_chrome.log` (57 passed, 0 failed), `screenshots/`.

## Status
**Ready for academic demonstration with limitations.** The campus data is an illustrative sample, not PESITM. The application has no login, so anyone who can reach the server can edit the campus. See [13_Limitations_Ethics_Future_Work.md](13_Limitations_Ethics_Future_Work.md).

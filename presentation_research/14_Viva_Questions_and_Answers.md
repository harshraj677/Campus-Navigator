# 14. Viva Questions and Answers

**1. What problem do you solve?** Finding the shortest walk between two campus places, avoiding blocked paths.

**2. Why is this AI?** It uses informed search: a heuristic guides exploration towards the goal. It is not machine learning.

**3. What type of agent is it?** A goal-based search agent that minimises path cost.

**4. Give the PEAS.** Performance: shortest distance, goal reached, blocks avoided. Environment: campus graph. Actuators: displayed route and directions. Sensors: chosen start and goal, current graph data.

**5. Is the environment static?** Static during one search, which uses an unchanging copy of the graph. Edits affect the next request.

**6. Define the state space and actions.** States are locations; actions are walking an open path to an open neighbour.

**7. What is g(n)?** Metres from the start to n along the best route found so far.

**8. What is h(n)?** Straight-line distance from n to the goal.

**9. What is f(n)?** g + h; the queue expands the lowest first.

**10. Why is h admissible?** No walk can be shorter than the straight line, and the code rejects any path claiming to be.

**11. What is consistency?** h(n) ≤ length(n, m) + h(m). It means a node's cost is final when first removed.

**12. What if h overestimated?** The first route found might not be the shortest.

**13. What if h = 0?** It becomes uniform cost search: still optimal, more nodes expanded (9.00 against 3.71 on average in our sample).

**14. A* or Dijkstra?** Both optimal here. A* uses the goal's position and expanded 40 to 65% fewer nodes on the graphs we tested.

**15. Is A* always faster?** No. At 50 nodes its mean time with trace was higher, though its median was lower.

**16. Why a priority queue?** To take the lowest f quickly.

**17. How do you handle an improved route to a queued node?** Push a new entry and skip the outdated one when it comes out.

**18. When do you test for the goal?** When the node is removed from the queue, which preserves optimality.

**19. How is the path rebuilt?** Follow parent links from goal to start and reverse.

**20. How are ties broken?** Lower h, then location id, so results repeat exactly (100 identical requests in TC17).

**21. How do blocked paths work?** The search skips them. The original data stays; reset restores it.

**22. What if there is no route?** The queue empties and the app says so.

**23. How is the alternative route found?** Remove each path of the best route in turn, run A* again, keep the shortest. That is the second-shortest loop-free route.

**24. How do you know the answers are right?** Compared with a separate Dijkstra: 240 pairs, 6,720 blocked cases and 5,000 random queries, no mismatch. That is testing, not proof.

**25. Time and space complexity?** Theoretically O((V + E) log V) time and O(V + E) memory for the search; the trace adds more.

**26. Why Java and Next.js?** Java for the algorithm and API with typed, testable code; Next.js with TypeScript for the pages. Leaflet draws the schematic map.

**27. How do frontend and backend talk?** JSON over HTTP; CORS allows only the frontend's origin in browsers.

**28. Where is data stored?** A JSON file; the bundled sample is never overwritten.

**29. How many tests?** 37 Java tests, 35 API cases and 57 browser checks, all passing in the final runs.

**30. What bugs did testing find?** An incomplete data file could start a broken server, and one text colour failed contrast. Both were fixed and retested.

**31. Is it secure?** No login. It is suitable for a local demonstration, not for open deployment.

**32. Is this your college's map?** No. It is a sample; a survey is needed.

**33. Can it be used indoors or with GPS?** Not in this version.

**34. Biggest next step?** Real surveyed data, then login and step-free routing.

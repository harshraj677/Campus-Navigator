# Viva Preparation

## AI and A\*

**1. Why did you use A\*?**
We need the shortest route between one start and one destination, and we know where each place is. A\* uses that position knowledge to search towards the goal, and still guarantees a shortest route when the heuristic is consistent.

**2. Why is this an AI project?**
Route finding is formulated as state-space search, a core AI problem-solving method: states (locations), actions (walking a path), a goal test, a path cost and a heuristic. A\* is an informed search. There is no machine learning, and we do not claim any.

**3. What is a heuristic?**
An estimate of the remaining cost that guides the search. Ours is the straight-line distance to the destination.

**4. What are g(n), h(n) and f(n)?**
g is the distance walked from the start to n. h is the estimated distance from n to the destination. f = g + h is the estimated length of the whole route through n.

**5. What is an admissible heuristic?**
One that never overestimates the true remaining cost. A straight line is the shortest possible distance, so ours is admissible.

**6. What is a consistent heuristic?**
`h(n) <= cost(n, m) + h(m)` for every edge. It means f never decreases along a path, so a node's cost is final when first expanded. It implies admissibility.

**7. How do you guarantee the heuristic stays admissible when data is edited?**
The graph rejects any path shorter than the straight line between its ends, when loading and on every edit.

**8. What if the heuristic overestimated?**
A\* might finish sooner but could return a route that is not the shortest.

**9. What if h(n) = 0?**
A\* becomes Dijkstra's algorithm. We test this: same distances, more nodes expanded.

**10. What is the difference between A\* and Dijkstra?**
Dijkstra orders by g only and spreads outward in all directions. A\* orders by g + h and favours nodes towards the goal. On our sample A\* expanded 3.71 nodes on average against 9.00.

**11. How is it different from greedy best-first search?**
Greedy orders by h only. It is often quick but ignores the distance already walked, so it can return a longer route.

**12. Why not breadth-first or depth-first search?**
Breadth-first minimises the number of paths, not metres. Depth-first gives no shortest-path guarantee.

**13. Is A\* complete and optimal?**
On a finite graph with non-negative costs it is complete: it finds a route if one exists. It is optimal with our consistent heuristic.

## Java implementation

**14. Why PriorityQueue?**
We repeatedly need the node with the smallest f. A binary heap gives O(log n) insertion and removal, where scanning a list costs O(n).

**15. Java's PriorityQueue has no "decrease key". What do you do?**
We add the node again with its better score and ignore the old entry when it comes out.

**16. What are the HashMaps and HashSet for?**
One map holds each node's best g, another its parent. The set holds explored nodes. All give average O(1) lookup.

**17. How is the path reconstructed?**
Follow parent links from the destination back to the start, adding each node at the front of a list.

**18. How are ties broken?**
By lower h (nearer the goal), then by id, so the same input always gives the same result.

**19. How is the graph represented?**
An adjacency list: for each location, its neighbours with length and blocked flag. Paths are undirected, so each appears in both lists.

**20. What is the time complexity?**
O((V + E) log V) for the search. Recording the visualizer's trace adds up to O(V² log V).

## Behaviour

**21. How are blocked paths handled?**
The path stays in the graph with a blocked flag, and A\* skips it. If it was on the usual route, the response also reports how much longer the detour is.

**22. What happens when no route exists?**
The queue empties before the destination is reached. The result is `success: false` with a message.

**23. How is the alternative route found?**
We remove each path of the shortest route in turn, rerun A\*, and keep the best. Any other simple route must avoid at least one of those paths, so this gives exactly the second-shortest.

**24. How do you know the route is the shortest?**
By proof and by test. The consistent heuristic guarantees it, and results match an independent Dijkstra on 200 random graphs and every pair on the sample campus. Testing supports the proof; it does not replace it.

**25. Is the visualization real?**
Yes. The Java search records each step, and the browser only replays that record.

**26. How is walking time calculated?**
Distance ÷ 1.2 m/s, converted to minutes. It is an estimate, not live tracking.

## Engineering and evaluation

**27. Why separate frontend and backend?**
The algorithm stays in Java and can be tested without a browser, and another client, such as a mobile app, could use the same API.

**28. Is it secure?**
Only for local demonstration. Input is validated and other websites are blocked by CORS, but there is no login, so anyone who can reach the server can edit data. CORS is not authentication.

**29. Is this real campus data?**
No. It is an illustrative sample. Real coordinates would be converted to local metres and entered in `campus.json`; we did not invent any.

**30. What are the limitations?**
Sample schematic data, no GPS, a fixed walking speed, no stairs or accessibility information, no authentication, and large trace responses on big graphs.

**31. Would it scale to a larger campus?**
The search would. On a 1,024-node grid it took about 32 ms on our test laptop, but the trace was about 7 MB, so it should become optional.

**32. What would you improve first?**
Survey real data, then add an administrator login.

## Questions to be careful with

- **"Is A\* always faster than Dijkstra?"** Do not say always. It expands no more nodes here and usually fewer; computing h has a cost, and a weak heuristic helps little.
- **"Did you write everything yourself?"** Answer truthfully, following your institution's rules on AI assistance.
- **"Does it use machine learning?"** No.

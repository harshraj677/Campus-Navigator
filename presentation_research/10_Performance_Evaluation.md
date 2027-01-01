# 10. Performance Evaluation

Category: **VERIFIED BY EXECUTION**. Raw data: [benchmark_results.csv](benchmark_results.csv); harness: `tools/Research.java`.

## Conditions and method
- Intel Core Ultra 5 125H (14 cores, 18 threads), 15.4 GB RAM, Windows 11, JDK 25. One laptop, other programs not controlled.
- JVM warmed up first; each query timed 30 times with `System.nanoTime`.
- 16 nodes: the sample campus, all 240 ordered pairs. 50 to 1024 nodes: synthetic near-neighbour graphs (seed 30000 + n), 20 query pairs (seed 40000 + n).
- "app" = the application's class, which records the visualizer trace. "bare" = minimal versions in the harness, without a trace.
- Quote **medians**. Maximums contain JIT and garbage-collection spikes (up to 395 ms).
- "Allocated KB" is memory allocated by the thread, not peak memory in use.

![Search time](charts/search_time.png)

## Full results
<!--table:bench-->

| Nodes | Paths | Algorithm | Mean ms | Median ms | Min ms | Max ms | Expanded | Visited | Edges examined | Distance m | Trace KB | Allocated KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 16 | 28 | app A* (with trace) | 0.0375 | 0.0280 | 0.0067 | 5.2591 | 3.71 | 7.99 | 10.40 | 283.25 | 4.99 | 22.11 |
| 16 | 28 | app h=0 / uniform cost (with trace) | 0.0654 | 0.0451 | 0.0048 | 11.5778 | 9.00 | 12.28 | 29.23 | 283.25 | 11.36 | 50.16 |
| 16 | 28 | bare A* (no trace) | 0.0054 | 0.0033 | 0.0009 | 3.9882 | 3.71 | 7.99 | 10.40 | 283.25 | 0.00 | 2.03 |
| 16 | 28 | bare Dijkstra (no trace) | 0.0098 | 0.0062 | 0.0007 | 4.4424 | 9.00 | 12.28 | 29.23 | 283.25 | 0.00 | 3.55 |
| 50 | 105 | app A* (with trace) | 0.1772 | 0.0876 | 0.0172 | 23.0844 | 11.70 | 17.90 | 46.85 | 400.75 | 17.52 | 67.21 |
| 50 | 105 | app h=0 / uniform cost (with trace) | 0.1464 | 0.1132 | 0.0061 | 4.7918 | 19.70 | 24.45 | 79.60 | 400.75 | 26.25 | 111.00 |
| 50 | 105 | bare A* (no trace) | 0.0096 | 0.0055 | 0.0011 | 0.8026 | 11.70 | 17.90 | 46.85 | 400.75 | 0.00 | 4.58 |
| 50 | 105 | bare Dijkstra (no trace) | 0.0094 | 0.0070 | 0.0004 | 0.3032 | 19.70 | 24.45 | 79.60 | 400.75 | 0.00 | 6.67 |
| 100 | 217 | app A* (with trace) | 0.2219 | 0.1513 | 0.0102 | 3.6445 | 19.35 | 30.35 | 82.20 | 603.09 | 37.11 | 112.75 |
| 100 | 217 | app h=0 / uniform cost (with trace) | 0.4727 | 0.4379 | 0.0219 | 4.8795 | 50.05 | 60.15 | 216.85 | 603.09 | 90.53 | 293.08 |
| 100 | 217 | bare A* (no trace) | 0.0099 | 0.0055 | 0.0005 | 0.3815 | 19.35 | 30.35 | 82.20 | 603.09 | 0.00 | 7.71 |
| 100 | 217 | bare Dijkstra (no trace) | 0.0310 | 0.0287 | 0.0011 | 0.2182 | 50.05 | 60.15 | 216.85 | 603.09 | 0.00 | 16.22 |
| 250 | 527 | app A* (with trace) | 0.7663 | 0.3431 | 0.0155 | 39.4627 | 50.60 | 65.75 | 215.25 | 1055.59 | 127.06 | 309.79 |
| 250 | 527 | app h=0 / uniform cost (with trace) | 1.8596 | 1.4205 | 0.0722 | 15.2176 | 119.65 | 134.10 | 505.35 | 1055.59 | 295.73 | 761.94 |
| 250 | 527 | bare A* (no trace) | 0.0237 | 0.0164 | 0.0010 | 0.2216 | 50.60 | 65.75 | 215.25 | 1055.59 | 0.00 | 17.59 |
| 250 | 527 | bare Dijkstra (no trace) | 0.0616 | 0.0495 | 0.0026 | 0.4587 | 119.65 | 134.10 | 505.35 | 1055.59 | 0.00 | 37.21 |
| 500 | 1071 | app A* (with trace) | 2.9047 | 2.2465 | 0.0894 | 33.8083 | 131.55 | 162.05 | 562.95 | 1853.57 | 468.78 | 896.28 |
| 500 | 1071 | app h=0 / uniform cost (with trace) | 9.3193 | 8.2252 | 0.2986 | 395.1529 | 343.95 | 366.10 | 1474.45 | 1853.57 | 1338.82 | 2618.91 |
| 500 | 1071 | bare A* (no trace) | 0.1205 | 0.0822 | 0.0050 | 5.2740 | 131.55 | 162.05 | 562.95 | 1853.57 | 0.00 | 44.02 |
| 500 | 1071 | bare Dijkstra (no trace) | 0.3311 | 0.3199 | 0.0120 | 4.0583 | 343.95 | 366.10 | 1474.45 | 1853.57 | 0.00 | 104.89 |
| 1024 | 2147 | app A* (with trace) | 6.2246 | 2.5508 | 0.0082 | 70.3455 | 168.70 | 205.80 | 711.65 | 1799.18 | 867.40 | 1303.68 |
| 1024 | 2147 | app h=0 / uniform cost (with trace) | 17.0561 | 10.2051 | 0.0212 | 224.4841 | 481.05 | 510.35 | 2017.80 | 1799.18 | 2747.53 | 4460.58 |
| 1024 | 2147 | bare A* (no trace) | 0.1956 | 0.0684 | 0.0005 | 12.3565 | 168.70 | 205.80 | 711.65 | 1799.18 | 0.00 | 55.73 |
| 1024 | 2147 | bare Dijkstra (no trace) | 0.7063 | 0.3358 | 0.0013 | 17.1491 | 481.05 | 510.35 | 2017.80 | 1799.18 | 0.00 | 143.78 |

<!--/table-->

## Reading the results
- The trace costs most of the time: at 1024 nodes, app A* has a median of 2.55 ms and bare A* 0.068 ms.
- Trace size grows fast: about 5 KB at 16 nodes and 867 KB at 1024 (mean). Making it optional would be the first improvement for a large campus.
- At the sample size every search takes well under a millisecond in this harness.

## End to end
100 requests for Demo 1 over loopback: median 10.55 ms, p95 27.03 ms, maximum 88.59 ms. This includes HTTP and JSON, so it is not algorithm time. The server-side search time for the same query had a median of 1.38 ms over 30 live requests, higher than the warmed benchmark; the two conditions differ.

## Not measured
Load from many users, frontend rendering time, performance on other hardware (**NOT TESTED**). `docs/VIVA_PREPARATION.md` quotes about 32 ms and 7 MB for a 1,024-node grid: **PREVIOUSLY REPORTED, NOT RE-VERIFIED** (a different graph type from the one here).

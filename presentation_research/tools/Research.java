// Algorithm research harness. Uses the application's classes unchanged; writes evidence files.
// Run from backend/ (see 16_Evidence_and_Execution_Log.md for the command).
import com.campusnavigator.algorithm.*;
import com.campusnavigator.model.*;
import com.campusnavigator.repository.CampusDataRepository;
import com.campusnavigator.service.*;
import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.io.File;
import java.lang.management.ManagementFactory;
import java.nio.file.*;
import java.util.*;

public class Research {
    static final ObjectMapper MAPPER = new ObjectMapper();
    static final AStarAlgorithm ASTAR = new AStarAlgorithm(new EuclideanHeuristic());
    static final AStarAlgorithm UCS = new AStarAlgorithm((a, b) -> 0);
    static final Map<String, Object> OUT = new LinkedHashMap<>();
    static final double EPS = 1e-6;

    public static void main(String[] args) throws Exception {
        CampusData campus = MAPPER.readValue(new File("src/main/resources/campus.json"), CampusData.class);
        Path evidence = Path.of(args[0]);
        dataset(campus);
        sampleCorrectness(campus);
        randomGraphs();
        alternatives(campus);
        heuristic(campus);
        loaderValidation(campus);
        benchmarks(campus, evidence.getParent().resolve("benchmark_results.csv"));
        MAPPER.writerWithDefaultPrettyPrinter().writeValue(evidence.resolve("algorithm_research.json").toFile(), OUT);
        System.out.println("done");
    }

    // ---------------- independent reference (built from raw data, not from CampusGraph) ----------------
    static Map<String, Map<String, Double>> adjacency(CampusData d) {
        Map<String, Node> nodes = new HashMap<>();
        d.locations().forEach(n -> nodes.put(n.id(), n));
        Map<String, Map<String, Double>> adj = new HashMap<>();
        d.locations().forEach(n -> adj.put(n.id(), new TreeMap<>()));
        for (Edge e : d.paths()) {
            Node a = nodes.get(e.from()), b = nodes.get(e.to());
            if (e.blocked() || !a.available() || !b.available()) continue;
            double w = e.distance() != null ? e.distance() : Math.sqrt(Math.pow(a.x() - b.x(), 2) + Math.pow(a.y() - b.y(), 2));
            adj.get(a.id()).put(b.id(), w);
            adj.get(b.id()).put(a.id(), w);
        }
        return adj;
    }

    static Map<String, Double> dijkstraAll(Map<String, Map<String, Double>> adj, String source) {
        Map<String, Double> dist = new HashMap<>();
        dist.put(source, 0.0);
        PriorityQueue<Map.Entry<String, Double>> q = new PriorityQueue<>(Map.Entry.comparingByValue());
        q.add(Map.entry(source, 0.0));
        while (!q.isEmpty()) {
            var top = q.poll();
            if (top.getValue() > dist.get(top.getKey())) continue;
            for (var n : adj.get(top.getKey()).entrySet()) {
                double t = top.getValue() + n.getValue();
                if (t < dist.getOrDefault(n.getKey(), Double.MAX_VALUE)) {
                    dist.put(n.getKey(), t);
                    q.add(Map.entry(n.getKey(), t));
                }
            }
        }
        return dist;
    }

    /** Returns null when the A* result agrees with the reference, else a description. */
    static String verify(Map<String, Map<String, Double>> adj, Double expected, PathResult r, String s, String t) {
        if ((expected != null) != r.success()) return s + "->" + t + " reachability differs";
        if (!r.success()) return r.path().isEmpty() ? null : s + "->" + t + " failure carries a path";
        if (Math.abs(expected - r.totalDistance()) > EPS) return s + "->" + t + " distance " + r.totalDistance() + " vs " + expected;
        if (!r.path().get(0).equals(s) || !r.path().get(r.path().size() - 1).equals(t)) return s + "->" + t + " wrong ends";
        double sum = 0;
        for (int i = 1; i < r.path().size(); i++) {
            Double w = adj.get(r.path().get(i - 1)).get(r.path().get(i));
            if (w == null) return s + "->" + t + " uses a missing or blocked edge";
            sum += w;
        }
        if (Math.abs(sum - r.totalDistance()) > EPS) return s + "->" + t + " path length differs from total";
        if (new HashSet<>(r.path()).size() != r.path().size()) return s + "->" + t + " repeats a node";
        return null;
    }

    static int components(Collection<String> ids, List<Edge> edges) {
        Map<String, String> parent = new HashMap<>();
        ids.forEach(i -> parent.put(i, i));
        java.util.function.UnaryOperator<String> find = x -> { while (!parent.get(x).equals(x)) x = parent.get(x); return x; };
        for (Edge e : edges)
            if (parent.containsKey(e.from()) && parent.containsKey(e.to())) parent.put(find.apply(e.from()), find.apply(e.to()));
        return (int) ids.stream().map(find).distinct().count();
    }

    static void dataset(CampusData d) {
        CampusGraph g = new CampusGraph(d.locations(), d.paths());
        List<String> ids = d.locations().stream().map(Node::id).toList();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("locations", ids.size());
        m.put("paths", d.paths().size());
        m.put("connectedComponents", components(ids, d.paths()));
        m.put("isolatedLocations", ids.stream().filter(i -> g.connectionsOf(i).isEmpty()).toList());
        m.put("duplicateIds", ids.size() - new HashSet<>(ids).size());
        m.put("duplicateNames", ids.size() - d.locations().stream().map(n -> n.name().toLowerCase()).distinct().count());
        m.put("duplicateEdges", d.paths().size() - d.paths().stream().map(Edge::id).distinct().count());
        m.put("selfLoops", d.paths().stream().filter(e -> e.from().equals(e.to())).count());
        m.put("invalidDistances", d.paths().stream().filter(e -> !(g.lengthOf(e) > 0) || !Double.isFinite(g.lengthOf(e))
                || g.lengthOf(e) < g.node(e.from()).straightLineDistanceTo(g.node(e.to())) - EPS).count());
        m.put("invalidCoordinates", d.locations().stream().filter(n -> !Double.isFinite(n.x()) || !Double.isFinite(n.y()) || n.x() < 0 || n.y() < 0).count());
        m.put("locationsMissingInformation", d.locations().stream().filter(n -> n.name() == null || n.name().isBlank()
                || n.category() == null || n.description() == null || n.description().isBlank()).count());
        m.put("explicitDistances", d.paths().stream().filter(e -> e.distance() != null).count());
        m.put("totalLengthM", d.paths().stream().mapToDouble(g::lengthOf).sum());
        IntSummaryStatistics deg = ids.stream().mapToInt(i -> g.connectionsOf(i).size()).summaryStatistics();
        m.put("degreeMin", deg.getMin()); m.put("degreeMax", deg.getMax()); m.put("degreeAvg", deg.getAverage());
        m.put("pathRemovalsThatDisconnect", d.paths().stream()
                .filter(x -> components(ids, d.paths().stream().filter(e -> e != x).toList()) > 1).map(Edge::id).toList());
        m.put("locationRemovalsThatDisconnect", ids.stream()
                .filter(x -> components(ids.stream().filter(i -> !i.equals(x)).toList(), d.paths()) > 1).toList());
        m.put("pathRemovalsTested", d.paths().size());
        m.put("locationRemovalsTested", ids.size());
        OUT.put("dataset", m);
    }

    static void sampleCorrectness(CampusData d) {
        List<String> ids = d.locations().stream().map(Node::id).toList();
        CampusGraph g = new CampusGraph(d.locations(), d.paths());
        Map<String, Map<String, Double>> adj = adjacency(d);
        List<String> mismatches = new ArrayList<>();
        int open = 0, fChecks = 0, hFail = 0, gFail = 0, orderFail = 0, fFail = 0, closedFail = 0;
        for (String s : ids) {
            Map<String, Double> ref = dijkstraAll(adj, s);
            for (String t : ids) {
                if (s.equals(t)) continue;
                PathResult r = ASTAR.findPath(g, s, t);
                String problem = verify(adj, ref.get(t), r, s, t);
                if (problem != null) mismatches.add(problem);
                open++;
                double lastF = 0;
                for (AlgorithmStep step : r.trace()) {
                    var c = step.current();
                    if (c == null || step.type() == AlgorithmStep.Type.INITIALIZE) continue;
                    fChecks++;
                    Node n = g.node(c.nodeId()), goal = g.node(t);
                    if (Math.abs(c.h() - Math.sqrt(Math.pow(goal.x() - n.x(), 2) + Math.pow(goal.y() - n.y(), 2))) > EPS) hFail++;
                    if (Math.abs(c.f() - c.g() - c.h()) > EPS) fFail++;
                    if (Math.abs(c.g() - ref.get(c.nodeId())) > EPS) gFail++;
                    if (c.f() < lastF - EPS) orderFail++;
                    lastF = c.f();
                }
                if (new HashSet<>(r.exploredNodes()).size() != r.exploredNodes().size()) closedFail++;
            }
        }
        int blockedCases = 0; List<String> blockedMismatch = new ArrayList<>(); int unreachableWhenBlocked = 0;
        for (Edge blocked : d.paths()) {
            CampusData bd = d.withPaths(d.paths().stream().map(e -> e == blocked ? e.withBlocked(true) : e).toList());
            CampusGraph bg = new CampusGraph(bd.locations(), bd.paths());
            Map<String, Map<String, Double>> badj = adjacency(bd);
            for (String s : ids) {
                Map<String, Double> ref = dijkstraAll(badj, s);
                for (String t : ids) {
                    if (s.equals(t)) continue;
                    PathResult r = ASTAR.findPath(bg, s, t);
                    String problem = verify(badj, ref.get(t), r, s, t);
                    if (problem != null) blockedMismatch.add(blocked.id() + ": " + problem);
                    if (!r.success()) unreachableWhenBlocked++;
                    blockedCases++;
                }
            }
        }
        int admissible = 0, admFail = 0, consistent = 0, conFail = 0;
        for (String goal : ids) {
            Map<String, Double> toGoal = dijkstraAll(adj, goal);
            for (String n : ids) {
                double h = g.node(n).straightLineDistanceTo(g.node(goal));
                admissible++;
                if (h > toGoal.get(n) + EPS) admFail++;
                for (var e : adj.get(n).entrySet()) {
                    consistent++;
                    if (h > e.getValue() + g.node(e.getKey()).straightLineDistanceTo(g.node(goal)) + EPS) conFail++;
                }
            }
        }
        OUT.put("sampleCorrectness", new LinkedHashMap<>(Map.of(
                "orderedPairs", open, "mismatches", mismatches,
                "singleBlockedPathCases", blockedCases, "blockedMismatches", blockedMismatch,
                "unreachableWhenOnePathBlocked", unreachableWhenBlocked,
                "traceInvariants", Map.of("expansionsChecked", fChecks, "hFormulaFailures", hFail, "fSumFailures", fFail,
                        "gNotOptimalAtExpansion", gFail, "fOrderViolations", orderFail, "duplicateExpansions", closedFail),
                "admissibility", Map.of("checks", admissible, "violations", admFail),
                "consistency", Map.of("checks", consistent, "violations", conFail))));
    }

    // ---------------- synthetic graphs ----------------
    /** Random points joined to near neighbours (spanning tree first unless disconnected is allowed). */
    static CampusData randomData(int n, long seed, double blockedShare, boolean alwaysConnected) {
        Random r = new Random(seed);
        double side = Math.sqrt(n) * 80;
        List<Node> nodes = new ArrayList<>();
        for (int i = 0; i < n; i++)
            nodes.add(new Node("n" + i, "Node " + i, Category.FACILITY, "", r.nextDouble() * side, r.nextDouble() * side, true, false));
        Map<String, Edge> edges = new LinkedHashMap<>();
        java.util.function.BiConsumer<Integer, Integer> join = (a, b) -> {
            double len = nodes.get(a).straightLineDistanceTo(nodes.get(b)) * (1 + 0.3 * r.nextDouble());
            edges.putIfAbsent(Edge.idOf("n" + a, "n" + b), new Edge("n" + a, "n" + b, Math.max(len, 0.001), r.nextDouble() < blockedShare));
        };
        for (int i = 0; i < n; i++) {
            final int a = i;
            if (alwaysConnected && i > 0) {
                int best = 0;
                for (int j = 1; j < i; j++)
                    if (nodes.get(a).straightLineDistanceTo(nodes.get(j)) < nodes.get(a).straightLineDistanceTo(nodes.get(best))) best = j;
                join.accept(a, best);
            }
            int degree = alwaysConnected ? 3 : 1 + r.nextInt(2);
            nodes.stream().filter(o -> !o.id().equals("n" + a))
                    .sorted(Comparator.comparingDouble(o -> o.straightLineDistanceTo(nodes.get(a))))
                    .limit(degree).forEach(o -> join.accept(a, Integer.parseInt(o.id().substring(1))));
        }
        return new CampusData("synthetic", "", nodes, new ArrayList<>(edges.values()));
    }

    static void randomGraphs() {
        int graphs = 500, queries = 0, unreachable = 0; List<String> mismatches = new ArrayList<>();
        for (int i = 0; i < graphs; i++) {
            long seed = 10_000 + i;
            Random r = new Random(seed * 31);
            int n = 5 + r.nextInt(196);
            CampusData d = randomData(n, seed, 0.1, i % 2 == 0);
            CampusGraph g = new CampusGraph(d.locations(), d.paths());
            Map<String, Map<String, Double>> adj = adjacency(d);
            for (int q = 0; q < 10; q++) {
                String s = "n" + r.nextInt(n), t = "n" + r.nextInt(n);
                PathResult res = ASTAR.findPath(g, s, t);
                String problem = verify(adj, dijkstraAll(adj, s).get(t), res, s, t);
                if (problem != null) mismatches.add("seed " + seed + ": " + problem);
                if (!res.success()) unreachable++;
                queries++;
            }
        }
        OUT.put("randomGraphs", new LinkedHashMap<>(Map.of("graphs", graphs, "queries", queries, "nodeRange", "5-200",
                "seeds", "10000-10499", "blockedEdgeShare", 0.1, "unreachableQueries", unreachable, "mismatches", mismatches)));
    }

    // ---------------- alternative route ----------------
    static NavigationService service(CampusData d) {
        CampusDataRepository repo = new CampusDataRepository() {
            public CampusData load() { return d; }
            public void save(CampusData data) { }
        };
        return new NavigationService(new CampusGraphService(repo), ASTAR, new DirectionsBuilder(), 1.2);
    }

    static void allSimplePaths(Map<String, Map<String, Double>> adj, String at, String goal, double len, Set<String> seen, List<Double> found) {
        if (at.equals(goal)) { found.add(len); return; }
        seen.add(at);
        for (var e : adj.get(at).entrySet())
            if (!seen.contains(e.getKey())) allSimplePaths(adj, e.getKey(), goal, len + e.getValue(), seen, found);
        seen.remove(at);
    }

    static int[] checkAlternatives(CampusData d, List<String> mismatches, String label) {
        NavigationService nav = service(d);
        Map<String, Map<String, Double>> adj = adjacency(d);
        int pairs = 0, none = 0, ties = 0;
        for (Node a : d.locations()) for (Node b : d.locations()) {
            if (a == b) continue;
            List<Double> all = new ArrayList<>();
            allSimplePaths(adj, a.id(), b.id(), 0, new HashSet<>(), all);
            Collections.sort(all);
            var alt = nav.findAlternativeRoute(a.id(), b.id());
            pairs++;
            if (all.size() < 2) {
                none++;
                if (alt.success()) mismatches.add(label + " " + a.id() + "->" + b.id() + " returned an alternative where none exists");
                continue;
            }
            if (Math.abs(all.get(1) - all.get(0)) < 0.05) ties++;
            if (!alt.success() || Math.abs(Math.round(all.get(1) * 10) / 10.0 - alt.totalDistance()) > 1e-9)
                mismatches.add(label + " " + a.id() + "->" + b.id() + " got " + alt.totalDistance() + " expected " + all.get(1));
            else {
                for (int i = 1; i < alt.path().size(); i++)
                    if (!adj.get(alt.path().get(i - 1)).containsKey(alt.path().get(i))) mismatches.add(label + " invalid edge");
                if (alt.path().equals(nav.findRoute(a.id(), b.id()).path())) mismatches.add(label + " same as shortest");
            }
        }
        return new int[] {pairs, none, ties};
    }

    static void alternatives(CampusData d) {
        List<String> mismatches = new ArrayList<>();
        int[] base = checkAlternatives(d, mismatches, "sample");
        int blockedCases = 0, blockedNone = 0;
        for (Edge x : d.paths()) {
            int[] c = checkAlternatives(d.withPaths(d.paths().stream().map(e -> e == x ? e.withBlocked(true) : e).toList()), mismatches, "blocked " + x.id());
            blockedCases += c[0]; blockedNone += c[1];
        }
        int randomCases = 0, randomNone = 0;
        for (long seed = 20_000; seed < 20_200; seed++) {
            int[] c = checkAlternatives(randomData(4 + (int) (seed % 7), seed, 0.1, seed % 2 == 0), mismatches, "seed " + seed);
            randomCases += c[0]; randomNone += c[1];
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("definition", "second-shortest simple path");
        m.put("samplePairs", base[0]); m.put("samplePairsWithoutAlternative", base[1]); m.put("sampleTiesWithShortest", base[2]);
        m.put("singleBlockedCases", blockedCases); m.put("singleBlockedWithoutAlternative", blockedNone);
        m.put("randomGraphCases", randomCases); m.put("randomWithoutAlternative", randomNone);
        m.put("randomSeeds", "20000-20199"); m.put("mismatches", mismatches);
        OUT.put("alternativeRoute", m);
    }

    static void heuristic(CampusData d) {
        CampusGraph g = new CampusGraph(d.locations(), d.paths());
        int pairs = 0, a = 0, u = 0, fewer = 0, equal = 0, more = 0, costDiff = 0;
        for (Node s : g.nodes()) for (Node t : g.nodes()) {
            if (s == t) continue;
            PathResult x = ASTAR.findPath(g, s.id(), t.id()), y = UCS.findPath(g, s.id(), t.id());
            pairs++; a += x.exploredNodes().size(); u += y.exploredNodes().size();
            if (x.exploredNodes().size() < y.exploredNodes().size()) fewer++;
            else if (x.exploredNodes().size() == y.exploredNodes().size()) equal++; else more++;
            if (Math.abs(x.totalDistance() - y.totalDistance()) > EPS) costDiff++;
        }
        PathResult demoA = ASTAR.findPath(g, "boys_hostel", "cse_lab"), demoU = UCS.findPath(g, "boys_hostel", "cse_lab");
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("pairs", pairs); m.put("aStarExpansionsTotal", a); m.put("zeroHeuristicExpansionsTotal", u);
        m.put("aStarExpansionsMean", (double) a / pairs); m.put("zeroHeuristicExpansionsMean", (double) u / pairs);
        m.put("reductionPercent", 100.0 * (u - a) / u); m.put("pairsFewer", fewer); m.put("pairsEqual", equal); m.put("pairsMore", more);
        m.put("pairsWithDifferentCost", costDiff);
        m.put("demoQuery", Map.of("aStar", demoA.exploredNodes(), "zeroHeuristic", demoU.exploredNodes()));
        OUT.put("heuristic", m);
    }

    /** What happens if campus.json is edited by hand with bad values (the application's own file loader, then the graph build). */
    static void loaderValidation(CampusData d) throws Exception {
        String base = MAPPER.writeValueAsString(d);
        Map<String, java.util.function.Consumer<ObjectNode>> cases = new LinkedHashMap<>();
        java.util.function.Function<ObjectNode, ObjectNode> loc = r -> (ObjectNode) r.get("locations").get(0);
        java.util.function.Function<ObjectNode, ObjectNode> path = r -> (ObjectNode) r.get("paths").get(0);
        cases.put("zero path distance", r -> path.apply(r).put("distance", 0));
        cases.put("negative path distance", r -> path.apply(r).put("distance", -5));
        cases.put("NaN path distance", r -> path.apply(r).put("distance", "NaN"));
        cases.put("infinite path distance", r -> path.apply(r).put("distance", "Infinity"));
        cases.put("duplicate location id", r -> ((ArrayNode) r.get("locations")).add(loc.apply(r).deepCopy()));
        cases.put("duplicate path", r -> ((ArrayNode) r.get("paths")).add(path.apply(r).deepCopy()));
        cases.put("self loop", r -> path.apply(r).put("to", path.apply(r).get("from").asText()));
        cases.put("path to unknown location", r -> path.apply(r).put("to", "ghost"));
        cases.put("duplicate location name", r -> loc.apply(r).put("name", "Library"));
        cases.put("missing location id (unconnected location)", r -> ((ArrayNode) r.get("locations")).addObject()
                .put("name", "No Id").put("category", "FACILITY").put("x", 1).put("y", 1).put("available", true));
        cases.put("missing location name", r -> loc.apply(r).remove("name"));
        cases.put("missing category", r -> loc.apply(r).remove("category"));
        cases.put("missing x and y", r -> ((ArrayNode) r.get("locations")).addObject()
                .put("id", "nowhere").put("name", "Nowhere").put("category", "FACILITY").put("available", true));
        cases.put("negative coordinate", r -> ((ArrayNode) r.get("locations")).addObject()
                .put("id", "neg").put("name", "Neg").put("category", "FACILITY").put("x", -500).put("y", 0).put("available", true));
        List<Map<String, String>> results = new ArrayList<>();
        for (var c : cases.entrySet()) {
            ObjectNode root = (ObjectNode) MAPPER.readTree(base);
            c.getValue().accept(root);
            String outcome, detail = "";
            try {
                Path file = Files.createTempFile("campus", ".json");
                MAPPER.writeValue(file.toFile(), root);
                file.toFile().deleteOnExit();
                CampusData bad = new com.campusnavigator.repository.JsonCampusDataRepository(MAPPER, file.toString()).load();
                new CampusGraph(bad.locations(), bad.paths());
                outcome = "ACCEPTED";
            } catch (Exception e) {
                outcome = "REJECTED";
                detail = String.valueOf(e.getMessage()).split("\n")[0];
            }
            results.add(Map.of("case", c.getKey(), "outcome", outcome, "detail", detail));
        }
        OUT.put("loaderValidation", results);
    }

    // ---------------- benchmarks ----------------
    record Run(double distance, int expanded, int visited, long edges) { }

    /** Bare search with no trace, so A* and Dijkstra can be timed on equal terms. */
    static Run bare(CampusGraph g, String s, String t, boolean useHeuristic) {
        record E(String id, double g, double f) { }
        Node goal = g.node(t);
        PriorityQueue<E> q = new PriorityQueue<>(Comparator.comparingDouble(E::f).thenComparing(E::id));
        Map<String, Double> best = new HashMap<>(); Set<String> closed = new HashSet<>(); Map<String, String> parent = new HashMap<>();
        best.put(s, 0.0); q.add(new E(s, 0, 0)); long examined = 0;
        while (!q.isEmpty()) {
            E cur = q.poll();
            if (!closed.add(cur.id())) continue;
            if (cur.id().equals(t)) return new Run(cur.g(), closed.size(), best.size(), examined);
            for (var c : g.connectionsOf(cur.id())) {
                examined++;
                if (c.blocked() || closed.contains(c.neighbourId())) continue;
                double tentative = cur.g() + c.length();
                if (tentative < best.getOrDefault(c.neighbourId(), Double.MAX_VALUE)) {
                    best.put(c.neighbourId(), tentative); parent.put(c.neighbourId(), cur.id());
                    double h = useHeuristic ? g.node(c.neighbourId()).straightLineDistanceTo(goal) : 0;
                    q.add(new E(c.neighbourId(), tentative, tentative + h));
                }
            }
        }
        return new Run(-1, closed.size(), best.size(), examined);
    }

    static void benchmarks(CampusData campus, Path csv) throws Exception {
        var bean = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        StringBuilder out = new StringBuilder("graph_nodes,graph_paths,graph_type,algorithm,queries,trials_per_query,mean_ms,median_ms,min_ms,max_ms,mean_nodes_expanded,mean_nodes_visited,mean_edges_examined,mean_path_distance_m,mean_trace_kb,mean_allocated_kb\n");
        List<Map<String, Object>> rows = new ArrayList<>();
        String[] names = {"app A* (with trace)", "app h=0 / uniform cost (with trace)", "bare A* (no trace)", "bare Dijkstra (no trace)"};
        for (int size : new int[] {16, 50, 100, 250, 500, 1024}) {
            CampusData d = size == 16 ? campus : randomData(size, 30_000 + size, 0, true);
            CampusGraph g = new CampusGraph(d.locations(), d.paths());
            List<String> ids = d.locations().stream().map(Node::id).toList();
            List<String[]> queries = new ArrayList<>();
            if (size == 16) { for (String s : ids) for (String t : ids) if (!s.equals(t)) queries.add(new String[] {s, t}); }
            else {
                Random r = new Random(40_000 + size);
                while (queries.size() < 20) { String s = ids.get(r.nextInt(size)), t = ids.get(r.nextInt(size)); if (!s.equals(t)) queries.add(new String[] {s, t}); }
            }
            int trials = 30;
            double[] reference = new double[queries.size()];
            for (int alg = 0; alg < 4; alg++) {
                // warm-up so that JIT compilation is not timed
                for (int w = 0; w < (size > 200 ? 5 : 20); w++) for (String[] q : queries) search(alg, g, q);
                List<Double> times = new ArrayList<>();
                double expanded = 0, visited = 0, edges = 0, distance = 0, traceKb = 0, alloc = 0;
                for (int i = 0; i < queries.size(); i++) {
                    String[] q = queries.get(i);
                    for (int k = 0; k < trials; k++) {
                        long before = bean.getCurrentThreadAllocatedBytes(), start = System.nanoTime();
                        Object res = search(alg, g, q);
                        long stop = System.nanoTime();
                        alloc += (bean.getCurrentThreadAllocatedBytes() - before) / 1024.0;
                        times.add((stop - start) / 1e6);
                        if (k > 0) continue;
                        double dist;
                        if (res instanceof PathResult p) {
                            dist = p.totalDistance();
                            expanded += p.exploredNodes().size();
                            Set<String> seen = new HashSet<>();
                            for (AlgorithmStep s : p.trace()) { s.openSet().forEach(x -> seen.add(x.nodeId())); seen.addAll(s.closedSet()); edges += s.neighbours().size(); }
                            visited += seen.size();
                            traceKb += MAPPER.writeValueAsBytes(p.trace()).length / 1024.0;
                        } else {
                            Run run = (Run) res;
                            dist = run.distance(); expanded += run.expanded(); visited += run.visited(); edges += run.edges();
                        }
                        distance += dist;
                        if (alg == 0) reference[i] = dist;
                        else if (Math.abs(reference[i] - dist) > EPS) throw new AssertionError("distance mismatch " + size + " " + names[alg]);
                    }
                }
                Collections.sort(times);
                int n = queries.size();
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("nodes", size); row.put("paths", d.paths().size());
                row.put("graphType", size == 16 ? "sample campus" : "synthetic near-neighbour, seed " + (30_000 + size));
                row.put("algorithm", names[alg]); row.put("queries", n); row.put("trials", trials);
                row.put("meanMs", times.stream().mapToDouble(x -> x).average().orElse(0));
                row.put("medianMs", times.get(times.size() / 2)); row.put("minMs", times.get(0)); row.put("maxMs", times.get(times.size() - 1));
                row.put("expanded", expanded / n); row.put("visited", visited / n); row.put("edges", edges / n);
                row.put("distance", distance / n); row.put("traceKb", traceKb / n); row.put("allocKb", alloc / times.size());
                rows.add(row);
                out.append(String.format(Locale.ROOT, "%d,%d,\"%s\",\"%s\",%d,%d,%.4f,%.4f,%.4f,%.4f,%.2f,%.2f,%.2f,%.2f,%.2f,%.2f%n",
                        size, d.paths().size(), row.get("graphType"), names[alg], n, trials, row.get("meanMs"), row.get("medianMs"),
                        row.get("minMs"), row.get("maxMs"), expanded / n, visited / n, edges / n, distance / n, traceKb / n, alloc / times.size()));
                System.out.println(size + " " + names[alg] + " median " + row.get("medianMs"));
            }
        }
        Files.writeString(csv, out.toString());
        OUT.put("benchmarks", rows);
    }

    static Object search(int alg, CampusGraph g, String[] q) {
        return switch (alg) {
            case 0 -> ASTAR.findPath(g, q[0], q[1]);
            case 1 -> UCS.findPath(g, q[0], q[1]);
            case 2 -> bare(g, q[0], q[1], true);
            default -> bare(g, q[0], q[1], false);
        };
    }
}

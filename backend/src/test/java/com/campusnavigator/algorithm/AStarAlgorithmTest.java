package com.campusnavigator.algorithm;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.campusnavigator.model.AlgorithmStep;
import com.campusnavigator.model.CampusData;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Category;
import com.campusnavigator.model.Edge;
import com.campusnavigator.model.Node;
import com.campusnavigator.model.PathResult;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.OptionalDouble;
import java.util.Random;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class AStarAlgorithmTest {

    private static final double DELTA = 1e-6;

    private final AStarAlgorithm aStar = new AStarAlgorithm(new EuclideanHeuristic());

    private static Node node(String id, double x, double y) {
        return new Node(id, id.toUpperCase(), Category.FACILITY, "", x, y, true, false);
    }

    private static Edge edge(String from, String to) {
        return new Edge(from, to, null, false);
    }

    private static Edge edge(String from, String to, double distance) {
        return new Edge(from, to, distance, false);
    }

    /** A square with a short side (A-B-D, 200 m) and a long side (A-C-D, 260 m). */
    private static CampusGraph square(Edge... extra) {
        List<Edge> edges = new ArrayList<>(List.of(
                edge("a", "b"), edge("b", "d"), edge("a", "c", 130), edge("c", "d", 130)));
        edges.addAll(List.of(extra));
        return new CampusGraph(
                List.of(node("a", 0, 0), node("b", 100, 0), node("c", 0, 100), node("d", 100, 100)),
                edges);
    }

    @Test
    @DisplayName("1. takes the direct path when it is shortest")
    void directShortestPath() {
        PathResult result = aStar.findPath(square(edge("a", "d")), "a", "d");

        assertTrue(result.success());
        assertEquals(List.of("a", "d"), result.path());
        assertEquals(Math.hypot(100, 100), result.totalDistance(), DELTA);
    }

    @Test
    @DisplayName("2. picks the cheapest of several alternative paths")
    void multipleAlternativePaths() {
        PathResult result = aStar.findPath(square(edge("a", "d", 300)), "a", "d");

        assertEquals(List.of("a", "b", "d"), result.path());
        assertEquals(200, result.totalDistance(), DELTA);
    }

    @Test
    @DisplayName("2b. replaces an earlier route when a cheaper one to the same node appears")
    void updatesGScoreWhenBetterPathFound() {
        CampusGraph graph = new CampusGraph(
                List.of(node("s", 0, 0), node("m", 50, 0), node("t", 100, 0), node("g", 200, 0)),
                List.of(edge("s", "t", 190), edge("s", "m"), edge("m", "t"), edge("t", "g")));

        PathResult result = aStar.findPath(graph, "s", "g");

        assertEquals(List.of("s", "m", "t", "g"), result.path());
        assertEquals(200, result.totalDistance(), DELTA);
        assertTrue(result.trace().stream().flatMap(s -> s.neighbours().stream())
                .anyMatch(e -> e.outcome() == AlgorithmStep.Outcome.UPDATED));
    }

    @Test
    @DisplayName("3. reports failure when every route is blocked")
    void noAvailablePath() {
        CampusGraph graph = square().withBlocked(e -> e.touches("d"));

        PathResult result = aStar.findPath(graph, "a", "d");

        assertFalse(result.success());
        assertTrue(result.path().isEmpty());
        assertEquals(0, result.totalDistance(), DELTA);
        assertEquals(AlgorithmStep.Type.NO_PATH,
                result.trace().get(result.trace().size() - 1).type());
    }

    @Test
    @DisplayName("4. never walks along a blocked edge")
    void blockedEdge() {
        CampusGraph graph = square().withBlocked(e -> e.id().equals("a--b"));

        PathResult result = aStar.findPath(graph, "a", "b");

        assertEquals(List.of("a", "c", "d", "b"), result.path());
        assertEquals(360, result.totalDistance(), DELTA);
    }

    @Test
    @DisplayName("5. rejects an unknown source")
    void invalidSource() {
        assertThrows(UnknownLocationException.class, () -> aStar.findPath(square(), "zzz", "d"));
        assertThrows(UnknownLocationException.class, () -> aStar.findPath(square(), null, "d"));
    }

    @Test
    @DisplayName("6. rejects an unknown destination")
    void invalidDestination() {
        assertThrows(UnknownLocationException.class, () -> aStar.findPath(square(), "a", "zzz"));
    }

    @Test
    @DisplayName("7. source equal to destination is a zero-length route")
    void sameSourceAndDestination() {
        PathResult result = aStar.findPath(square(), "a", "a");

        assertTrue(result.success());
        assertEquals(List.of("a"), result.path());
        assertEquals(0, result.totalDistance(), DELTA);
        assertEquals(1, result.exploredNodes().size());
    }

    @Test
    @DisplayName("8. reports failure for a disconnected location")
    void disconnectedLocations() {
        CampusGraph graph = new CampusGraph(
                List.of(node("a", 0, 0), node("b", 10, 0), node("island", 500, 500)),
                List.of(edge("a", "b")));

        PathResult result = aStar.findPath(graph, "a", "island");

        assertFalse(result.success());
        assertEquals(List.of("a", "b"), result.exploredNodes());
    }

    @Test
    @DisplayName("9. finds an alternative after blocking an edge")
    void alternativeRouteAfterBlocking() {
        PathResult before = aStar.findPath(square(), "a", "d");
        PathResult after = aStar.findPath(
                square().withBlocked(e -> e.id().equals("b--d")), "a", "d");

        assertEquals(List.of("a", "b", "d"), before.path());
        assertEquals(List.of("a", "c", "d"), after.path());
        assertEquals(260, after.totalDistance(), DELTA);
    }

    @Test
    @DisplayName("10. matches Dijkstra on 200 random graphs")
    void optimalOnRandomGraphs() {
        Random random = new Random(42);
        for (int trial = 0; trial < 200; trial++) {
            CampusGraph graph = randomGraph(random, 14);
            PathResult result = aStar.findPath(graph, "n0", "n13");
            OptionalDouble expected = DijkstraReference.shortestDistance(graph, "n0", "n13");

            assertEquals(expected.isPresent(), result.success(), "trial " + trial);
            if (expected.isPresent()) {
                assertEquals(expected.getAsDouble(), result.totalDistance(), DELTA, "trial " + trial);
            }
        }
    }

    @Test
    @DisplayName("10b. matches Dijkstra for every pair on the sample campus")
    void optimalOnSampleCampus() throws IOException {
        CampusGraph graph = sampleCampus();
        for (Node from : graph.nodes()) {
            for (Node to : graph.nodes()) {
                PathResult result = aStar.findPath(graph, from.id(), to.id());

                assertTrue(result.success(), from.id() + " -> " + to.id());
                assertEquals(
                        DijkstraReference.shortestDistance(graph, from.id(), to.id()).orElseThrow(),
                        result.totalDistance(), DELTA, from.id() + " -> " + to.id());
            }
        }
    }

    @Test
    @DisplayName("heuristic is consistent: h(n) <= cost(n, m) + h(m)")
    void heuristicIsConsistentOnSampleCampus() throws IOException {
        CampusGraph graph = sampleCampus();
        Heuristic h = new EuclideanHeuristic();
        for (Node goal : graph.nodes()) {
            for (Node n : graph.nodes()) {
                for (CampusGraph.Connection c : graph.connectionsOf(n.id())) {
                    assertTrue(h.estimate(n, goal)
                            <= c.length() + h.estimate(graph.node(c.neighbourId()), goal) + DELTA);
                }
            }
        }
    }

    @Test
    @DisplayName("a path shorter than the straight line is rejected")
    void rejectsInadmissibleEdge() {
        assertThrows(IllegalArgumentException.class, () -> new CampusGraph(
                List.of(node("a", 0, 0), node("b", 100, 0)), List.of(edge("a", "b", 60))));
    }

    @Test
    @DisplayName("closed locations are neither passed through nor routed to")
    void closedLocations() {
        CampusGraph graph = new CampusGraph(
                List.of(node("a", 0, 0),
                        new Node("b", "B", Category.FACILITY, "", 100, 0, false, false),
                        node("c", 0, 100), node("d", 100, 100)),
                List.of(edge("a", "b"), edge("b", "d"), edge("a", "c"), edge("c", "d", 150)));

        assertEquals(List.of("a", "c", "d"), aStar.findPath(graph, "a", "d").path());
        assertFalse(aStar.findPath(graph, "a", "b").success());
    }

    @Test
    @DisplayName("the trace is a faithful record of the search")
    void traceMatchesResult() throws IOException {
        PathResult result = aStar.findPath(sampleCampus(), "boys_hostel", "cse_lab");
        List<AlgorithmStep> trace = result.trace();
        AlgorithmStep last = trace.get(trace.size() - 1);

        assertAll(
                () -> assertEquals(AlgorithmStep.Type.INITIALIZE, trace.get(0).type()),
                () -> assertEquals(AlgorithmStep.Type.GOAL_REACHED, last.type()),
                () -> assertEquals(result.path(), last.currentPath()),
                () -> assertEquals(result.exploredNodes(), last.closedSet()),
                () -> assertEquals(result.exploredNodes(), trace.stream().skip(1)
                        .map(s -> s.current().nodeId()).toList()),
                () -> assertEquals(result.exploredNodes().size(),
                        result.exploredNodes().stream().distinct().count()));
        for (AlgorithmStep step : trace) {
            assertEquals(step.current().g() + step.current().h(), step.current().f(), DELTA);
        }
    }

    @Test
    @DisplayName("the heuristic lets A* expand fewer nodes than uninformed search")
    void heuristicReducesExploration() throws IOException {
        CampusGraph graph = sampleCampus();
        PathResult informed = aStar.findPath(graph, "boys_hostel", "cse_lab");
        PathResult uninformed = new AStarAlgorithm((from, goal) -> 0)
                .findPath(graph, "boys_hostel", "cse_lab");

        assertEquals(uninformed.totalDistance(), informed.totalDistance(), DELTA);
        assertTrue(informed.exploredNodes().size() < uninformed.exploredNodes().size());
    }

    private static CampusGraph sampleCampus() throws IOException {
        try (var in = AStarAlgorithmTest.class.getResourceAsStream("/campus.json")) {
            CampusData data = new ObjectMapper().readValue(in, CampusData.class);
            return new CampusGraph(data.locations(), data.paths());
        }
    }

    private static CampusGraph randomGraph(Random random, int size) {
        List<Node> nodes = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            nodes.add(node("n" + i, random.nextInt(500), random.nextInt(500)));
        }
        List<Edge> edges = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            for (int j = i + 1; j < size; j++) {
                if (random.nextDouble() < 0.2) {
                    double straight = nodes.get(i).straightLineDistanceTo(nodes.get(j));
                    double length = Math.max(1, straight * (1 + random.nextDouble()));
                    edges.add(new Edge("n" + i, "n" + j, length, random.nextDouble() < 0.1));
                }
            }
        }
        return new CampusGraph(nodes, edges);
    }
}

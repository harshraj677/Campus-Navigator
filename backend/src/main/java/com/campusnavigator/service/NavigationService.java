package com.campusnavigator.service;

import com.campusnavigator.algorithm.AStarAlgorithm;
import com.campusnavigator.dto.Detour;
import com.campusnavigator.dto.PathView;
import com.campusnavigator.dto.RecentRoute;
import com.campusnavigator.dto.RouteResponse;
import com.campusnavigator.exception.InvalidRequestException;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Edge;
import com.campusnavigator.model.PathResult;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.IntStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class NavigationService {

    private static final int HISTORY_LIMIT = 8;

    private final CampusGraphService graphService;
    private final AStarAlgorithm aStar;
    private final DirectionsBuilder directions;
    private final double walkingSpeed;

    // Route history lives only as long as the server does.
    private final Deque<RecentRoute> history = new ArrayDeque<>();
    private final Map<String, Integer> destinationCounts = new HashMap<>();

    public NavigationService(CampusGraphService graphService, AStarAlgorithm aStar,
                             DirectionsBuilder directions,
                             @Value("${campus.walking-speed-mps:1.2}") double walkingSpeed) {
        if (walkingSpeed <= 0) {
            throw new IllegalStateException("campus.walking-speed-mps must be positive");
        }
        this.graphService = graphService;
        this.aStar = aStar;
        this.directions = directions;
        this.walkingSpeed = walkingSpeed;
    }

    public RouteResponse findRoute(String source, String destination) {
        requireDifferent(source, destination);
        CampusGraph graph = graphService.graph();
        PathResult result = aStar.findPath(graph, source, destination);
        Detour detour = detour(graph, source, destination, result);
        RouteResponse response =
                response(graph, source, destination, result, result.trace(), detour);
        if (result.success()) {
            remember(graph, response);
        }
        return response;
    }

    /**
     * The second-shortest route. Any other simple path must avoid at least one path of the
     * shortest one, so removing each in turn and keeping the best result is exact.
     */
    public RouteResponse findAlternativeRoute(String source, String destination) {
        requireDifferent(source, destination);
        CampusGraph graph = graphService.graph();
        PathResult best = aStar.findPath(graph, source, destination);
        PathResult alternative = null;
        if (best.success()) {
            List<String> path = best.path();
            alternative = IntStream.range(0, path.size() - 1)
                    .mapToObj(i -> Edge.idOf(path.get(i), path.get(i + 1)))
                    .map(excluded -> aStar.findPath(
                            graph.withBlocked(e -> e.blocked() || e.id().equals(excluded)),
                            source, destination))
                    .filter(PathResult::success)
                    .min(Comparator.comparingDouble(PathResult::totalDistance))
                    .orElse(null);
        }
        if (alternative == null) {
            alternative = new PathResult(false, List.of(), 0, List.of(), List.of(), 0,
                    "There is no alternative route between these locations.");
        }
        // No trace: it was produced on a graph with one path temporarily removed.
        return response(graph, source, destination, alternative, List.of(), null);
    }

    public synchronized List<RecentRoute> recentRoutes() {
        return List.copyOf(history);
    }

    public synchronized int timesRequested(String destinationId) {
        return destinationCounts.getOrDefault(destinationId, 0);
    }

    private static void requireDifferent(String source, String destination) {
        if (Objects.equals(source, destination)) {
            throw new InvalidRequestException("Start and destination must be different locations.");
        }
    }

    /** Explains the effect of blocked paths by comparing with the all-paths-open route. */
    private Detour detour(CampusGraph graph, String source, String destination, PathResult actual) {
        if (graph.edges().stream().noneMatch(Edge::blocked)) {
            return null;
        }
        PathResult normal = aStar.findPath(graph.withBlocked(e -> false), source, destination);
        if (!normal.success()) {
            return null;
        }
        List<PathView> blockedOnNormal = IntStream.range(0, normal.path().size() - 1)
                .mapToObj(i -> Edge.idOf(normal.path().get(i), normal.path().get(i + 1)))
                .map(id -> graph.edge(id).orElseThrow())
                .filter(Edge::blocked)
                .map(edge -> CampusGraphService.view(graph, edge))
                .toList();
        if (blockedOnNormal.isEmpty()) {
            return null;
        }
        Double extra = actual.success()
                ? Rounding.oneDecimal(actual.totalDistance() - normal.totalDistance())
                : null;
        return new Detour(blockedOnNormal, Rounding.oneDecimal(normal.totalDistance()), extra);
    }

    private RouteResponse response(CampusGraph graph, String source, String destination,
                                   PathResult result, List<com.campusnavigator.model.AlgorithmStep> trace,
                                   Detour detour) {
        return new RouteResponse(
                result.success(),
                result.message(),
                source,
                destination,
                result.path(),
                Rounding.oneDecimal(result.totalDistance()),
                Rounding.oneDecimal(result.totalDistance() / walkingSpeed / 60),
                walkingSpeed,
                result.exploredNodes().size(),
                Math.round(result.executionTimeMs() * 1000) / 1000.0,
                result.exploredNodes(),
                directions.build(graph, result.path()),
                detour,
                trace);
    }

    private synchronized void remember(CampusGraph graph, RouteResponse route) {
        // Re-running the latest search (replay, path toggle) is not new activity.
        RecentRoute latest = history.peekFirst();
        boolean repeat = latest != null && latest.source().equals(route.source())
                && latest.destination().equals(route.destination());
        if (repeat) {
            history.removeFirst();
        }
        history.addFirst(new RecentRoute(
                route.source(), route.destination(),
                graph.node(route.source()).name(), graph.node(route.destination()).name(),
                route.totalDistance(), route.estimatedTimeMinutes(), Instant.now()));
        while (history.size() > HISTORY_LIMIT) {
            history.removeLast();
        }
        if (!repeat) {
            destinationCounts.merge(route.destination(), 1, Integer::sum);
        }
    }
}

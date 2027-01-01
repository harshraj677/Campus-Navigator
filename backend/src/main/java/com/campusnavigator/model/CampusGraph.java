package com.campusnavigator.model;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Immutable weighted, undirected graph stored as an adjacency list.
 *
 * <p>Construction enforces that no path is shorter than the straight line between its ends.
 * That invariant is what makes the Euclidean heuristic admissible and consistent.
 */
public final class CampusGraph {

    /** One entry in a node's adjacency list. */
    public record Connection(String pathId, String neighbourId, double length, boolean blocked) {
    }

    private static final double TOLERANCE = 1e-6;

    private final Map<String, Node> nodes = new LinkedHashMap<>();
    private final Map<String, Edge> edges = new LinkedHashMap<>();
    private final Map<String, List<Connection>> adjacency = new HashMap<>();

    public CampusGraph(Collection<Node> locations, Collection<Edge> paths) {
        for (Node node : locations) {
            // Hand-edited data files can omit fields, which would otherwise surface later as errors.
            if (isBlank(node.id()) || isBlank(node.name()) || node.category() == null) {
                throw new IllegalArgumentException("A location is missing its id, name or category: "
                        + (isBlank(node.id()) ? node.name() : node.id()));
            }
            if (nodes.putIfAbsent(node.id(), node) != null) {
                throw new IllegalArgumentException("Duplicate location id: " + node.id());
            }
            adjacency.put(node.id(), new ArrayList<>());
        }
        for (Edge edge : paths) {
            addEdge(edge);
        }
        adjacency.values().forEach(list -> list.sort(Comparator.comparing(Connection::neighbourId)));
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private void addEdge(Edge edge) {
        Node from = nodes.get(edge.from());
        Node to = nodes.get(edge.to());
        if (from == null || to == null) {
            throw new IllegalArgumentException("Path refers to an unknown location: " + edge.id());
        }
        if (from.id().equals(to.id())) {
            throw new IllegalArgumentException("A location cannot be connected to itself: " + from.name());
        }
        if (edges.putIfAbsent(edge.id(), edge) != null) {
            throw new IllegalArgumentException("Duplicate path between " + from.name() + " and " + to.name());
        }
        double straight = from.straightLineDistanceTo(to);
        double length = lengthOf(edge);
        if (!Double.isFinite(length) || !Double.isFinite(straight)) {
            throw new IllegalArgumentException(
                    "Path " + from.name() + " - " + to.name() + " has a length that is not a number.");
        }
        if (length < straight - TOLERANCE) {
            throw new IllegalArgumentException(String.format(
                    "Path %s - %s cannot be %.1f m: it is shorter than the straight line (%.1f m).",
                    from.name(), to.name(), length, straight));
        }
        if (length <= 0) {
            throw new IllegalArgumentException(
                    "Path " + from.name() + " - " + to.name() + " must have a positive length.");
        }
        adjacency.get(from.id()).add(new Connection(edge.id(), to.id(), length, edge.blocked()));
        adjacency.get(to.id()).add(new Connection(edge.id(), from.id(), length, edge.blocked()));
    }

    /** Effective walking length of a path: the explicit distance, else the straight line. */
    public double lengthOf(Edge edge) {
        return edge.distance() != null
                ? edge.distance()
                : nodes.get(edge.from()).straightLineDistanceTo(nodes.get(edge.to()));
    }

    public boolean contains(String nodeId) {
        return nodeId != null && nodes.containsKey(nodeId);
    }

    public Node node(String nodeId) {
        Node node = nodes.get(nodeId);
        if (node == null) {
            throw new IllegalArgumentException("Unknown location: " + nodeId);
        }
        return node;
    }

    public Collection<Node> nodes() {
        return Collections.unmodifiableCollection(nodes.values());
    }

    public Collection<Edge> edges() {
        return Collections.unmodifiableCollection(edges.values());
    }

    public Optional<Edge> edge(String pathId) {
        return Optional.ofNullable(edges.get(pathId));
    }

    public List<Connection> connectionsOf(String nodeId) {
        return Collections.unmodifiableList(adjacency.getOrDefault(nodeId, List.of()));
    }

    /** A copy of this graph with every path's blocked flag recomputed. */
    public CampusGraph withBlocked(java.util.function.Predicate<Edge> blocked) {
        return new CampusGraph(nodes.values(),
                edges.values().stream().map(edge -> edge.withBlocked(blocked.test(edge))).toList());
    }
}

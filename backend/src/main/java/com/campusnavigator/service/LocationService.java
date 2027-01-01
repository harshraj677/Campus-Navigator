package com.campusnavigator.service;

import com.campusnavigator.dto.LocationMutationResponse;
import com.campusnavigator.dto.LocationRequest;
import com.campusnavigator.exception.ConflictException;
import com.campusnavigator.exception.InvalidRequestException;
import com.campusnavigator.exception.ResourceNotFoundException;
import com.campusnavigator.model.CampusData;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Edge;
import com.campusnavigator.model.Node;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** Adds, edits and removes locations, keeping walking paths in step with them. */
@Service
public class LocationService {

    private final CampusGraphService graphService;

    public LocationService(CampusGraphService graphService) {
        this.graphService = graphService;
    }

    public List<Node> findAll() {
        return graphService.data().locations();
    }

    public Node findById(String id) {
        CampusGraph graph = graphService.graph();
        if (!graph.contains(id)) {
            throw new ResourceNotFoundException("Location '" + id + "' was not found.");
        }
        return graph.node(id);
    }

    public synchronized LocationMutationResponse create(LocationRequest request) {
        String id = request.id() == null || request.id().isBlank()
                ? slug(request.name())
                : request.id();
        if (graphService.graph().contains(id)) {
            throw new ConflictException("A location with id '" + id + "' already exists.");
        }
        requireUniqueName(request.name(), id);
        Node node = toNode(id, request);

        graphService.update(data -> {
            List<Node> locations = new ArrayList<>(data.locations());
            locations.add(node);
            List<Edge> paths = new ArrayList<>(data.paths());
            if (request.connections() != null) {
                request.connections().forEach(
                        c -> paths.add(new Edge(id, c.to(), c.distance(), false)));
            }
            return data.withLocations(locations).withPaths(paths);
        });
        return new LocationMutationResponse(node, connectivityWarnings());
    }

    /**
     * Replaces a location. When {@code connections} is null the existing paths are kept;
     * any custom length that has become shorter than the straight line is recalculated.
     */
    public synchronized LocationMutationResponse update(String id, LocationRequest request) {
        findById(id);
        if (request.id() != null && !request.id().isBlank() && !request.id().equals(id)) {
            throw new InvalidRequestException("A location's id cannot be changed.");
        }
        requireUniqueName(request.name(), id);
        Node node = toNode(id, request);
        List<String> warnings = new ArrayList<>();

        graphService.update(data -> {
            List<Node> locations = data.locations().stream()
                    .map(n -> n.id().equals(id) ? node : n)
                    .toList();
            CampusData moved = data.withLocations(locations);
            return moved.withPaths(request.connections() == null
                    ? repairLengths(moved, id, warnings)
                    : replaceConnections(data, id, request.connections()));
        });
        warnings.addAll(connectivityWarnings());
        return new LocationMutationResponse(node, warnings);
    }

    public synchronized LocationMutationResponse delete(String id) {
        Node node = findById(id);
        long removed = graphService.data().paths().stream().filter(e -> e.touches(id)).count();
        graphService.update(data -> data
                .withLocations(data.locations().stream().filter(n -> !n.id().equals(id)).toList())
                .withPaths(data.paths().stream().filter(e -> !e.touches(id)).toList()));

        List<String> warnings = new ArrayList<>();
        if (removed > 0) {
            warnings.add(removed + " connected walking path(s) were removed.");
        }
        warnings.addAll(connectivityWarnings());
        return new LocationMutationResponse(node, warnings);
    }

    private static List<Edge> replaceConnections(CampusData data, String id,
                                                 List<LocationRequest.ConnectionRequest> wanted) {
        Map<String, Edge> existing = data.paths().stream()
                .collect(Collectors.toMap(Edge::id, Function.identity()));
        List<Edge> paths = new ArrayList<>(
                data.paths().stream().filter(e -> !e.touches(id)).toList());
        for (LocationRequest.ConnectionRequest connection : wanted) {
            Edge previous = existing.get(Edge.idOf(id, connection.to()));
            paths.add(new Edge(id, connection.to(), connection.distance(),
                    previous != null && previous.blocked()));
        }
        return paths;
    }

    private static List<Edge> repairLengths(CampusData data, String id, List<String> warnings) {
        Map<String, Node> nodes = data.locations().stream()
                .collect(Collectors.toMap(Node::id, Function.identity()));
        return data.paths().stream().map(edge -> {
            if (!edge.touches(id) || edge.distance() == null) {
                return edge;
            }
            Node from = nodes.get(edge.from());
            Node to = nodes.get(edge.to());
            if (edge.distance() >= from.straightLineDistanceTo(to)) {
                return edge;
            }
            warnings.add("The length of " + from.name() + " - " + to.name()
                    + " was recalculated because the location moved.");
            return new Edge(edge.from(), edge.to(), null, edge.blocked());
        }).toList();
    }

    private List<String> connectivityWarnings() {
        CampusGraph graph = graphService.graph();
        if (graph.nodes().isEmpty()) {
            return List.of();
        }
        Set<String> reached = new HashSet<>();
        Deque<String> pending = new ArrayDeque<>();
        // Start from the best-connected node so the warning names the cut-off locations.
        String root = graph.nodes().stream()
                .map(Node::id)
                .max(java.util.Comparator.comparingInt(n -> graph.connectionsOf(n).size()))
                .orElseThrow();
        pending.add(root);
        reached.add(root);
        while (!pending.isEmpty()) {
            for (CampusGraph.Connection c : graph.connectionsOf(pending.poll())) {
                if (reached.add(c.neighbourId())) {
                    pending.add(c.neighbourId());
                }
            }
        }
        List<String> unreachable = graph.nodes().stream()
                .filter(n -> !reached.contains(n.id()))
                .map(Node::name)
                .toList();
        return unreachable.isEmpty()
                ? List.of()
                : List.of("Not connected to the rest of the campus: "
                        + String.join(", ", unreachable) + ".");
    }

    private void requireUniqueName(String name, String ownId) {
        boolean taken = findAll().stream()
                .anyMatch(n -> !n.id().equals(ownId) && n.name().equalsIgnoreCase(name.trim()));
        if (taken) {
            throw new ConflictException("Another location is already called '" + name.trim() + "'.");
        }
    }

    private static Node toNode(String id, LocationRequest request) {
        return new Node(id, request.name().trim(), request.category(),
                request.description() == null ? "" : request.description().trim(),
                request.x(), request.y(),
                request.available() == null || request.available(),
                request.featured() != null && request.featured());
    }

    private static String slug(String name) {
        String slug = name.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "_")
                .replaceAll("^_+|_+$", "");
        if (slug.isEmpty()) {
            throw new InvalidRequestException("The name must contain letters or numbers.");
        }
        return slug;
    }
}

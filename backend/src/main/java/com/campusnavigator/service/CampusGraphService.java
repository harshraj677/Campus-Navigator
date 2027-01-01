package com.campusnavigator.service;

import com.campusnavigator.dto.PathView;
import com.campusnavigator.exception.InvalidRequestException;
import com.campusnavigator.exception.ResourceNotFoundException;
import com.campusnavigator.model.CampusData;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Edge;
import com.campusnavigator.model.Node;
import com.campusnavigator.repository.CampusDataRepository;
import java.util.Comparator;
import java.util.List;
import java.util.function.UnaryOperator;
import org.springframework.stereotype.Service;

/**
 * Owns the current campus. Every change builds and validates a new graph before it is saved, so
 * readers always see a consistent snapshot and an invalid edit changes nothing.
 */
@Service
public class CampusGraphService {

    private record Snapshot(CampusData data, CampusGraph graph) {
    }

    private final CampusDataRepository repository;
    private volatile Snapshot snapshot;

    public CampusGraphService(CampusDataRepository repository) {
        this.repository = repository;
        CampusData data = repository.load();
        this.snapshot = new Snapshot(data, new CampusGraph(data.locations(), data.paths()));
    }

    public CampusData data() {
        return snapshot.data();
    }

    public CampusGraph graph() {
        return snapshot.graph();
    }

    public synchronized CampusData update(UnaryOperator<CampusData> change) {
        CampusData updated = change.apply(snapshot.data());
        CampusGraph graph;
        try {
            graph = new CampusGraph(updated.locations(), updated.paths());
        } catch (IllegalArgumentException e) {
            throw new InvalidRequestException(e.getMessage());
        }
        repository.save(updated);
        snapshot = new Snapshot(updated, graph);
        return updated;
    }

    public List<PathView> paths() {
        CampusGraph graph = graph();
        return graph.edges().stream()
                .map(edge -> view(graph, edge))
                .sorted(Comparator.comparing(PathView::fromName).thenComparing(PathView::toName))
                .toList();
    }

    public synchronized PathView setBlocked(String pathId, boolean blocked) {
        if (graph().edge(pathId).isEmpty()) {
            throw new ResourceNotFoundException("Unknown walking path: '" + pathId + "'.");
        }
        update(data -> data.withPaths(data.paths().stream()
                .map(edge -> edge.id().equals(pathId) ? edge.withBlocked(blocked) : edge)
                .toList()));
        return view(graph(), graph().edge(pathId).orElseThrow());
    }

    public synchronized List<PathView> resetPaths() {
        update(data -> data.withPaths(
                data.paths().stream().map(edge -> edge.withBlocked(false)).toList()));
        return paths();
    }

    public static PathView view(CampusGraph graph, Edge edge) {
        Node from = graph.node(edge.from());
        Node to = graph.node(edge.to());
        return new PathView(edge.id(), from.id(), to.id(), from.name(), to.name(),
                // Custom lengths are returned exactly, so that saving them again is lossless.
                edge.distance() != null ? edge.distance() : Rounding.oneDecimal(graph.lengthOf(edge)),
                edge.distance() != null, edge.blocked(),
                !from.available() || !to.available());
    }
}

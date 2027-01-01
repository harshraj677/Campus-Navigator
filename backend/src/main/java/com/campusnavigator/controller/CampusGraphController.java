package com.campusnavigator.controller;

import com.campusnavigator.dto.GraphResponse;
import com.campusnavigator.dto.PathRequest;
import com.campusnavigator.dto.PathView;
import com.campusnavigator.model.CampusData;
import com.campusnavigator.service.CampusGraphService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CampusGraphController {

    private final CampusGraphService graphService;

    public CampusGraphController(CampusGraphService graphService) {
        this.graphService = graphService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "UP",
                "locations", graphService.graph().nodes().size(),
                "paths", graphService.graph().edges().size());
    }

    @GetMapping("/graph")
    public GraphResponse graph() {
        CampusData data = graphService.data();
        return new GraphResponse(data.campusName(), data.notice(), data.locations(),
                graphService.paths());
    }

    @GetMapping("/paths")
    public List<PathView> paths() {
        return graphService.paths();
    }

    @PostMapping("/paths/block")
    public PathView block(@Valid @RequestBody PathRequest request) {
        return graphService.setBlocked(request.pathId(), true);
    }

    @PostMapping("/paths/unblock")
    public PathView unblock(@Valid @RequestBody PathRequest request) {
        return graphService.setBlocked(request.pathId(), false);
    }

    @PostMapping("/paths/reset")
    public List<PathView> reset() {
        return graphService.resetPaths();
    }
}

package com.campusnavigator.controller;

import com.campusnavigator.dto.PathView;
import com.campusnavigator.dto.StatisticsResponse;
import com.campusnavigator.dto.StatisticsResponse.PopularDestination;
import com.campusnavigator.model.Node;
import com.campusnavigator.service.CampusGraphService;
import com.campusnavigator.service.NavigationService;
import java.util.Comparator;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/statistics")
public class StatisticsController {

    private static final int POPULAR_LIMIT = 5;

    private final CampusGraphService graphService;
    private final NavigationService navigationService;

    public StatisticsController(CampusGraphService graphService,
                                NavigationService navigationService) {
        this.graphService = graphService;
        this.navigationService = navigationService;
    }

    @GetMapping
    public StatisticsResponse statistics() {
        List<Node> locations = graphService.data().locations();
        List<PathView> paths = graphService.paths();
        int blocked = (int) paths.stream().filter(PathView::blocked).count();
        int closed = (int) paths.stream().filter(p -> !p.blocked() && p.closedByLocation()).count();
        double length = paths.stream().mapToDouble(PathView::distance).sum();

        // Most requested first; featured locations fill the list before any routes are planned.
        List<PopularDestination> popular = locations.stream()
                .filter(n -> n.featured() || navigationService.timesRequested(n.id()) > 0)
                .map(n -> new PopularDestination(n.id(), n.name(), n.category().name(),
                        navigationService.timesRequested(n.id())))
                .sorted(Comparator.comparingInt(PopularDestination::timesRequested).reversed()
                        .thenComparing(PopularDestination::name))
                .limit(POPULAR_LIMIT)
                .toList();

        return new StatisticsResponse(
                locations.size(),
                (int) locations.stream().filter(Node::available).count(),
                paths.size(),
                paths.size() - blocked - closed,
                blocked,
                closed,
                Math.round(length),
                popular,
                navigationService.recentRoutes());
    }
}

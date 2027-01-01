package com.campusnavigator.controller;

import com.campusnavigator.dto.RouteRequest;
import com.campusnavigator.dto.RouteResponse;
import com.campusnavigator.service.NavigationService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/navigation")
public class NavigationController {

    private final NavigationService navigationService;

    public NavigationController(NavigationService navigationService) {
        this.navigationService = navigationService;
    }

    @PostMapping("/find-route")
    public RouteResponse findRoute(@Valid @RequestBody RouteRequest request) {
        return navigationService.findRoute(request.source(), request.destination());
    }

    @PostMapping("/alternative-route")
    public RouteResponse alternativeRoute(@Valid @RequestBody RouteRequest request) {
        return navigationService.findAlternativeRoute(request.source(), request.destination());
    }
}

package com.campusnavigator.dto;

import jakarta.validation.constraints.NotBlank;

public record RouteRequest(
        @NotBlank(message = "Choose a start location.") String source,
        @NotBlank(message = "Choose a destination.") String destination) {
}

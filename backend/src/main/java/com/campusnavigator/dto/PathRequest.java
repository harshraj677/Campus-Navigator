package com.campusnavigator.dto;

import jakarta.validation.constraints.NotBlank;

public record PathRequest(@NotBlank(message = "A path id is required.") String pathId) {
}

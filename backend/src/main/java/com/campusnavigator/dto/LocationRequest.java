package com.campusnavigator.dto;

import com.campusnavigator.model.Category;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Create or replace a location. A null connections list leaves existing paths alone on update. */
public record LocationRequest(
        @Pattern(regexp = "^$|^[a-z0-9_]{1,40}$",
                message = "Use lower-case letters, numbers and underscores (40 at most).")
        String id,
        @NotBlank(message = "Name is required.")
        @Size(max = 60, message = "Name can be at most 60 characters.")
        String name,
        @NotNull(message = "Category is required.")
        Category category,
        @Size(max = 240, message = "Description can be at most 240 characters.")
        String description,
        @NotNull(message = "X position is required.")
        @DecimalMin(value = "0", message = "X must be between 0 and 2000.")
        @DecimalMax(value = "2000", message = "X must be between 0 and 2000.")
        Double x,
        @NotNull(message = "Y position is required.")
        @DecimalMin(value = "0", message = "Y must be between 0 and 2000.")
        @DecimalMax(value = "2000", message = "Y must be between 0 and 2000.")
        Double y,
        Boolean available,
        Boolean featured,
        List<@Valid @NotNull ConnectionRequest> connections) {

    public record ConnectionRequest(
            @NotBlank(message = "Choose the connected location.") String to,
            @Positive(message = "Path length must be greater than zero.")
            @DecimalMax(value = "10000", message = "Path length can be at most 10000 m.")
            Double distance) {
    }
}

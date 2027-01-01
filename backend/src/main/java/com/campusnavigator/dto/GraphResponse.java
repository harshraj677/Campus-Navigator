package com.campusnavigator.dto;

import java.util.List;

public record GraphResponse(
        String campusName,
        String notice,
        List<com.campusnavigator.model.Node> locations,
        List<PathView> paths) {
}

package com.campusnavigator.dto;

import com.campusnavigator.model.Node;
import java.util.List;

public record LocationMutationResponse(Node location, List<String> warnings) {
}

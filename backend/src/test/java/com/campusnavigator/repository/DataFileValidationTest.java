package com.campusnavigator.repository;

import static org.junit.jupiter.api.Assertions.assertThrows;

import com.campusnavigator.model.CampusData;
import com.campusnavigator.model.CampusGraph;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.File;
import java.io.IOException;
import java.nio.file.Path;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** A hand-edited data file with a missing field must be refused when it is loaded. */
class DataFileValidationTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @TempDir
    Path folder;

    @ParameterizedTest
    @ValueSource(strings = {"id", "name", "category", "x", "y"})
    void refusesALocationWithAMissingField(String field) throws IOException {
        ObjectNode root = (ObjectNode) mapper.readTree(new File("src/test/resources/campus.json"));
        ((ObjectNode) root.get("locations").get(4)).remove(field);
        File file = folder.resolve("campus.json").toFile();
        mapper.writeValue(file, root);

        assertThrows(IllegalArgumentException.class, () -> {
            CampusData data = new JsonCampusDataRepository(mapper, file.getPath()).load();
            new CampusGraph(data.locations(), data.paths());
        });
    }
}

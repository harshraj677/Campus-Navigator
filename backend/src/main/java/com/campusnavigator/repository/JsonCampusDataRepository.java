package com.campusnavigator.repository;

import com.campusnavigator.model.CampusData;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Repository;

/**
 * Reads the bundled {@code campus.json}, and writes edits to a separate data file.
 * A blank data file setting keeps changes in memory only.
 */
@Repository
public class JsonCampusDataRepository implements CampusDataRepository {

    private final ObjectMapper mapper;
    private final Path dataFile;

    public JsonCampusDataRepository(ObjectMapper mapper,
                                    @Value("${campus.data-file:}") String dataFile) {
        this.mapper = mapper;
        this.dataFile = dataFile.isBlank() ? null : Path.of(dataFile).toAbsolutePath();
    }

    @Override
    public CampusData load() {
        try {
            if (dataFile != null && Files.exists(dataFile)) {
                return parse(mapper.readTree(dataFile.toFile()));
            }
            try (InputStream in = new ClassPathResource("campus.json").getInputStream()) {
                return parse(mapper.readTree(in));
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the campus data", e);
        }
    }

    /** A missing position would silently read as 0, so require it before binding. */
    private CampusData parse(JsonNode root) throws IOException {
        for (JsonNode location : root.path("locations")) {
            if (!location.path("x").isNumber() || !location.path("y").isNumber()) {
                throw new IllegalArgumentException("Location '" + location.path("id").asText()
                        + "' needs numeric x and y positions.");
            }
        }
        return mapper.treeToValue(root, CampusData.class);
    }

    @Override
    public void save(CampusData data) {
        if (dataFile == null) {
            return;
        }
        try {
            Files.createDirectories(dataFile.getParent());
            Path temp = Files.createTempFile(dataFile.getParent(), "campus", ".tmp");
            mapper.writerWithDefaultPrettyPrinter().writeValue(temp.toFile(), data);
            Files.move(temp, dataFile, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not save the campus data", e);
        }
    }
}

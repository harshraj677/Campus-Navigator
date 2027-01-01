package com.campusnavigator;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** End-to-end API tests. A blank data file keeps every change in memory. */
@SpringBootTest(properties = "campus.data-file=")
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class ApiIntegrationTest {

    @Autowired
    private MockMvc mvc;

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
                               String json) throws Exception {
        return mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions route(String source, String destination) throws Exception {
        return send(post("/api/navigation/find-route"),
                "{\"source\":\"%s\",\"destination\":\"%s\"}".formatted(source, destination));
    }

    private static String pathJson(String id) {
        return "{\"pathId\":\"" + id + "\"}";
    }

    @Test
    void healthAndGraph() throws Exception {
        mvc.perform(get("/api/health")).andExpect(jsonPath("$.status").value("UP"));
        mvc.perform(get("/api/graph"))
                .andExpect(jsonPath("$.locations", hasSize(16)))
                .andExpect(jsonPath("$.paths", hasSize(28)));
    }

    @Test
    void locationsCanBeListedAndFetched() throws Exception {
        mvc.perform(get("/api/locations")).andExpect(jsonPath("$", hasSize(16)));
        mvc.perform(get("/api/locations/library"))
                .andExpect(jsonPath("$.name").value("Library"))
                .andExpect(jsonPath("$.category").value("LIBRARY"));
        mvc.perform(get("/api/locations/nowhere"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void locationLifecycleKeepsPathsInSync() throws Exception {
        send(post("/api/locations"), """
                {"name":"Auditorium","category":"FACILITY","x":450,"y":160,
                 "connections":[{"to":"seminar_hall"},{"to":"library","distance":90}]}""")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.location.id").value("auditorium"))
                .andExpect(jsonPath("$.warnings", hasSize(0)));
        mvc.perform(get("/api/paths")).andExpect(jsonPath("$", hasSize(30)));
        route("auditorium", "cse_lab").andExpect(jsonPath("$.success").value(true));

        // Moving far away makes the 90 m path impossible, so it is recalculated.
        send(put("/api/locations/auditorium"),
                "{\"name\":\"Auditorium\",\"category\":\"FACILITY\",\"x\":900,\"y\":160}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.warnings", hasSize(1)));

        mvc.perform(delete("/api/locations/auditorium")).andExpect(status().isOk());
        mvc.perform(get("/api/paths")).andExpect(jsonPath("$", hasSize(28)));
        mvc.perform(get("/api/locations/auditorium")).andExpect(status().isNotFound());
    }

    @Test
    void invalidLocationChangesAreRejectedAndChangeNothing() throws Exception {
        send(post("/api/locations"), "{\"name\":\"\",\"x\":-5}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.category").exists())
                .andExpect(jsonPath("$.fieldErrors.x").exists());
        send(post("/api/locations"),
                "{\"name\":\"library\",\"category\":\"LIBRARY\",\"x\":1,\"y\":1}")
                .andExpect(status().isConflict());
        send(post("/api/locations"), """
                {"name":"Annex","category":"FACILITY","x":900,"y":900,
                 "connections":[{"to":"library","distance":5}]}""")
                .andExpect(status().isBadRequest());
        send(post("/api/locations"), """
                {"name":"Annex","category":"FACILITY","x":1,"y":1,"connections":[{"to":"ghost"}]}""")
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/locations")).andExpect(jsonPath("$", hasSize(16)));
    }

    @Test
    void rejectsUnboundedLengthsAndNumericCategories() throws Exception {
        for (String length : new String[] {"1e999", "1e308", "10001"}) {
            send(post("/api/locations"), """
                    {"name":"Annex","category":"FACILITY","x":1,"y":1,
                     "connections":[{"to":"library","distance":%s}]}""".formatted(length))
                    .andExpect(status().isBadRequest());
        }
        send(post("/api/locations"), "{\"name\":\"Annex\",\"category\":0,\"x\":1,\"y\":1}")
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/locations")).andExpect(jsonPath("$", hasSize(16)));
    }

    @Test
    void findsTheShortestRoute() throws Exception {
        // Hand check: Main Entrance -> Admin Block (90) -> Central Junction (90).
        route("main_entrance", "central_junction")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.path",
                        contains("main_entrance", "admin_block", "central_junction")))
                .andExpect(jsonPath("$.totalDistance").value(180.0))
                .andExpect(jsonPath("$.estimatedTimeMinutes").value(2.5))
                .andExpect(jsonPath("$.directions", hasSize(3)))
                .andExpect(jsonPath("$.algorithmTrace[0].type").value("INITIALIZE"))
                .andExpect(jsonPath("$.detour").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void routeErrors() throws Exception {
        route("library", "library").andExpect(status().isBadRequest());
        route("nowhere", "library").andExpect(status().isNotFound());
        route("library", "nowhere").andExpect(status().isNotFound());
        route("", "library").andExpect(status().isBadRequest());
        send(post("/api/navigation/find-route"), "not json").andExpect(status().isBadRequest());
        mvc.perform(get("/api/navigation/find-route")).andExpect(status().isMethodNotAllowed());
    }

    @Test
    void blockingAPathForcesADetourUntilReset() throws Exception {
        send(post("/api/paths/block"), pathJson("admin_block--central_junction"))
                .andExpect(jsonPath("$.blocked").value(true));

        route("main_entrance", "central_junction")
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.path", not(contains(
                        "main_entrance", "admin_block", "central_junction"))))
                .andExpect(jsonPath("$.detour.blockedPaths[0].id")
                        .value("admin_block--central_junction"))
                .andExpect(jsonPath("$.detour.normalDistance").value(180.0))
                .andExpect(jsonPath("$.detour.extraDistance").isNumber());

        send(post("/api/paths/unblock"), pathJson("admin_block--central_junction"))
                .andExpect(jsonPath("$.blocked").value(false));
        route("main_entrance", "central_junction")
                .andExpect(jsonPath("$.totalDistance").value(180.0));

        send(post("/api/paths/block"), pathJson("admin_block--main_entrance"));
        mvc.perform(post("/api/paths/reset"))
                .andExpect(jsonPath("$[*].blocked", not(hasItem(true))));
        send(post("/api/paths/block"), pathJson("no--such"))
                .andExpect(status().isNotFound());
    }

    @Test
    void reportsNoRouteWhenADestinationIsCutOff() throws Exception {
        send(post("/api/paths/block"), pathJson("cse_lab--sports_complex"));
        send(post("/api/paths/block"), pathJson("main_ground--sports_complex"));

        route("library", "sports_complex")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.path", hasSize(0)))
                .andExpect(jsonPath("$.message").exists())
                .andExpect(jsonPath("$.detour.extraDistance").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void alternativeRouteIsTheSecondShortest() throws Exception {
        send(post("/api/navigation/alternative-route"),
                "{\"source\":\"main_entrance\",\"destination\":\"central_junction\"}")
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.path", not(contains(
                        "main_entrance", "admin_block", "central_junction"))));
    }

    @Test
    void statisticsReflectCurrentData() throws Exception {
        mvc.perform(get("/api/statistics"))
                .andExpect(jsonPath("$.totalLocations").value(16))
                .andExpect(jsonPath("$.totalPaths").value(28))
                .andExpect(jsonPath("$.availablePaths").value(28))
                .andExpect(jsonPath("$.blockedPaths").value(0))
                .andExpect(jsonPath("$.recentRoutes", hasSize(0)));

        send(post("/api/paths/block"), pathJson("admin_block--central_junction"));
        route("boys_hostel", "cse_lab");

        mvc.perform(get("/api/statistics"))
                .andExpect(jsonPath("$.availablePaths").value(27))
                .andExpect(jsonPath("$.blockedPaths").value(1))
                .andExpect(jsonPath("$.recentRoutes[0].destination").value("cse_lab"))
                .andExpect(jsonPath("$.popularDestinations[0].id").value("cse_lab"));
    }

    @Test
    void repeatingASearchIsNotCountedTwice() throws Exception {
        route("boys_hostel", "cse_lab");
        route("boys_hostel", "cse_lab");

        mvc.perform(get("/api/statistics"))
                .andExpect(jsonPath("$.recentRoutes", hasSize(1)))
                .andExpect(jsonPath("$.popularDestinations[0].timesRequested").value(1));
    }

    @Test
    void allowsTheFrontendOrigin() throws Exception {
        mvc.perform(options("/api/locations")
                        .header("Origin", "http://localhost:3000")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:3000"));
    }
}

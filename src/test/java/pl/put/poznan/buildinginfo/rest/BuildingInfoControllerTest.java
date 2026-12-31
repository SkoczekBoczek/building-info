package pl.put.poznan.buildinginfo.rest;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import pl.put.poznan.buildinginfo.app.BuildingInfoApplication;

import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = BuildingInfoApplication.class)
@AutoConfigureMockMvc
class BuildingInfoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void storesBuildingAndReturnsJsonForBuildingLevelAndRoom() throws Exception {
        String building = "{\"id\":2,\"name\":\"Budynek B\",\"levels\":["
                + "{\"id\":3,\"name\":\"Piętro 1\",\"rooms\":["
                + "{\"id\":4,\"name\":\"Biuro\",\"area\":12.5,\"cube\":30.0,"
                + "\"heating\":10.0,\"light\":40.0}]}]}";

        mockMvc.perform(post("/buildings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(building))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").value(2))
                .andExpect(jsonPath("$.area").value(12.5))
                .andExpect(jsonPath("$.cube").value(30.0))
                .andExpect(jsonPath("$.heating").value(10.0))
                .andExpect(jsonPath("$.lightPerArea").value(3.2))
                .andExpect(jsonPath("$.heatingPerCube").value(closeTo(10.0 / 30.0, 1e-9)));

        mockMvc.perform(get("/buildings/2"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.cube").value(30.0))
                .andExpect(jsonPath("$.heating").value(10.0))
                .andExpect(jsonPath("$.heatingPerCube").value(closeTo(10.0 / 30.0, 1e-9)))
                .andExpect(jsonPath("$.levels[0].area").value(12.5))
                .andExpect(jsonPath("$.levels[0].cube").value(30.0))
                .andExpect(jsonPath("$.levels[0].heating").value(10.0))
                .andExpect(jsonPath("$.levels[0].lightPerArea").value(3.2))
                .andExpect(jsonPath("$.levels[0].heatingPerCube").value(closeTo(10.0 / 30.0, 1e-9)));

        mockMvc.perform(get("/buildings/2/levels/3"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.cube").value(30.0))
                .andExpect(jsonPath("$.heating").value(10.0))
                .andExpect(jsonPath("$.heatingPerCube").value(closeTo(10.0 / 30.0, 1e-9)))
                .andExpect(jsonPath("$.rooms[0].area").value(12.5))
                .andExpect(jsonPath("$.rooms[0].cube").value(30.0))
                .andExpect(jsonPath("$.rooms[0].heating").value(10.0))
                .andExpect(jsonPath("$.rooms[0].lightPerArea").value(3.2))
                .andExpect(jsonPath("$.rooms[0].heatingPerCube").value(closeTo(10.0 / 30.0, 1e-9)));

        mockMvc.perform(get("/buildings/2/levels/3/rooms/4"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.name").value("Biuro"))
                .andExpect(jsonPath("$.area").value(12.5))
                .andExpect(jsonPath("$.cube").value(30.0))
                .andExpect(jsonPath("$.heating").value(10.0))
                .andExpect(jsonPath("$.lightPerArea").value(3.2))
                .andExpect(jsonPath("$.heatingPerCube").value(closeTo(10.0 / 30.0, 1e-9)));
    }
    @Test
    void listsStoredBuildingsOrderedById() throws Exception {
        for (int id : new int[]{502, 501}) {
            mockMvc.perform(post("/buildings")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"id\":" + id + ",\"levels\":[]}"))
                    .andExpect(status().isOk());
        }

        mockMvc.perform(get("/buildings"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$[?(@.id == 501 || @.id == 502)].id").value(contains(501, 502)));
    }

    @Test
    void servesGuiAtRootPath() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("index.html"));
    }

    @Test
    void missingBuildingReturnsJsonNotFound() throws Exception {
        mockMvc.perform(get("/buildings/999999"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Building 999999 not found"));
    }

    private static final String HEATING_BUILDING = "{\"id\":20,\"name\":\"Budynek C\",\"levels\":["
            + "{\"id\":21,\"name\":\"Parter\",\"rooms\":["
            + "{\"id\":22,\"name\":\"Kotłownia\",\"area\":10.0,\"cube\":30.0,\"heating\":60.0,\"light\":10.0},"
            + "{\"id\":23,\"name\":\"Biuro\",\"area\":20.0,\"cube\":60.0,\"heating\":60.0,\"light\":10.0}]},"
            + "{\"id\":24,\"name\":\"Piętro\",\"rooms\":["
            + "{\"id\":25,\"name\":\"Serwerownia\",\"area\":10.0,\"cube\":30.0,\"heating\":45.0,\"light\":10.0}]}]}";

    private void storeHeatingBuilding() throws Exception {
        mockMvc.perform(post("/buildings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(HEATING_BUILDING))
                .andExpect(status().isOk());
    }

    @Test
    void returnsRoomsExceedingHeatingNorm() throws Exception {
        storeHeatingBuilding();

        mockMvc.perform(get("/buildings/20/rooms/exceeding-heating-norm").param("norm", "1.0"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].levelId").value(21))
                .andExpect(jsonPath("$[0].roomId").value(22))
                .andExpect(jsonPath("$[0].roomName").value("Kotłownia"))
                .andExpect(jsonPath("$[0].heatingPerCube").value(2.0))
                .andExpect(jsonPath("$[1].levelId").value(24))
                .andExpect(jsonPath("$[1].roomId").value(25))
                .andExpect(jsonPath("$[1].heatingPerCube").value(1.5));
    }

    @Test
    void returnsEmptyListWhenNoRoomExceedsHeatingNorm() throws Exception {
        storeHeatingBuilding();

        mockMvc.perform(get("/buildings/20/rooms/exceeding-heating-norm").param("norm", "100"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void heatingNormSearchForMissingBuildingReturnsJsonNotFound() throws Exception {
        mockMvc.perform(get("/buildings/999998/rooms/exceeding-heating-norm").param("norm", "1.0"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Building 999998 not found"));
    }

    @Test
    void negativeHeatingNormReturnsJsonBadRequest() throws Exception {
        storeHeatingBuilding();

        mockMvc.perform(get("/buildings/20/rooms/exceeding-heating-norm").param("norm", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Heating norm must be a finite, non-negative number"));
    }

    @Test
    void missingHeatingNormReturnsJsonBadRequest() throws Exception {
        storeHeatingBuilding();

        mockMvc.perform(get("/buildings/20/rooms/exceeding-heating-norm"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Missing required parameter 'norm'"));
    }

    @Test
    void nonNumericHeatingNormReturnsJsonBadRequest() throws Exception {
        storeHeatingBuilding();

        mockMvc.perform(get("/buildings/20/rooms/exceeding-heating-norm").param("norm", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Parameter 'norm' has invalid value 'abc'"));
    }

    @Test
    void postedBuildingWithoutLevelsDoesNotCauseServerError() throws Exception {
        mockMvc.perform(post("/buildings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":30,\"name\":\"Bez poziomów\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/buildings/30/rooms/exceeding-heating-norm").param("norm", "1.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void nullEntriesInLevelsOrRoomsDoNotCauseServerError() throws Exception {
        String buildingWithNulls = "{\"id\":31,\"name\":\"Z nullami\",\"levels\":["
                + "null,"
                + "{\"id\":32,\"name\":\"Parter\",\"rooms\":["
                + "null,"
                + "{\"id\":33,\"name\":\"Sala 33\",\"area\":10.0,\"cube\":30.0,\"heating\":60.0,\"light\":100.0}]}]}";

        mockMvc.perform(post("/buildings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(buildingWithNulls))
                .andExpect(status().isOk());

        mockMvc.perform(get("/buildings/31/levels/32"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(32));

        mockMvc.perform(get("/buildings/31/levels/32/rooms/33"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(33));

        mockMvc.perform(get("/buildings/31/levels/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(get("/buildings/31/levels/32/rooms/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }
}

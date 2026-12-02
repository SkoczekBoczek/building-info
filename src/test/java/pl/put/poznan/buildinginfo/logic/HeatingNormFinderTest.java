package pl.put.poznan.buildinginfo.logic;

import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.logging.Level;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HeatingNormFinderTest {

    private final HeatingNormFinder finder = new HeatingNormFinder();

    @Test
    void returnsOnlyRoomsAboveNorm() {
        Room above = new Room(1, "Kotłownia", 10.0, 30.0, 60.0f, 10.0);
        Room below = new Room(2, "Biuro", 20.0, 100.0, 50.0f, 10.0);
        Building building = new Building(1, "Budynek A",
                Collections.singletonList(new Level(10, "Parter", Arrays.asList(above, below))));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertEquals(1, result.size());
        assertEquals(1, result.get(0).getRoomId());
        assertEquals("Kotłownia", result.get(0).getRoomName());
        assertEquals(10, result.get(0).getLevelId());
        assertEquals(2.0, result.get(0).getHeatingPerCube(), 1e-9);
    }

    @Test
    void roomExactlyAtNormIsNotReturned() {
        Room atNorm = new Room(1, "Sala", 10.0, 30.0, 30.0f, 10.0);
        Building building = new Building(1, "Budynek A",
                Collections.singletonList(new Level(10, "Parter", Collections.singletonList(atNorm))));

        assertTrue(finder.findRoomsExceedingNorm(building, 1.0).isEmpty());
    }

    @Test
    void searchesAllLevelsAndKeepsOrder() {
        Room groundRoom = new Room(1, "Sala 1", 10.0, 30.0, 60.0f, 10.0);
        Room upperRoom = new Room(2, "Sala 2", 10.0, 30.0, 45.0f, 10.0);
        Building building = new Building(1, "Budynek A", Arrays.asList(
                new Level(10, "Parter", Collections.singletonList(groundRoom)),
                new Level(11, "Piętro", Collections.singletonList(upperRoom))));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertEquals(2, result.size());
        assertEquals(1, result.get(0).getRoomId());
        assertEquals(10, result.get(0).getLevelId());
        assertEquals(2, result.get(1).getRoomId());
        assertEquals(11, result.get(1).getLevelId());
        assertEquals(1.5, result.get(1).getHeatingPerCube(), 1e-9);
    }

    @Test
    void zeroNormReturnsEveryRoomWithPositiveHeating() {
        Room heated = new Room(1, "Ogrzewany", 10.0, 30.0, 0.5f, 10.0);
        Room unheated = new Room(2, "Nieogrzewany", 10.0, 30.0, 0.0f, 10.0);
        Building building = new Building(1, "Budynek A",
                Collections.singletonList(new Level(10, "Parter", Arrays.asList(heated, unheated))));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 0.0);

        assertEquals(1, result.size());
        assertEquals(1, result.get(0).getRoomId());
    }

    @Test
    void skipsRoomsWithUnusableData() {
        Room valid = new Room(1, "Poprawny", 10.0, 30.0, 60.0f, 10.0);
        Room zeroCube = new Room(2, "Zerowa kubatura", 5.0, 0.0, 100.0f, 10.0);
        Room negativeCube = new Room(3, "Ujemna kubatura", 5.0, -30.0, 100.0f, 10.0);
        Room nanCube = new Room(4, "NaN", 5.0, Double.NaN, 100.0f, 10.0);
        Room infiniteHeating = new Room(5, "Inf", 5.0, 30.0, Float.POSITIVE_INFINITY, 10.0);
        Room nanHeating = new Room(6, "NaN ogrzewanie", 5.0, 30.0, Float.NaN, 10.0);
        Level level = new Level(10, "Parter",
                Arrays.asList(null, valid, zeroCube, negativeCube, nanCube, infiniteHeating, nanHeating));
        Building building = new Building(1, "Budynek A", Arrays.asList(null, level));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertEquals(1, result.size());
        assertEquals(1, result.get(0).getRoomId());
    }

    @Test
    void emptyBuildingAndEmptyLevelReturnEmptyList() {
        assertTrue(finder.findRoomsExceedingNorm(
                new Building(1, "Pusty", Collections.emptyList()), 1.0).isEmpty());
        assertTrue(finder.findRoomsExceedingNorm(
                new Building(1, "Pusty poziom",
                        Collections.singletonList(new Level(10, "Parter", Collections.emptyList()))), 1.0).isEmpty());
    }

    @Test
    void nullLevelsListReturnsEmptyList() {
        Building building = new Building(1, "Bez poziomów", null);
        assertTrue(finder.findRoomsExceedingNorm(building, 1.0).isEmpty());
    }

    @Test
    void nullRoomsListIsSkipped() {
        Room valid = new Room(1, "Sala", 10.0, 30.0, 60.0f, 10.0);
        Building building = new Building(1, "Budynek A", Arrays.asList(
                new Level(10, "Bez pokoi", null),
                new Level(11, "Parter", Collections.singletonList(valid))));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertEquals(1, result.size());
        assertEquals(11, result.get(0).getLevelId());
    }

    @Test
    void rejectsNullBuilding() {
        assertThrows(IllegalArgumentException.class, () -> finder.findRoomsExceedingNorm(null, 1.0));
    }

    @Test
    void rejectsNegativeAndNonFiniteNorm() {
        Building building = new Building(1, "Budynek A", Collections.emptyList());

        assertThrows(IllegalArgumentException.class, () -> finder.findRoomsExceedingNorm(building, -0.1));
        assertThrows(IllegalArgumentException.class, () -> finder.findRoomsExceedingNorm(building, Double.NaN));
        assertThrows(IllegalArgumentException.class,
                () -> finder.findRoomsExceedingNorm(building, Double.POSITIVE_INFINITY));
    }
}

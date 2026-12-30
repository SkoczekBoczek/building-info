package pl.put.poznan.buildinginfo.logic;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HeatingNormFinderMockTest {

    private HeatingNormFinder finder;

    @BeforeEach
    void setUp() {
        finder = new HeatingNormFinder();
    }

    @Test
    void findRoomsExceedingNormEvaluatesMockHierarchyAndReturnsOnlyExceedingRooms() {
        Room exceedingRoom = mock(Room.class);
        when(exceedingRoom.getId()).thenReturn(101);
        when(exceedingRoom.getName()).thenReturn("Kotłownia");
        when(exceedingRoom.getCube()).thenReturn(30.0);
        when(exceedingRoom.getHeating()).thenReturn(90.0f);

        Room compliantRoom = mock(Room.class);
        when(compliantRoom.getCube()).thenReturn(60.0);
        when(compliantRoom.getHeating()).thenReturn(60.0f);

        Level level = mock(Level.class);
        when(level.getId()).thenReturn(10);
        when(level.getRooms()).thenReturn(Arrays.asList(exceedingRoom, compliantRoom));

        Building building = mock(Building.class);
        when(building.getId()).thenReturn(1);
        when(building.getLevels()).thenReturn(Collections.singletonList(level));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertEquals(1, result.size());
        assertEquals(10, result.get(0).getLevelId());
        assertEquals(101, result.get(0).getRoomId());
        assertEquals("Kotłownia", result.get(0).getRoomName());
        assertEquals(3.0, result.get(0).getHeatingPerCube(), 1e-9);

        verify(building).getLevels();
        verify(level).getRooms();
        verify(level).getId();
        verify(exceedingRoom, atLeastOnce()).getCube();
        verify(exceedingRoom, atLeastOnce()).getHeating();
        verify(compliantRoom).getCube();
        verify(compliantRoom).getHeating();
        verify(compliantRoom, never()).getName();
    }

    @Test
    void findRoomsExceedingNormSkipsMockRoomWithNonPositiveCube() {
        Room invalidRoom = mock(Room.class);
        when(invalidRoom.getCube()).thenReturn(0.0);
        when(invalidRoom.getHeating()).thenReturn(50.0f);

        Level level = mock(Level.class);
        when(level.getRooms()).thenReturn(Collections.singletonList(invalidRoom));

        Building building = mock(Building.class);
        when(building.getLevels()).thenReturn(Collections.singletonList(level));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertTrue(result.isEmpty());
        verify(invalidRoom).getCube();
        verify(invalidRoom).getHeating();
        verify(invalidRoom, never()).getName();
    }

    @Test
    void findRoomsExceedingNormReturnsEmptyListWhenMockBuildingHasNoLevels() {
        Building building = mock(Building.class);
        when(building.getLevels()).thenReturn(Collections.emptyList());

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertTrue(result.isEmpty());
        verify(building).getLevels();
    }

    @Test
    void findRoomsExceedingNormSkipsEmptyMockLevel() {
        Level emptyLevel = mock(Level.class);
        when(emptyLevel.getRooms()).thenReturn(Collections.emptyList());

        Building building = mock(Building.class);
        when(building.getLevels()).thenReturn(Collections.singletonList(emptyLevel));

        List<HeatingNormExceedance> result = finder.findRoomsExceedingNorm(building, 1.0);

        assertTrue(result.isEmpty());
        verify(building).getLevels();
        verify(emptyLevel).getRooms();
    }

    @Test
    void findRoomsExceedingNormRejectsNegativeNormWithoutCallingMockBuilding() {
        Building building = mock(Building.class);

        assertThrows(IllegalArgumentException.class, () -> finder.findRoomsExceedingNorm(building, -0.5));
        verifyNoInteractions(building);
    }
}

package pl.put.poznan.buildinginfo.rest;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pl.put.poznan.buildinginfo.logic.Building;
import pl.put.poznan.buildinginfo.logic.BuildingRepository;
import pl.put.poznan.buildinginfo.logic.HeatingNormExceedance;
import pl.put.poznan.buildinginfo.logic.HeatingNormFinder;
import pl.put.poznan.buildinginfo.logic.Level;
import pl.put.poznan.buildinginfo.logic.Room;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BuildingInfoControllerMockTest {

    @Mock
    private BuildingRepository buildingRepository;

    @Mock
    private HeatingNormFinder heatingNormFinder;

    private BuildingInfoController controller;

    @BeforeEach
    void setUp() {
        controller = new BuildingInfoController(buildingRepository, heatingNormFinder);
    }

    @Test
    void getBuildingsReturnsAllBuildingsFromMockRepository() {
        List<Building> buildings = Arrays.asList(mock(Building.class), mock(Building.class));
        when(buildingRepository.findAll()).thenReturn(buildings);

        List<Building> result = controller.getBuildings();

        assertEquals(buildings, result);
        verify(buildingRepository).findAll();
    }

    @Test
    void getBuildingReturnsBuildingFromMockRepository() {
        Building building = mock(Building.class);
        when(buildingRepository.findById(1)).thenReturn(Optional.of(building));

        Building result = controller.getBuilding(1);

        assertSame(building, result);
        verify(buildingRepository).findById(1);
    }

    @Test
    void getBuildingThrowsNotFoundWhenMockRepositoryReturnsEmpty() {
        when(buildingRepository.findById(404)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> controller.getBuilding(404)
        );

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
        verify(buildingRepository).findById(404);
    }

    @Test
    void postDelegatesSavingToMockRepository() {
        Building building = mock(Building.class);
        when(buildingRepository.save(building)).thenReturn(building);

        Building result = controller.post(building);

        assertSame(building, result);
        verify(buildingRepository).save(building);
    }

    @Test
    void postThrowsBadRequestAndDoesNotCallRepositoryWhenBuildingIsNull() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> controller.post(null)
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verifyNoInteractions(buildingRepository);
    }

    @Test
    void getLevelFindsMatchingMockLevelInsideMockBuilding() {
        Level targetLevel = mock(Level.class);
        when(targetLevel.getId()).thenReturn(10);

        Building building = mock(Building.class);
        when(building.getLevels()).thenReturn(Collections.singletonList(targetLevel));
        when(buildingRepository.findById(1)).thenReturn(Optional.of(building));

        Level result = controller.getLevel(1, 10);

        assertSame(targetLevel, result);
        verify(buildingRepository).findById(1);
        verify(building).getLevels();
        verify(targetLevel).getId();
    }

    @Test
    void getRoomFindsMatchingMockRoomInsideMockLevel() {
        Room targetRoom = mock(Room.class);
        when(targetRoom.getId()).thenReturn(101);

        Level level = mock(Level.class);
        when(level.getId()).thenReturn(10);
        when(level.getRooms()).thenReturn(Collections.singletonList(targetRoom));

        Building building = mock(Building.class);
        when(building.getLevels()).thenReturn(Collections.singletonList(level));
        when(buildingRepository.findById(1)).thenReturn(Optional.of(building));

        Room result = controller.getRoom(1, 10, 101);

        assertSame(targetRoom, result);
        verify(buildingRepository).findById(1);
        verify(level).getRooms();
        verify(targetRoom).getId();
    }

    @Test
    void getRoomsExceedingHeatingNormDelegatesToMockFinder() {
        Building building = mock(Building.class);
        HeatingNormExceedance exceedance = mock(HeatingNormExceedance.class);
        List<HeatingNormExceedance> expected = Collections.singletonList(exceedance);

        when(buildingRepository.findById(1)).thenReturn(Optional.of(building));
        when(heatingNormFinder.findRoomsExceedingNorm(building, 1.5)).thenReturn(expected);

        List<HeatingNormExceedance> result = controller.getRoomsExceedingHeatingNorm(1, 1.5);

        assertSame(expected, result);
        verify(buildingRepository).findById(1);
        verify(heatingNormFinder).findRoomsExceedingNorm(building, 1.5);
    }

    @Test
    void getRoomsExceedingHeatingNormMapsIllegalArgumentExceptionToBadRequest() {
        Building building = mock(Building.class);
        when(buildingRepository.findById(1)).thenReturn(Optional.of(building));
        when(heatingNormFinder.findRoomsExceedingNorm(building, -1.0))
                .thenThrow(new IllegalArgumentException("Heating norm must be a finite, non-negative number"));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> controller.getRoomsExceedingHeatingNorm(1, -1.0)
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verify(buildingRepository).findById(1);
        verify(heatingNormFinder).findRoomsExceedingNorm(building, -1.0);
    }
}

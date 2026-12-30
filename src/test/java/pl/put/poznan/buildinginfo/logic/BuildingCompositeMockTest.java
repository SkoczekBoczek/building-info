package pl.put.poznan.buildinginfo.logic;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BuildingCompositeMockTest {

    @Test
    void buildingGetAreaSumsAreasFromMockLevels() {
        Level firstLevel = mock(Level.class);
        Level secondLevel = mock(Level.class);
        when(firstLevel.getArea()).thenReturn(45.5);
        when(secondLevel.getArea()).thenReturn(34.5);

        Building building = new Building(1, "Budynek A", Arrays.asList(firstLevel, null, secondLevel));

        assertEquals(80.0, building.getArea(), 1e-9);
        verify(firstLevel).getArea();
        verify(secondLevel).getArea();
    }

    @Test
    void buildingGetCubeSumsCubesFromMockLevels() {
        Level firstLevel = mock(Level.class);
        Level secondLevel = mock(Level.class);
        when(firstLevel.getCube()).thenReturn(120.0);
        when(secondLevel.getCube()).thenReturn(80.5);

        Building building = new Building(1, "Budynek A", Arrays.asList(firstLevel, secondLevel));

        assertEquals(200.5, building.getCube(), 1e-9);
        verify(firstLevel).getCube();
        verify(secondLevel).getCube();
    }

    @Test
    void buildingGetHeatingSumsHeatingFromMockLevels() {
        Level firstLevel = mock(Level.class);
        Level secondLevel = mock(Level.class);
        when(firstLevel.getHeating()).thenReturn(150.0f);
        when(secondLevel.getHeating()).thenReturn(90.5f);

        Building building = new Building(1, "Budynek A", Arrays.asList(firstLevel, secondLevel));

        assertEquals(240.5f, building.getHeating(), 1e-6f);
        verify(firstLevel).getHeating();
        verify(secondLevel).getHeating();
    }

    @Test
    void buildingGetLightSumsLightFromMockLevels() {
        Level firstLevel = mock(Level.class);
        Level secondLevel = mock(Level.class);
        when(firstLevel.getLight()).thenReturn(300.0);
        when(secondLevel.getLight()).thenReturn(450.0);

        Building building = new Building(1, "Budynek A", Arrays.asList(firstLevel, secondLevel));

        assertEquals(750.0, building.getLight(), 1e-9);
        verify(firstLevel).getLight();
        verify(secondLevel).getLight();
    }

    @Test
    void buildingGetLightPerAreaComputesWeightedAverageFromMockLevels() {
        Level level = mock(Level.class);
        when(level.getArea()).thenReturn(50.0);
        when(level.getLight()).thenReturn(600.0);

        Building building = new Building(1, "Budynek A", Collections.singletonList(level));

        assertEquals(12.0, building.getLightPerArea(), 1e-9);
        verify(level).getArea();
        verify(level).getLight();
    }

    @Test
    void buildingGetHeatingPerCubeComputesWeightedAverageFromMockLevels() {
        Level level = mock(Level.class);
        when(level.getCube()).thenReturn(100.0);
        when(level.getHeating()).thenReturn(250.0f);

        Building building = new Building(1, "Budynek A", Collections.singletonList(level));

        assertEquals(2.5, building.getHeatingPerCube(), 1e-9);
        verify(level).getCube();
        verify(level).getHeating();
    }

    @Test
    void levelGetAreaSumsValidMockRoomsAndSkipsNegativeLightRoom() {
        Room validRoom = mock(Room.class);
        Room invalidRoom = mock(Room.class);
        when(validRoom.getArea()).thenReturn(25.0);
        when(validRoom.getLight()).thenReturn(100.0);
        when(invalidRoom.getArea()).thenReturn(15.0);
        when(invalidRoom.getLight()).thenReturn(-10.0);

        Level level = new Level(10, "Parter", Arrays.asList(validRoom, invalidRoom));

        assertEquals(25.0, level.getArea(), 1e-9);
        verify(validRoom, atLeastOnce()).getArea();
        verify(validRoom).getLight();
        verify(invalidRoom).getArea();
        verify(invalidRoom).getLight();
    }

    @Test
    void levelGetCubeSumsValidMockRoomsAndSkipsNegativeHeatingRoom() {
        Room validRoom = mock(Room.class);
        Room invalidRoom = mock(Room.class);
        when(validRoom.getCube()).thenReturn(75.0);
        when(validRoom.getHeating()).thenReturn(120.0f);
        when(invalidRoom.getCube()).thenReturn(30.0);
        when(invalidRoom.getHeating()).thenReturn(-5.0f);

        Level level = new Level(10, "Parter", Arrays.asList(validRoom, invalidRoom));

        assertEquals(75.0, level.getCube(), 1e-9);
        verify(validRoom, atLeastOnce()).getCube();
        verify(validRoom, atLeastOnce()).getHeating();
        verify(invalidRoom, atLeastOnce()).getCube();
        verify(invalidRoom, atLeastOnce()).getHeating();
    }

    @Test
    void levelGetHeatingSumsHeatingFromValidMockRooms() {
        Room firstRoom = mock(Room.class);
        Room secondRoom = mock(Room.class);
        when(firstRoom.getCube()).thenReturn(30.0);
        when(firstRoom.getHeating()).thenReturn(60.0f);
        when(secondRoom.getCube()).thenReturn(60.0);
        when(secondRoom.getHeating()).thenReturn(90.0f);

        Level level = new Level(10, "Parter", Arrays.asList(firstRoom, secondRoom));

        assertEquals(150.0f, level.getHeating(), 1e-6f);
        verify(firstRoom, atLeastOnce()).getCube();
        verify(firstRoom, atLeastOnce()).getHeating();
        verify(secondRoom, atLeastOnce()).getCube();
        verify(secondRoom, atLeastOnce()).getHeating();
    }

    @Test
    void levelGetLightSumsValidMockRoomsAndSkipsNonPositiveAreaRoom() {
        Room validRoom = mock(Room.class);
        Room zeroAreaRoom = mock(Room.class);
        when(validRoom.getArea()).thenReturn(20.0);
        when(validRoom.getLight()).thenReturn(300.0);
        when(zeroAreaRoom.getArea()).thenReturn(0.0);

        Level level = new Level(10, "Parter", Arrays.asList(validRoom, zeroAreaRoom));

        assertEquals(300.0, level.getLight(), 1e-9);
        verify(validRoom).getArea();
        verify(validRoom, atLeastOnce()).getLight();
        verify(zeroAreaRoom).getArea();
        verify(zeroAreaRoom, never()).getLight();
    }
}

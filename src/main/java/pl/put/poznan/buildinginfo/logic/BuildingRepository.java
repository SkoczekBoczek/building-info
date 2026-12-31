package pl.put.poznan.buildinginfo.logic;

import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Repository
public class BuildingRepository {
    private final ConcurrentMap<Integer, Building> buildings = new ConcurrentHashMap<>();

    public Building save(Building building) {
        buildings.put(building.getId(), building);
        return building;
    }

    /**
     * Returns all stored buildings ordered by their identifier.
     *
     * @return new list of stored buildings, empty when nothing has been saved yet
     */
    public List<Building> findAll() {
        List<Building> result = new ArrayList<>(buildings.values());
        result.sort(Comparator.comparingInt(Building::getId));
        return result;
    }

    public Optional<Building> findById(int id) {
        return Optional.ofNullable(buildings.get(id));
    }
}

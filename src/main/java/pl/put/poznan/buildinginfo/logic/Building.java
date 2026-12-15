package pl.put.poznan.buildinginfo.logic;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Represents a building consisting of a collection of {@link Level} instances.
 * <p>
 * Acts as the top-level composite element in the {@link Location} hierarchy,
 * aggregating area, volume, heating energy consumption, and lighting power
 * across all non-null levels.
 */
public class Building extends Location {
    /**
     * List of levels (floors) belonging to this building.
     */
    private List<Level> levels = new ArrayList<>();

    /**
     * Creates an empty building with no levels.
     * Intended primarily for JSON deserialization.
     */
    public Building() {
    }

    /**
     * Creates a building with the given identifier, name, and list of levels.
     * If {@code levels} is {@code null}, an empty level list is retained.
     *
     * @param id     unique numeric identifier of the building
     * @param name   human-readable name of the building (may be {@code null})
     * @param levels list of levels in this building (may be {@code null})
     */
    public Building(int id, String name, List<Level> levels) {
        super(id, name);
        if (levels != null) {
            this.levels = levels;
        }
    }

    /**
     * Returns the list of levels belonging to this building.
     *
     * @return list of levels in this building (never {@code null})
     */
    public List<Level> getLevels() {
        return levels;
    }

    /**
     * Replaces the list of levels belonging to this building.
     * Passing {@code null} resets the list to an empty list.
     *
     * @param levels new list of levels (may be {@code null})
     */
    public void setLevels(List<Level> levels) {
        this.levels = levels != null ? levels : new ArrayList<>();
    }

    /**
     * Calculates the total floor area of this building in square meters (m²)
     * by summing the areas of all non-null levels.
     *
     * @return total building area in m²
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getArea() {
        return levels.stream()
                .filter(Objects::nonNull)
                .mapToDouble(Level::getArea)
                .sum();
    }

    /**
     * Calculates the total volume (cube) of this building in cubic meters (m³)
     * by summing the volumes of all non-null levels.
     *
     * @return total building volume in m³
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getCube() {
        return levels.stream()
                .filter(Objects::nonNull)
                .mapToDouble(Level::getCube)
                .sum();
    }

    /**
     * Calculates the total heating energy consumption of this building
     * by summing the heating consumption of all non-null levels.
     *
     * @return total building heating energy consumption
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public float getHeating() {
        return (float) levels.stream()
                .filter(Objects::nonNull)
                .mapToDouble(Level::getHeating)
                .sum();
    }

    /**
     * Calculates the total lighting power of this building
     * by summing the lighting power of all non-null levels.
     *
     * @return total building lighting power
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getLight() {
        return levels.stream()
                .filter(Objects::nonNull)
                .mapToDouble(Level::getLight)
                .sum();
    }
}

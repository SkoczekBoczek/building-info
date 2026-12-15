package pl.put.poznan.buildinginfo.logic;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.ArrayList;
import java.util.List;

/**
 * Represents a building level (floor) consisting of a collection of {@link Room} instances.
 * <p>
 * Aggregates area, volume, heating energy consumption, and lighting power over
 * the rooms belonging to this level, skipping {@code null} entries and rooms with
 * invalid metric values.
 */
public class Level extends Location {
    /**
     * List of rooms located on this building level.
     */
    private List<Room> rooms = new ArrayList<>();

    /**
     * Creates an empty level with no rooms.
     * Intended primarily for JSON deserialization.
     */
    public Level() {
    }

    /**
     * Creates a level with the given identifier, name, and list of rooms.
     * If {@code rooms} is {@code null}, an empty room list is retained.
     *
     * @param id    unique numeric identifier of the level
     * @param name  human-readable name of the level (may be {@code null})
     * @param rooms list of rooms on this level (may be {@code null})
     */
    public Level(int id, String name, List<Room> rooms) {
        super(id, name);
        if (rooms != null) {
            this.rooms = rooms;
        }
    }

    /**
     * Returns the list of rooms located on this level.
     *
     * @return list of rooms on this level (never {@code null})
     */
    public List<Room> getRooms() {
        return rooms;
    }

    /**
     * Replaces the list of rooms located on this level.
     * Passing {@code null} resets the list to an empty list.
     *
     * @param rooms new list of rooms (may be {@code null})
     */
    public void setRooms(List<Room> rooms) {
        this.rooms = rooms != null ? rooms : new ArrayList<>();
    }

    /**
     * Calculates the total floor area of this level in square meters (m²).
     * Only non-null rooms with positive area and non-negative lighting power are included.
     *
     * @return total area of valid rooms on this level in m²
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getArea() {
        return rooms.stream()
                .filter(r -> r != null && r.getArea() > 0 && r.getLight() >= 0)
                .mapToDouble(Room::getArea)
                .sum();
    }

    /**
     * Checks whether a room has finite positive volume and finite non-negative heating consumption.
     *
     * @param room room to validate (may be {@code null})
     * @return {@code true} if the room has usable cube and heating values, {@code false} otherwise
     */
    private static boolean hasValidCubeAndHeating(Room room) {
        return room != null
                && Double.isFinite(room.getCube()) && room.getCube() > 0
                && Float.isFinite(room.getHeating()) && room.getHeating() >= 0;
    }

    /**
     * Calculates the total volume (cube) of this level in cubic meters (m³).
     * Only non-null rooms with finite positive volume and finite non-negative heating
     * consumption are included.
     *
     * @return total volume of valid rooms on this level in m³
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getCube() {
        return rooms.stream()
                .filter(Level::hasValidCubeAndHeating)
                .mapToDouble(Room::getCube)
                .sum();
    }

    /**
     * Calculates the total heating energy consumption of this level.
     * Only non-null rooms with finite positive volume and finite non-negative heating
     * consumption are included.
     *
     * @return total heating energy consumption of valid rooms on this level
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public float getHeating() {
        return (float) rooms.stream()
                .filter(Level::hasValidCubeAndHeating)
                .mapToDouble(Room::getHeating)
                .sum();
    }

    /**
     * Calculates the total lighting power of this level.
     * Only non-null rooms with positive area and non-negative lighting power are included.
     *
     * @return total lighting power of valid rooms on this level
     */
    @Override
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getLight() {
        return rooms.stream()
                .filter(r -> r != null && r.getArea() > 0 && r.getLight() >= 0)
                .mapToDouble(Room::getLight)
                .sum();
    }
}

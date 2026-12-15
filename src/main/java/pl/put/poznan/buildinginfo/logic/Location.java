package pl.put.poznan.buildinginfo.logic;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Abstract base class representing any location in the building hierarchy
 * ({@link Building}, {@link Level}, or {@link Room}).
 * <p>
 * Provides common identification metadata ({@code id} and {@code name}) as well as
 * derived efficiency metrics computed from total area, volume, lighting power,
 * and heating energy consumption.
 */
public abstract class Location {
    /**
     * Unique numeric identifier of this location.
     */
    private int id;

    /**
     * Optional human-readable name of this location.
     */
    private String name;

    /**
     * Creates an empty location with default field values.
     * Intended primarily for JSON deserialization.
     */
    public Location() {
    }

    /**
     * Creates a location with the specified identifier and display name.
     *
     * @param id   unique numeric identifier of the location
     * @param name human-readable name of the location (may be {@code null})
     */
    public Location(int id, String name) {
        this.id = id;
        this.name = name;
    }

    /**
     * Returns the numeric identifier of this location.
     *
     * @return location identifier
     */
    public int getId() {
        return id;
    }

    /**
     * Sets the numeric identifier of this location.
     *
     * @param id new location identifier
     */
    public void setId(int id) {
        this.id = id;
    }

    /**
     * Returns the name of this location.
     *
     * @return location name, or {@code null} if not set
     */
    public String getName() {
        return name;
    }

    /**
     * Sets the name of this location.
     *
     * @param name new location name
     */
    public void setName(String name) {
        this.name = name;
    }

    /**
     * Returns the total floor area of this location in square meters (m²).
     *
     * @return total area in m²
     */
    public abstract double getArea();

    /**
     * Returns the total volume (cube) of this location in cubic meters (m³).
     *
     * @return total volume in m³
     */
    public abstract double getCube();

    /**
     * Returns the total heating energy consumption of this location.
     *
     * @return total heating energy consumption
     */
    public abstract float getHeating();

    /**
     * Returns the total lighting power of this location.
     *
     * @return total lighting power
     */
    public abstract double getLight();

    /**
     * Calculates lighting power per square meter (m²) for this location.
     * Returns {@code 0.0} when total area is non-positive or lighting power is negative.
     *
     * @return lighting power per m²
     */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getLightPerArea() {
        double area = getArea();
        double light = getLight();
        if (area <= 0.0 || light < 0.0) {
            return 0.0;
        }
        return light / area;
    }

    /**
     * Calculates heating energy consumption per cubic meter (m³) for this location.
     * Returns {@code 0.0} when total volume (cube) is non-positive, heating energy is negative,
     * either value is non-finite, or the resulting quotient is non-finite.
     *
     * @return heating energy consumption per m³
     */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public double getHeatingPerCube() {
        double cube = getCube();
        double heating = getHeating();
        if (!Double.isFinite(cube) || !Double.isFinite(heating) || cube <= 0.0 || heating < 0.0) {
            return 0.0;
        }
        double result = heating / cube;
        return Double.isFinite(result) ? result : 0.0;
    }
}

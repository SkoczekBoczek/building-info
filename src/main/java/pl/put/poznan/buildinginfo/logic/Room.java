package pl.put.poznan.buildinginfo.logic;

/**
 * Represents a single room within a building {@link Level}.
 * <p>
 * Acts as a leaf element in the {@link Location} composite hierarchy, storing
 * directly measured floor area, volume (cube), heating energy consumption,
 * and lighting power.
 */
public class Room extends Location {
    /**
     * Floor area of this room in square meters (m²).
     */
    private double area;

    /**
     * Volume (cube) of this room in cubic meters (m³).
     */
    private double cube;

    /**
     * Heating energy consumption of this room.
     */
    private float heating;

    /**
     * Total lighting power of this room.
     */
    private double light;

    /**
     * Creates an empty room with default field values.
     * Intended primarily for JSON deserialization.
     */
    public Room() {
    }

    /**
     * Creates a room with all physical parameters specified.
     *
     * @param id      unique numeric identifier of the room
     * @param name    human-readable name of the room (may be {@code null})
     * @param area    floor area of the room in square meters (m²)
     * @param cube    volume of the room in cubic meters (m³)
     * @param heating heating energy consumption of the room
     * @param light   total lighting power of the room
     */
    public Room(int id, String name, double area, double cube, float heating, double light) {
        super(id, name);
        this.area = area;
        this.cube = cube;
        this.heating = heating;
        this.light = light;
    }

    /**
     * Returns the floor area of this room in square meters (m²).
     *
     * @return room area in m²
     */
    @Override
    public double getArea() {
        return area;
    }

    /**
     * Sets the floor area of this room in square meters (m²).
     *
     * @param area new room area in m²
     */
    public void setArea(double area) {
        this.area = area;
    }

    /**
     * Returns the volume (cube) of this room in cubic meters (m³).
     *
     * @return room volume in m³
     */
    @Override
    public double getCube() {
        return cube;
    }

    /**
     * Sets the volume (cube) of this room in cubic meters (m³).
     *
     * @param cube new room volume in m³
     */
    public void setCube(double cube) {
        this.cube = cube;
    }

    /**
     * Returns the heating energy consumption of this room.
     *
     * @return room heating energy consumption
     */
    @Override
    public float getHeating() {
        return heating;
    }

    /**
     * Sets the heating energy consumption of this room.
     *
     * @param heating new room heating energy consumption
     */
    public void setHeating(float heating) {
        this.heating = heating;
    }

    /**
     * Returns the total lighting power of this room.
     *
     * @return room lighting power
     */
    @Override
    public double getLight() {
        return light;
    }

    /**
     * Sets the total lighting power of this room.
     *
     * @param light new room lighting power
     */
    public void setLight(double light) {
        this.light = light;
    }
}

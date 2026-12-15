package pl.put.poznan.buildinginfo.logic;

/**
 * Immutable data transfer object describing a single {@link Room} whose heating
 * consumption per cubic meter exceeds a requested norm.
 */
public class HeatingNormExceedance {
    /**
     * Identifier of the level containing the room.
     */
    private final int levelId;

    /**
     * Identifier of the room that exceeded the heating norm.
     */
    private final int roomId;

    /**
     * Name of the room that exceeded the heating norm (may be {@code null}).
     */
    private final String roomName;

    /**
     * Volume (cube) of the room in cubic meters (m³).
     */
    private final double cube;

    /**
     * Total heating energy consumption of the room.
     */
    private final float heating;

    /**
     * Calculated heating energy consumption per cubic meter (m³).
     */
    private final double heatingPerCube;

    /**
     * Creates an exceedance record for a room that exceeded the heating norm.
     *
     * @param levelId        identifier of the level containing the room
     * @param room           room that exceeded the norm (must not be {@code null})
     * @param heatingPerCube calculated heating energy consumption per cubic meter (m³)
     * @throws NullPointerException if {@code room} is {@code null}
     */
    public HeatingNormExceedance(int levelId, Room room, double heatingPerCube) {
        this.levelId = levelId;
        this.roomId = room.getId();
        this.roomName = room.getName();
        this.cube = room.getCube();
        this.heating = room.getHeating();
        this.heatingPerCube = heatingPerCube;
    }

    /**
     * Returns the identifier of the level containing the room.
     *
     * @return level identifier
     */
    public int getLevelId() {
        return levelId;
    }

    /**
     * Returns the identifier of the room that exceeded the norm.
     *
     * @return room identifier
     */
    public int getRoomId() {
        return roomId;
    }

    /**
     * Returns the name of the room that exceeded the norm.
     *
     * @return room name, or {@code null} if unset
     */
    public String getRoomName() {
        return roomName;
    }

    /**
     * Returns the volume (cube) of the room in cubic meters (m³).
     *
     * @return room volume in m³
     */
    public double getCube() {
        return cube;
    }

    /**
     * Returns the total heating energy consumption of the room.
     *
     * @return room heating energy consumption
     */
    public float getHeating() {
        return heating;
    }

    /**
     * Returns the room's heating consumption per cubic meter (m³).
     *
     * @return heating consumption of the room divided by its cube (per m³)
     */
    public double getHeatingPerCube() {
        return heatingPerCube;
    }
}

package pl.put.poznan.buildinginfo.logic;

/**
 * Describes a single room whose heating consumption per cubic meter exceeds the requested norm.
 */
public class HeatingNormExceedance {
    private final int levelId;
    private final int roomId;
    private final String roomName;
    private final double cube;
    private final float heating;
    private final double heatingPerCube;

    public HeatingNormExceedance(int levelId, Room room, double heatingPerCube) {
        this.levelId = levelId;
        this.roomId = room.getId();
        this.roomName = room.getName();
        this.cube = room.getCube();
        this.heating = room.getHeating();
        this.heatingPerCube = heatingPerCube;
    }

    public int getLevelId() {
        return levelId;
    }

    public int getRoomId() {
        return roomId;
    }

    public String getRoomName() {
        return roomName;
    }

    public double getCube() {
        return cube;
    }

    public float getHeating() {
        return heating;
    }

    /**
     * @return heating consumption of the room divided by its cube (per m³)
     */
    public double getHeatingPerCube() {
        return heatingPerCube;
    }
}

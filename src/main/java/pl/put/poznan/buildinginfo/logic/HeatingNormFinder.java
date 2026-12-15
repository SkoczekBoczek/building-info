package pl.put.poznan.buildinginfo.logic;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.List;

/**
 * Finds rooms whose heating consumption per cubic meter exceeds a given norm.
 * <p>
 * A room exceeds the norm when {@code heating / cube > norm} (strictly greater).
 * Rooms with missing or invalid data (null room, non-positive or non-finite cube,
 * non-finite heating) cannot be evaluated and are skipped. Missing (null) or empty
 * lists of levels or rooms are treated as empty.
 */
public class HeatingNormFinder {

    /**
     * SLF4J logger used to record search diagnostics and summary counts.
     */
    private static final Logger logger = LoggerFactory.getLogger(HeatingNormFinder.class);

    /**
     * Creates a new {@code HeatingNormFinder} instance.
     */
    public HeatingNormFinder() {
    }

    /**
     * Searches all levels of the building for rooms exceeding the heating norm.
     * Results keep the order of levels and rooms in the building.
     *
     * @param building building to search, must not be null
     * @param norm     allowed heating consumption per m³, must be finite and not negative
     * @return rooms exceeding the norm, empty list when there are none
     * @throws IllegalArgumentException when the building is null or the norm is invalid
     */
    public List<HeatingNormExceedance> findRoomsExceedingNorm(Building building, double norm) {
        if (building == null) {
            throw new IllegalArgumentException("Building must be provided");
        }
        if (!Double.isFinite(norm) || norm < 0.0) {
            throw new IllegalArgumentException("Heating norm must be a finite, non-negative number");
        }

        logger.debug("Searching building {} for rooms exceeding heating norm {}", building.getId(), norm);

        List<HeatingNormExceedance> result = new ArrayList<>();

        List<Level> levels = building.getLevels();
        if (levels == null || levels.isEmpty()) {
            logger.debug("Building {} has no levels", building.getId());
            return result;
        }

        for (Level level : levels) {
            if (level == null) {
                continue;
            }
            List<Room> rooms = level.getRooms();
            if (rooms == null || rooms.isEmpty()) {
                logger.debug("Level {} has no rooms", level.getId());
                continue;
            }
            for (Room room : rooms) {
                if (room == null) {
                    continue;
                }
                double cube = room.getCube();
                float heating = room.getHeating();
                if (!Double.isFinite(cube) || cube <= 0.0 || !Float.isFinite(heating)) {
                    logger.debug("Skipping room {} - cube or heating is not usable", room.getId());
                    continue;
                }
                double heatingPerCube = heating / cube;
                if (heatingPerCube > norm) {
                    result.add(new HeatingNormExceedance(level.getId(), room, heatingPerCube));
                }
            }
        }

        logger.info("Building {}: {} room(s) exceed heating norm {}", building.getId(), result.size(), norm);
        return result;
    }
}
package pl.put.poznan.buildinginfo.rest;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pl.put.poznan.buildinginfo.logic.Building;
import pl.put.poznan.buildinginfo.logic.BuildingRepository;
import pl.put.poznan.buildinginfo.logic.HeatingNormExceedance;
import pl.put.poznan.buildinginfo.logic.HeatingNormFinder;
import pl.put.poznan.buildinginfo.logic.Level;
import pl.put.poznan.buildinginfo.logic.Room;

import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/buildings")
public class BuildingInfoController {

    private static final Logger logger = LoggerFactory.getLogger(BuildingInfoController.class);
    private final BuildingRepository buildingRepository;
    private final HeatingNormFinder heatingNormFinder;

    @Autowired
    public BuildingInfoController(BuildingRepository buildingRepository) {
        this(buildingRepository, new HeatingNormFinder());
    }

    /**
     * Creates a controller with explicit collaborators, intended for unit testing.
     *
     * @param buildingRepository repository storing building definitions
     * @param heatingNormFinder  finder evaluating heating norm exceedances
     */
    BuildingInfoController(BuildingRepository buildingRepository, HeatingNormFinder heatingNormFinder) {
        this.buildingRepository = buildingRepository;
        this.heatingNormFinder = heatingNormFinder;
    }

    /**
     * Returns all stored buildings, used by the GUI to fill the building selector.
     *
     * @return list of buildings ordered by id (empty when there are none)
     */
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public List<Building> getBuildings() {
        logger.info("GET /buildings requested");
        List<Building> result = buildingRepository.findAll();
        logger.debug("Returning {} building(s)", result.size());
        return result;
    }

    @GetMapping(value = "/{buildingId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public Building getBuilding(@PathVariable int buildingId) {
        logger.info("GET /buildings/{} requested", buildingId);
        logger.debug("Building id: {}", buildingId);
        return buildingRepository.findById(buildingId)
                .orElseThrow(() -> notFound("Building", buildingId));
    }

    @GetMapping(value = "/{buildingId}/levels/{levelId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public Level getLevel(@PathVariable int buildingId, @PathVariable int levelId) {
        logger.info("GET /buildings/{}/levels/{} requested", buildingId, levelId);
        return findBuilding(buildingId).getLevels().stream()
                .filter(Objects::nonNull)
                .filter(level -> level.getId() == levelId)
                .findFirst()
                .orElseThrow(() -> notFound("Level", levelId));
    }

    @GetMapping(value = "/{buildingId}/levels/{levelId}/rooms/{roomId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public Room getRoom(@PathVariable int buildingId, @PathVariable int levelId, @PathVariable int roomId) {
        logger.info("GET /buildings/{}/levels/{}/rooms/{} requested", buildingId, levelId, roomId);
        return getLevel(buildingId, levelId).getRooms().stream()
                .filter(Objects::nonNull)
                .filter(room -> room.getId() == roomId)
                .findFirst()
                .orElseThrow(() -> notFound("Room", roomId));
    }

    /**
     * Returns rooms of the building whose heating consumption per m³ exceeds the given norm.
     *
     * @param buildingId id of the building to search
     * @param norm       allowed heating consumption per m³, must be finite and not negative
     * @return list of rooms exceeding the norm (empty when there are none)
     */
    @GetMapping(value = "/{buildingId}/rooms/exceeding-heating-norm", produces = MediaType.APPLICATION_JSON_VALUE)
    public List<HeatingNormExceedance> getRoomsExceedingHeatingNorm(@PathVariable int buildingId,
                                                                    @RequestParam("norm") double norm) {
        logger.info("GET /buildings/{}/rooms/exceeding-heating-norm requested, norm={}", buildingId, norm);
        logger.debug("Searching building {} for rooms exceeding heating norm {}", buildingId, norm);
        Building building = findBuilding(buildingId);
        try {
            List<HeatingNormExceedance> result = heatingNormFinder.findRoomsExceedingNorm(building, norm);
            logger.info("Found {} rooms exceeding heating norm {} in building {}", result.size(), norm, buildingId);
            return result;
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @PostMapping(produces = MediaType.APPLICATION_JSON_VALUE, consumes = MediaType.APPLICATION_JSON_VALUE)
    public Building post(@RequestBody Building building) {
        logger.info("POST /buildings requested, building id={}", building != null ? building.getId() : null);
        logger.debug("Received building id: {}", building != null ? building.getId() : null);
        if (building == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Building data must be provided");
        }
        Building saved = buildingRepository.save(building);
        logger.info("Building {} saved", saved.getId());
        return saved;
    }

    private Building findBuilding(int buildingId) {
        return buildingRepository.findById(buildingId)
                .orElseThrow(() -> notFound("Building", buildingId));
    }

    private ResponseStatusException notFound(String type, int id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, type + " " + id + " not found");
    }
}

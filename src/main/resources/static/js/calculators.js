/**
 * Lokalne obliczenia metryk odwzorowujące dokładnie logikę klas Javy:
 * Location, Room, Level, Building oraz HeatingNormFinder.
 *
 * Używane wyłącznie przez MockBuildingApi (oraz podgląd na żywo w formularzu).
 * Po przełączeniu na REST API metryki przychodzą bezpośrednio z serwera.
 */

export function hasValidAreaAndLight(room) {
    return (
        room !== null &&
        room !== undefined &&
        Number.isFinite(room.area) &&
        room.area > 0 &&
        Number.isFinite(room.light) &&
        room.light >= 0
    );
}

export function hasValidCubeAndHeating(room) {
    return (
        room !== null &&
        room !== undefined &&
        Number.isFinite(room.cube) &&
        room.cube > 0 &&
        Number.isFinite(room.heating) &&
        room.heating >= 0
    );
}

export function computeLightPerArea(area, light) {
    if (!Number.isFinite(area) || !Number.isFinite(light) || area <= 0 || light < 0) {
        return 0.0;
    }
    const result = light / area;
    return Number.isFinite(result) ? result : 0.0;
}

export function computeHeatingPerCube(cube, heating) {
    if (!Number.isFinite(cube) || !Number.isFinite(heating) || cube <= 0 || heating < 0) {
        return 0.0;
    }
    const result = heating / cube;
    return Number.isFinite(result) ? result : 0.0;
}

export function enrichRoom(rawRoom) {
    const area = Number(rawRoom.area);
    const cube = Number(rawRoom.cube);
    const heating = Number(rawRoom.heating);
    const light = Number(rawRoom.light);

    return {
        id: Number(rawRoom.id),
        name: rawRoom.name ?? null,
        area,
        cube,
        heating,
        light,
        lightPerArea: computeLightPerArea(area, light),
        heatingPerCube: computeHeatingPerCube(cube, heating)
    };
}

export function enrichLevel(rawLevel) {
    const rawRooms = Array.isArray(rawLevel.rooms) ? rawLevel.rooms.filter(Boolean) : [];
    const rooms = rawRooms.map(enrichRoom);

    const area = rooms
        .filter(hasValidAreaAndLight)
        .reduce((sum, r) => sum + r.area, 0);

    const light = rooms
        .filter(hasValidAreaAndLight)
        .reduce((sum, r) => sum + r.light, 0);

    const cube = rooms
        .filter(hasValidCubeAndHeating)
        .reduce((sum, r) => sum + r.cube, 0);

    const heating = rooms
        .filter(hasValidCubeAndHeating)
        .reduce((sum, r) => sum + r.heating, 0);

    return {
        id: Number(rawLevel.id),
        name: rawLevel.name ?? null,
        rooms,
        area,
        cube,
        heating,
        light,
        lightPerArea: computeLightPerArea(area, light),
        heatingPerCube: computeHeatingPerCube(cube, heating)
    };
}

export function enrichBuilding(rawBuilding) {
    const rawLevels = Array.isArray(rawBuilding.levels) ? rawBuilding.levels.filter(Boolean) : [];
    const levels = rawLevels.map(enrichLevel);

    const area = levels.reduce((sum, lvl) => sum + lvl.area, 0);
    const cube = levels.reduce((sum, lvl) => sum + lvl.cube, 0);
    const heating = levels.reduce((sum, lvl) => sum + lvl.heating, 0);
    const light = levels.reduce((sum, lvl) => sum + lvl.light, 0);

    return {
        id: Number(rawBuilding.id),
        name: rawBuilding.name ?? null,
        levels,
        area,
        cube,
        heating,
        light,
        lightPerArea: computeLightPerArea(area, light),
        heatingPerCube: computeHeatingPerCube(cube, heating)
    };
}

/**
 * Zwraca czysty obiekt wejściowy zgodny z kontraktem żądania POST /buildings
 * (bez pól read-only: area/cube/heating/light dla Building/Level oraz wskaźników).
 */
export function toBuildingPayload(building) {
    return {
        id: Number(building.id),
        name: building.name !== undefined && building.name !== null && String(building.name).trim() !== ""
            ? String(building.name).trim()
            : null,
        levels: (building.levels || []).map((lvl) => ({
            id: Number(lvl.id),
            name: lvl.name !== undefined && lvl.name !== null && String(lvl.name).trim() !== ""
                ? String(lvl.name).trim()
                : null,
            rooms: (lvl.rooms || []).map((room) => ({
                id: Number(room.id),
                name: room.name !== undefined && room.name !== null && String(room.name).trim() !== ""
                    ? String(room.name).trim()
                    : null,
                area: Number(room.area),
                cube: Number(room.cube),
                heating: Number(room.heating),
                light: Number(room.light)
            }))
        }))
    };
}

/**
 * Odpowiednik HeatingNormFinder.findRoomsExceedingNorm(building, norm).
 * Ostra nierówność: heating / cube > norm.
 * Pomieszczenia z niepoprawnymi danymi (kubatura <= 0 lub nieliczbowe) są pomijane.
 */
export function findRoomsExceedingNorm(building, norm) {
    if (!building) {
        const err = new Error("Building must be provided");
        err.status = 400;
        throw err;
    }
    if (!Number.isFinite(norm) || norm < 0) {
        const err = new Error("Heating norm must be a finite, non-negative number");
        err.status = 400;
        throw err;
    }

    const result = [];
    for (const level of building.levels || []) {
        if (!level) continue;
        for (const room of level.rooms || []) {
            if (!room) continue;
            const cube = room.cube;
            const heating = room.heating;
            if (!Number.isFinite(cube) || cube <= 0 || !Number.isFinite(heating)) {
                continue;
            }
            const heatingPerCube = heating / cube;
            if (heatingPerCube > norm) {
                result.push({
                    levelId: level.id,
                    roomId: room.id,
                    roomName: room.name ?? null,
                    cube,
                    heating,
                    heatingPerCube
                });
            }
        }
    }

    return result;
}

/**
 * Zlicza pomieszczenia w budynku, które są pomijane w obliczeniach kubatury/ogrzewania
 * lub powierzchni/oświetlenia.
 */
export function countSkippedRooms(building) {
    let invalidCubeOrHeating = 0;
    let invalidAreaOrLight = 0;

    for (const level of building?.levels || []) {
        for (const room of level?.rooms || []) {
            if (!hasValidCubeAndHeating(room)) {
                invalidCubeOrHeating += 1;
            }
            if (!hasValidAreaAndLight(room)) {
                invalidAreaOrLight += 1;
            }
        }
    }

    return { invalidCubeOrHeating, invalidAreaOrLight };
}

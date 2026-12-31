import { APP_CONFIG } from "./config.js";
import { INITIAL_MOCK_BUILDINGS } from "./mockData.js";
import {
    enrichBuilding,
    findRoomsExceedingNorm,
    toBuildingPayload
} from "./calculators.js";

/**
 * Błąd w formacie zgodnym z ApiExceptionHandler.java:
 *   { status: number, error: string }
 */
export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.error = message;
    }
}

function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
}

/**
 * Implementacja lokalna (mock) utrzymująca dane w pamięci + localStorage.
 * Zwraca Promise i zachowuje dokładny kontrakt JSON REST API.
 */
class MockBuildingApi {
    constructor() {
        this.storageKey = APP_CONFIG.MOCK_STORAGE_KEY;
        this.buildings = this.#loadInitial();
    }

    #loadInitial() {
        try {
            const raw = window.localStorage.getItem(this.storageKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return new Map(parsed.map((b) => [Number(b.id), toBuildingPayload(b)]));
                }
            }
        } catch {
            // Jeśli localStorage jest niedostępny lub uszkodzony, wracamy do danych startowych.
        }
        return new Map(INITIAL_MOCK_BUILDINGS.map((b) => [Number(b.id), deepClone(b)]));
    }

    #persist() {
        try {
            const list = Array.from(this.buildings.values());
            window.localStorage.setItem(this.storageKey, JSON.stringify(list));
        } catch {
            // Ignorujemy błąd zapisu w trybie prywatnym / przy pełnym localStorage.
        }
    }

    /**
     * Zwraca listę wszystkich budynków (pomocnicze dla selektora w GUI).
     */
    async listBuildings() {
        return Array.from(this.buildings.values())
            .sort((a, b) => a.id - b.id)
            .map((b) => enrichBuilding(deepClone(b)));
    }

    /**
     * Odpowiednik: GET /buildings/{buildingId}
     */
    async getBuilding(buildingId) {
        const id = Number(buildingId);
        const found = this.buildings.get(id);
        if (!found) {
            throw new ApiError(404, `Building ${id} not found`);
        }
        return enrichBuilding(deepClone(found));
    }

    /**
     * Odpowiednik: GET /buildings/{buildingId}/levels/{levelId}
     */
    async getLevel(buildingId, levelId) {
        const building = await this.getBuilding(buildingId);
        const level = building.levels.find((lvl) => lvl.id === Number(levelId));
        if (!level) {
            throw new ApiError(404, `Level ${levelId} not found`);
        }
        return level;
    }

    /**
     * Odpowiednik: GET /buildings/{buildingId}/levels/{levelId}/rooms/{roomId}
     */
    async getRoom(buildingId, levelId, roomId) {
        const level = await this.getLevel(buildingId, levelId);
        const room = level.rooms.find((r) => r.id === Number(roomId));
        if (!room) {
            throw new ApiError(404, `Room ${roomId} not found`);
        }
        return room;
    }

    /**
     * Odpowiednik: POST /buildings
     */
    async saveBuilding(buildingPayload) {
        if (!buildingPayload) {
            throw new ApiError(400, "Building data must be provided");
        }
        const clean = toBuildingPayload(buildingPayload);
        this.buildings.set(clean.id, clean);
        this.#persist();
        return enrichBuilding(deepClone(clean));
    }

    /**
     * Metoda pomocnicza wyłącznie dla trybu mock (backend nie udostępnia jeszcze DELETE /buildings/{id}).
     */
    async deleteBuilding(buildingId) {
        const id = Number(buildingId);
        if (!this.buildings.has(id)) {
            throw new ApiError(404, `Building ${id} not found`);
        }
        this.buildings.delete(id);
        this.#persist();
    }

    /**
     * Odpowiednik: GET /buildings/{buildingId}/rooms/exceeding-heating-norm?norm={norm}
     */
    async findRoomsExceedingHeatingNorm(buildingId, rawNorm) {
        const building = await this.getBuilding(buildingId);

        if (rawNorm === undefined || rawNorm === null || String(rawNorm).trim() === "") {
            throw new ApiError(400, "Missing required parameter 'norm'");
        }

        const normalized = String(rawNorm).trim().replace(",", ".");
        const norm = Number(normalized);
        if (!Number.isFinite(norm)) {
            throw new ApiError(400, `Parameter 'norm' has invalid value '${rawNorm}'`);
        }

        try {
            return findRoomsExceedingNorm(building, norm);
        } catch (err) {
            throw new ApiError(err.status || 400, err.message);
        }
    }
}

/**
 * API może zwrócić null w miejscu poziomu lub pomieszczenia; widok zakłada ich brak.
 */
function withoutNullRooms(level) {
    return { ...level, rooms: (level.rooms || []).filter(Boolean) };
}

function withoutNullEntries(building) {
    return { ...building, levels: (building.levels || []).filter(Boolean).map(withoutNullRooms) };
}

/**
 * Klient REST API udostępnianego przez BuildingInfoController.java.
 * Status 0 w ApiError oznacza brak połączenia z serwerem.
 */
class RestBuildingApi {
    constructor(baseUrl) {
        this.baseUrl = baseUrl.replace(/\/$/, "");
    }

    async #request(path, options = {}) {
        let response;
        try {
            response = await fetch(`${this.baseUrl}${path}`, {
                ...options,
                headers: {
                    Accept: "application/json",
                    ...(options.body ? { "Content-Type": "application/json" } : {})
                }
            });
        } catch {
            throw new ApiError(0, "Network error");
        }

        const contentType = response.headers.get("content-type") || "";
        const data = contentType.includes("application/json")
            ? await response.json()
            : null;

        if (!response.ok) {
            const message = (data && data.error) || `HTTP ${response.status}`;
            throw new ApiError(response.status, message);
        }
        return data;
    }

    async listBuildings() {
        const buildings = await this.#request("");
        return buildings.map(withoutNullEntries);
    }

    async getBuilding(buildingId) {
        return withoutNullEntries(await this.#request(`/${encodeURIComponent(buildingId)}`));
    }

    async getLevel(buildingId, levelId) {
        return withoutNullRooms(await this.#request(
            `/${encodeURIComponent(buildingId)}/levels/${encodeURIComponent(levelId)}`
        ));
    }

    async getRoom(buildingId, levelId, roomId) {
        return this.#request(
            `/${encodeURIComponent(buildingId)}/levels/${encodeURIComponent(levelId)}/rooms/${encodeURIComponent(roomId)}`
        );
    }

    async saveBuilding(buildingPayload) {
        return withoutNullEntries(await this.#request("", {
            method: "POST",
            body: JSON.stringify(toBuildingPayload(buildingPayload))
        }));
    }

    async deleteBuilding() {
        throw new ApiError(405, "Endpoint DELETE /buildings/{id} nie jest jeszcze zaimplementowany w API");
    }

    async findRoomsExceedingHeatingNorm(buildingId, rawNorm) {
        const normalized = String(rawNorm ?? "").trim().replace(",", ".");
        // Pusta norma: pomijamy parametr, aby serwer zwrócił 400 "Missing required parameter".
        const query = normalized === "" ? "" : `?norm=${encodeURIComponent(normalized)}`;
        return this.#request(
            `/${encodeURIComponent(buildingId)}/rooms/exceeding-heating-norm${query}`
        );
    }
}

export const isMockMode = APP_CONFIG.USE_MOCK;

export const buildingApi = APP_CONFIG.USE_MOCK
    ? new MockBuildingApi()
    : new RestBuildingApi(APP_CONFIG.API_BASE_URL);

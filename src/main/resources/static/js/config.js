/**
 * Konfiguracja warstwy dostępu do danych GUI.
 *
 * Docelowe przełączenie na prawdziwe REST API:
 *   1. Ustaw USE_MOCK na false.
 *   2. W razie potrzeby dodaj po stronie Spring Boot endpoint GET /buildings
 *      (listowanie zapisanych budynków) albo utrzymuj listę ID w kliencie.
 *   3. Jeśli GUI będzie serwowane z innego hosta/portu, włącz CORS w backendzie.
 */
export const APP_CONFIG = Object.freeze({
    USE_MOCK: true,
    API_BASE_URL: "/buildings",
    MOCK_STORAGE_KEY: "building-info.mock-buildings.v1"
});

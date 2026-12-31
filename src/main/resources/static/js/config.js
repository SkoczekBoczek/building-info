/**
 * Konfiguracja warstwy dostępu do danych GUI.
 *
 * USE_MOCK = false – GUI korzysta z REST API (domyślnie).
 * USE_MOCK = true  – dane lokalne w przeglądarce, do pracy nad widokiem bez backendu.
 *
 * Jeśli GUI będzie serwowane z innego hosta/portu niż API, trzeba włączyć CORS w backendzie.
 */
export const APP_CONFIG = Object.freeze({
    USE_MOCK: false,
    API_BASE_URL: "/buildings",
    MOCK_STORAGE_KEY: "building-info.mock-buildings.v1"
});

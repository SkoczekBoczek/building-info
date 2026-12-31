import { buildingApi, isMockMode } from "./buildingApi.js";
import {
    computeHeatingPerCube,
    countSkippedRooms,
    hasValidAreaAndLight,
    hasValidCubeAndHeating,
    toBuildingPayload
} from "./calculators.js";
import { describeError } from "./errorMessages.js";
import { SAMPLE_FORM_TEMPLATE } from "./mockData.js";

// --- Formatters & helpers ---

const fmt2 = new Intl.NumberFormat("pl-PL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

const fmt4 = new Intl.NumberFormat("pl-PL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
});

function formatNum(value, decimals = 2) {
    if (!Number.isFinite(value)) return "—";
    return decimals === 4 ? fmt4.format(value) : fmt2.format(value);
}

function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function displayName(name, fallback) {
    const trimmed = name !== null && name !== undefined ? String(name).trim() : "";
    return trimmed !== "" ? trimmed : fallback;
}

function pluralPl(count, one, few, many) {
    const abs = Math.abs(count);
    const mod10 = abs % 10;
    const mod100 = abs % 100;
    if (abs === 1) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
}

function parseLocaleDecimal(raw) {
    if (raw === null || raw === undefined) return NaN;
    const cleaned = String(raw).trim().replace(/\s+/g, "").replace(",", ".");
    if (cleaned === "") return NaN;
    return Number(cleaned);
}

function parseStrictInt(raw) {
    const cleaned = String(raw ?? "").trim();
    if (!/^-?\d+$/.test(cleaned)) return NaN;
    const num = Number(cleaned);
    // Identyfikatory po stronie serwera mają typ int (32 bity).
    return num >= -2147483648 && num <= 2147483647 ? num : NaN;
}

// --- Application state ---

const state = {
    activeView: "parameters",
    buildings: [],
    selectedBuildingId: null,
    expandedLevelIds: new Set(),
    normSearchInitialized: false,
    formDraft: {
        id: "",
        name: "",
        levels: []
    },
    formLoadedExistingId: null
};

// Numer ostatniego wyszukiwania; pozwala odrzucić spóźnione odpowiedzi serwera.
let normSearchSeq = 0;

// --- DOM references ---

const dom = {
    dataModeBadge: document.getElementById("dataModeBadge"),
    globalBuildingSelect: document.getElementById("globalBuildingSelect"),
    quickNewBuildingBtn: document.getElementById("quickNewBuildingBtn"),
    tabButtons: Array.from(document.querySelectorAll(".tab-btn")),
    views: {
        parameters: document.getElementById("view-parameters"),
        structure: document.getElementById("view-structure"),
        "heating-norm": document.getElementById("view-heating-norm")
    },
    statusBanner: document.getElementById("statusBanner"),

    // View 1: Parameters
    paramsBuildingId: document.getElementById("paramsBuildingId"),
    paramsHeading: document.getElementById("paramsHeading"),
    paramsSummaryMeta: document.getElementById("paramsSummaryMeta"),
    editSelectedBuildingBtn: document.getElementById("editSelectedBuildingBtn"),
    checkNormForSelectedBtn: document.getElementById("checkNormForSelectedBtn"),
    paramsEmptyState: document.getElementById("paramsEmptyState"),
    emptyCreateBtn: document.getElementById("emptyCreateBtn"),
    paramsContent: document.getElementById("paramsContent"),
    kpiArea: document.getElementById("kpiArea"),
    kpiCube: document.getElementById("kpiCube"),
    kpiHeating: document.getElementById("kpiHeating"),
    kpiLight: document.getElementById("kpiLight"),
    kpiLightPerArea: document.getElementById("kpiLightPerArea"),
    kpiHeatingPerCube: document.getElementById("kpiHeatingPerCube"),
    paramsDataWarning: document.getElementById("paramsDataWarning"),
    expandAllLevelsBtn: document.getElementById("expandAllLevelsBtn"),
    collapseAllLevelsBtn: document.getElementById("collapseAllLevelsBtn"),
    levelsAccordion: document.getElementById("levelsAccordion"),
    buildingJsonPreview: document.getElementById("buildingJsonPreview"),
    copyJsonBtn: document.getElementById("copyJsonBtn"),

    // View 2: Structure form
    buildingForm: document.getElementById("buildingForm"),
    formErrors: document.getElementById("formErrors"),
    replaceNotice: document.getElementById("replaceNotice"),
    buildingIdInput: document.getElementById("buildingIdInput"),
    buildingNameInput: document.getElementById("buildingNameInput"),
    formLevelsContainer: document.getElementById("formLevelsContainer"),
    addLevelBtn: document.getElementById("addLevelBtn"),
    saveBuildingBtn: document.getElementById("saveBuildingBtn"),
    loadTemplateBtn: document.getElementById("loadTemplateBtn"),
    loadCurrentToFormBtn: document.getElementById("loadCurrentToFormBtn"),
    resetFormBtn: document.getElementById("resetFormBtn"),
    deleteMockBuildingBtn: document.getElementById("deleteMockBuildingBtn"),
    formLiveSummary: document.getElementById("formLiveSummary"),

    // View 3: Heating norm search
    normSearchForm: document.getElementById("normSearchForm"),
    normBuildingSelect: document.getElementById("normBuildingSelect"),
    normValueInput: document.getElementById("normValueInput"),
    presetButtons: Array.from(document.querySelectorAll(".preset-btn")),
    normError: document.getElementById("normError"),
    normSkippedNotice: document.getElementById("normSkippedNotice"),
    normResultsPanel: document.getElementById("normResultsPanel"),
    normResultsTitle: document.getElementById("normResultsTitle"),
    normResultsSubtitle: document.getElementById("normResultsSubtitle"),
    normResultsBody: document.getElementById("normResultsBody"),

    // Drawer
    detailOverlay: document.getElementById("detailOverlay"),
    drawerEyebrow: document.getElementById("drawerEyebrow"),
    drawerTitle: document.getElementById("drawerTitle"),
    drawerBody: document.getElementById("drawerBody"),
    drawerCloseBtn: document.getElementById("drawerCloseBtn")
};

// --- Notifications ---

let bannerTimer = null;

function showBanner(message, type = "success", autoHideMs = 6000) {
    if (bannerTimer) {
        clearTimeout(bannerTimer);
        bannerTimer = null;
    }
    dom.statusBanner.className = `banner ${type === "error" ? "banner-error" : "banner-success"}`;
    dom.statusBanner.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <button type="button" class="icon-btn" id="dismissBannerBtn" aria-label="Zamknij komunikat">✕</button>
    `;
    const btn = document.getElementById("dismissBannerBtn");
    if (btn) {
        btn.addEventListener("click", hideBanner);
    }
    if (autoHideMs > 0) {
        bannerTimer = setTimeout(hideBanner, autoHideMs);
    }
}

function hideBanner() {
    dom.statusBanner.classList.add("is-hidden");
    dom.statusBanner.innerHTML = "";
}

// --- Navigation & Building Selection ---

function switchView(viewName) {
    if (!dom.views[viewName]) return;
    state.activeView = viewName;

    for (const btn of dom.tabButtons) {
        const active = btn.dataset.view === viewName;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
    }

    for (const [key, section] of Object.entries(dom.views)) {
        section.classList.toggle("is-active", key === viewName);
    }

    if (viewName === "heating-norm" && !state.normSearchInitialized) {
        state.normSearchInitialized = true;
        if (state.selectedBuildingId !== null) {
            runNormSearch();
        }
    }
}

function getSelectedBuilding() {
    if (state.selectedBuildingId === null) return null;
    return state.buildings.find((b) => b.id === state.selectedBuildingId) || null;
}

function syncBuildingSelectors() {
    const optionsHtml = state.buildings.length === 0
        ? `<option value="">Brak budynków</option>`
        : state.buildings
            .map((b) => {
                const label = `${displayName(b.name, `Budynek ${b.id}`)} (#${b.id})`;
                const selected = b.id === state.selectedBuildingId ? "selected" : "";
                return `<option value="${b.id}" ${selected}>${escapeHtml(label)}</option>`;
            })
            .join("");

    dom.globalBuildingSelect.innerHTML = optionsHtml;
    dom.normBuildingSelect.innerHTML = optionsHtml;
    dom.globalBuildingSelect.disabled = state.buildings.length === 0;
    dom.normBuildingSelect.disabled = state.buildings.length === 0;
}

async function reloadBuildings(preferredId = null) {
    state.buildings = await buildingApi.listBuildings();

    if (preferredId !== null && state.buildings.some((b) => b.id === preferredId)) {
        state.selectedBuildingId = preferredId;
    } else if (
        state.selectedBuildingId === null ||
        !state.buildings.some((b) => b.id === state.selectedBuildingId)
    ) {
        state.selectedBuildingId = state.buildings.length > 0 ? state.buildings[0].id : null;
    }

    syncBuildingSelectors();
    renderParametersView();
    updateReplaceNotice();
}

/**
 * Pobiera aktualny stan wybranego budynku (GET /buildings/{id}) i odświeża widok parametrów.
 */
async function refreshSelectedBuilding() {
    const id = state.selectedBuildingId;
    if (id === null) return;

    try {
        const fresh = await buildingApi.getBuilding(id);
        state.buildings = state.buildings.map((b) => (b.id === id ? fresh : b));
        if (state.selectedBuildingId === id) {
            syncBuildingSelectors();
            renderParametersView();
        }
    } catch (err) {
        showBanner(describeError(err, "Nie udało się pobrać danych budynku."), "error");
        if (err.status === 404) {
            // Budynku nie ma już na serwerze (np. po restarcie) – odświeżamy listę.
            await reloadBuildings().catch(() => {});
        }
    }
}

function setSelectedBuildingId(newId, expandFirstLevel = true) {
    state.selectedBuildingId = newId;
    syncBuildingSelectors();

    if (expandFirstLevel) {
        state.expandedLevelIds.clear();
        const building = getSelectedBuilding();
        if (building && building.levels.length > 0) {
            state.expandedLevelIds.add(building.levels[0].id);
        }
    }

    renderParametersView();
    refreshSelectedBuilding();
    if (state.activeView === "heating-norm") {
        runNormSearch();
    }
}

// --- VIEW 1: Calculated Parameters ---

function renderParametersView() {
    const building = getSelectedBuilding();

    if (!building) {
        dom.paramsBuildingId.textContent = "ID: —";
        dom.paramsHeading.textContent = "Brak wybranego budynku";
        dom.paramsSummaryMeta.textContent = "Dodaj budynek w zakładce Struktura budynku.";
        dom.paramsEmptyState.classList.remove("is-hidden");
        dom.paramsContent.classList.add("is-hidden");
        dom.editSelectedBuildingBtn.disabled = true;
        dom.checkNormForSelectedBtn.disabled = true;
        return;
    }

    dom.paramsEmptyState.classList.add("is-hidden");
    dom.paramsContent.classList.remove("is-hidden");
    dom.editSelectedBuildingBtn.disabled = false;
    dom.checkNormForSelectedBtn.disabled = false;

    const totalLevels = building.levels.length;
    const totalRooms = building.levels.reduce((sum, lvl) => sum + lvl.rooms.length, 0);

    dom.paramsBuildingId.textContent = `Budynek ID: ${building.id}`;
    dom.paramsHeading.textContent = displayName(building.name, `Budynek #${building.id}`);
    dom.paramsSummaryMeta.textContent =
        `${totalLevels} ${pluralPl(totalLevels, "poziom", "poziomy", "poziomów")} · ` +
        `${totalRooms} ${pluralPl(totalRooms, "pomieszczenie", "pomieszczenia", "pomieszczeń")}`;

    dom.kpiArea.textContent = formatNum(building.area);
    dom.kpiCube.textContent = formatNum(building.cube);
    dom.kpiHeating.textContent = formatNum(building.heating);
    dom.kpiLight.textContent = formatNum(building.light);
    dom.kpiLightPerArea.textContent = formatNum(building.lightPerArea);
    dom.kpiHeatingPerCube.textContent = formatNum(building.heatingPerCube);

    // Warning about excluded rooms
    const skipped = countSkippedRooms(building);
    if (skipped.invalidCubeOrHeating > 0 || skipped.invalidAreaOrLight > 0) {
        const parts = [];
        if (skipped.invalidCubeOrHeating > 0) {
            parts.push(
                `${skipped.invalidCubeOrHeating} ${pluralPl(skipped.invalidCubeOrHeating, "pomieszczenie", "pomieszczenia", "pomieszczeń")} ` +
                `z niepoprawną kubaturą/ogrzewaniem (pominięte w sumie kubatury i ogrzewania)`
            );
        }
        if (skipped.invalidAreaOrLight > 0) {
            parts.push(
                `${skipped.invalidAreaOrLight} ${pluralPl(skipped.invalidAreaOrLight, "pomieszczenie", "pomieszczenia", "pomieszczeń")} ` +
                `z niepoprawną powierzchnią/oświetleniem (pominięte w sumie powierzchni i oświetlenia)`
            );
        }
        dom.paramsDataWarning.textContent = `Uwaga do obliczeń: ${parts.join("; ")}.`;
        dom.paramsDataWarning.classList.remove("is-hidden");
    } else {
        dom.paramsDataWarning.classList.add("is-hidden");
    }

    // Ensure at least first level expanded when switching to a building with none expanded yet
    if (state.expandedLevelIds.size === 0 && building.levels.length > 0) {
        state.expandedLevelIds.add(building.levels[0].id);
    }

    renderLevelsAccordion(building);

    // JSON preview matching POST /buildings payload
    dom.buildingJsonPreview.textContent = JSON.stringify(toBuildingPayload(building), null, 2);
}

function renderLevelsAccordion(building) {
    if (building.levels.length === 0) {
        dom.levelsAccordion.innerHTML = `
            <div class="empty-state">
                <p class="empty-text">Ten budynek nie ma jeszcze zdefiniowanych poziomów.</p>
                <button type="button" class="btn btn-secondary btn-sm" id="addLevelsFromEmptyBtn">Dodaj poziomy w formularzu</button>
            </div>
        `;
        const btn = document.getElementById("addLevelsFromEmptyBtn");
        if (btn) {
            btn.addEventListener("click", () => {
                loadBuildingIntoForm(building);
                switchView("structure");
            });
        }
        return;
    }

    dom.levelsAccordion.innerHTML = building.levels
        .map((level) => {
            const isOpen = state.expandedLevelIds.has(level.id);
            const roomCount = level.rooms.length;
            const levelLabel = displayName(level.name, `Poziom #${level.id}`);

            const roomsHtml = roomCount === 0
                ? `<div class="form-rooms-empty">Brak pomieszczeń na tym poziomie.</div>`
                : `
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Pomieszczenie</th>
                                    <th class="num">Pow. (m²)</th>
                                    <th class="num">Kub. (m³)</th>
                                    <th class="num">Ogrzewanie</th>
                                    <th class="num">Oświetlenie</th>
                                    <th class="num">Ośw. / m²</th>
                                    <th class="num">Ogrz. / m³</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${level.rooms.map((room) => {
                                    const invalidCube = !hasValidCubeAndHeating(room);
                                    const invalidArea = !hasValidAreaAndLight(room);
                                    const hasIssue = invalidCube || invalidArea;
                                    const badge = hasIssue
                                        ? ` <span class="pill pill-warn" title="Pomieszczenie ma wartość ≤ 0 i jest pomijane w części sum poziomu.">niepełne dane</span>`
                                        : "";
                                    return `
                                        <tr class="is-clickable ${hasIssue ? "is-warning-row" : ""}"
                                            data-action="inspect-room"
                                            data-level-id="${level.id}"
                                            data-room-id="${room.id}">
                                            <td class="id-mono">${room.id}</td>
                                            <td>${escapeHtml(displayName(room.name, `Pomieszczenie #${room.id}`))}${badge}</td>
                                            <td class="num">${formatNum(room.area)}</td>
                                            <td class="num">${formatNum(room.cube)}</td>
                                            <td class="num">${formatNum(room.heating)}</td>
                                            <td class="num">${formatNum(room.light)}</td>
                                            <td class="num">${formatNum(room.lightPerArea)}</td>
                                            <td class="num"><strong>${formatNum(room.heatingPerCube)}</strong></td>
                                        </tr>
                                    `;
                                }).join("")}
                            </tbody>
                        </table>
                    </div>
                `;

            return `
                <div class="level-block">
                    <button type="button"
                            class="level-summary-row ${isOpen ? "is-open" : ""}"
                            data-action="toggle-level"
                            data-level-id="${level.id}"
                            aria-expanded="${isOpen}">
                        <span class="level-heading-cell">
                            <span class="chevron" aria-hidden="true">▸</span>
                            <span>
                                <span class="level-name">${escapeHtml(levelLabel)}</span>
                                <span class="level-meta">ID ${level.id} · ${roomCount} ${pluralPl(roomCount, "sala", "sale", "sal")}</span>
                            </span>
                        </span>
                        <span class="metric-cell metric-hide-md">
                            <span class="metric-cell-label">Pow. (m²)</span>
                            <span class="metric-cell-value">${formatNum(level.area)}</span>
                        </span>
                        <span class="metric-cell metric-hide-md">
                            <span class="metric-cell-label">Kub. (m³)</span>
                            <span class="metric-cell-value">${formatNum(level.cube)}</span>
                        </span>
                        <span class="metric-cell metric-hide-md">
                            <span class="metric-cell-label">Ogrz.</span>
                            <span class="metric-cell-value">${formatNum(level.heating)}</span>
                        </span>
                        <span class="metric-cell metric-hide-md">
                            <span class="metric-cell-label">Ośw.</span>
                            <span class="metric-cell-value">${formatNum(level.light)}</span>
                        </span>
                        <span class="metric-cell metric-hide-sm">
                            <span class="metric-cell-label">Ośw./m²</span>
                            <span class="metric-cell-value">${formatNum(level.lightPerArea)}</span>
                        </span>
                        <span class="metric-cell">
                            <span class="metric-cell-label">Ogrz./m³</span>
                            <span class="metric-cell-value is-strong">${formatNum(level.heatingPerCube)}</span>
                        </span>
                        <span>
                            <span class="btn btn-ghost btn-sm"
                                  role="button"
                                  tabindex="0"
                                  data-action="inspect-level"
                                  data-level-id="${level.id}">Szczegóły</span>
                        </span>
                    </button>
                    <div class="level-rooms-wrap ${isOpen ? "" : "is-hidden"}">
                        ${roomsHtml}
                    </div>
                </div>
            `;
        })
        .join("");
}

// --- Detail Drawer (mirrors GET level / GET room) ---

async function openRoomDrawer(buildingId, levelId, roomId) {
    try {
        const [building, level, room] = await Promise.all([
            buildingApi.getBuilding(buildingId),
            buildingApi.getLevel(buildingId, levelId),
            buildingApi.getRoom(buildingId, levelId, roomId)
        ]);

        const invalidCube = !hasValidCubeAndHeating(room);
        const invalidArea = !hasValidAreaAndLight(room);

        dom.drawerEyebrow.textContent =
            `${displayName(building.name, `Budynek #${building.id}`)} / ${displayName(level.name, `Poziom #${level.id}`)}`;
        dom.drawerTitle.textContent = displayName(room.name, `Pomieszczenie #${room.id}`);

        const warningHtml = invalidCube || invalidArea
            ? `<div class="inline-notice" style="margin-top: 14px; margin-bottom: 0;">
                Pomieszczenie zawiera wartości niepoprawne dla obliczeń agregujących
                (${[
                    invalidArea ? "powierzchnia ≤ 0 lub oświetlenie < 0" : null,
                    invalidCube ? "kubatura ≤ 0 lub ogrzewanie < 0" : null
                ].filter(Boolean).join(", ")}). Zostało pominięte w odpowiednich sumach poziomu i budynku.
               </div>`
            : "";

        dom.drawerBody.innerHTML = `
            <p class="drawer-section-title" style="margin-top: 0;">Identyfikacja</p>
            <div class="kv-list">
                <div class="kv-item"><span class="kv-key">ID pomieszczenia</span><span class="kv-val id-mono">${room.id}</span></div>
                <div class="kv-item"><span class="kv-key">ID poziomu</span><span class="kv-val id-mono">${level.id}</span></div>
                <div class="kv-item"><span class="kv-key">Nazwa</span><span class="kv-val">${escapeHtml(room.name ?? "—")}</span></div>
            </div>

            <p class="drawer-section-title">Parametry podstawowe</p>
            <div class="kv-list">
                <div class="kv-item"><span class="kv-key">Powierzchnia (area)</span><span class="kv-val">${formatNum(room.area)} m²</span></div>
                <div class="kv-item"><span class="kv-key">Kubatura (cube)</span><span class="kv-val">${formatNum(room.cube)} m³</span></div>
                <div class="kv-item"><span class="kv-key">Ogrzewanie (heating)</span><span class="kv-val">${formatNum(room.heating)}</span></div>
                <div class="kv-item"><span class="kv-key">Oświetlenie (light)</span><span class="kv-val">${formatNum(room.light)}</span></div>
            </div>

            <p class="drawer-section-title">Wskaźniki obliczone</p>
            <div class="kv-list">
                <div class="kv-item is-highlight"><span class="kv-key">Oświetlenie / m² (lightPerArea)</span><span class="kv-val">${formatNum(room.lightPerArea, 4)}</span></div>
                <div class="kv-item is-highlight"><span class="kv-key">Ogrzewanie / m³ (heatingPerCube)</span><span class="kv-val">${formatNum(room.heatingPerCube, 4)}</span></div>
            </div>

            ${warningHtml}

            <p class="drawer-section-title">Endpoint REST</p>
            <div class="code-block" style="border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 8px 10px;">
                GET /buildings/${building.id}/levels/${level.id}/rooms/${room.id}
            </div>
        `;

        dom.detailOverlay.classList.remove("is-hidden");
        dom.detailOverlay.setAttribute("aria-hidden", "false");
    } catch (err) {
        showBanner(describeError(err, "Nie udało się pobrać szczegółów pomieszczenia."), "error");
    }
}

async function openLevelDrawer(buildingId, levelId) {
    try {
        const [building, level] = await Promise.all([
            buildingApi.getBuilding(buildingId),
            buildingApi.getLevel(buildingId, levelId)
        ]);

        dom.drawerEyebrow.textContent = displayName(building.name, `Budynek #${building.id}`);
        dom.drawerTitle.textContent = displayName(level.name, `Poziom #${level.id}`);

        dom.drawerBody.innerHTML = `
            <p class="drawer-section-title" style="margin-top: 0;">Identyfikacja</p>
            <div class="kv-list">
                <div class="kv-item"><span class="kv-key">ID poziomu</span><span class="kv-val id-mono">${level.id}</span></div>
                <div class="kv-item"><span class="kv-key">Liczba pomieszczeń</span><span class="kv-val">${level.rooms.length}</span></div>
            </div>

            <p class="drawer-section-title">Zagregowane parametry poziomu</p>
            <div class="kv-list">
                <div class="kv-item"><span class="kv-key">Łączna powierzchnia</span><span class="kv-val">${formatNum(level.area)} m²</span></div>
                <div class="kv-item"><span class="kv-key">Łączna kubatura</span><span class="kv-val">${formatNum(level.cube)} m³</span></div>
                <div class="kv-item"><span class="kv-key">Łączne ogrzewanie</span><span class="kv-val">${formatNum(level.heating)}</span></div>
                <div class="kv-item"><span class="kv-key">Łączne oświetlenie</span><span class="kv-val">${formatNum(level.light)}</span></div>
                <div class="kv-item is-highlight"><span class="kv-key">Oświetlenie / m² (śr. ważona)</span><span class="kv-val">${formatNum(level.lightPerArea, 4)}</span></div>
                <div class="kv-item is-highlight"><span class="kv-key">Ogrzewanie / m³ (śr. ważona)</span><span class="kv-val">${formatNum(level.heatingPerCube, 4)}</span></div>
            </div>

            <p class="drawer-section-title">Endpoint REST</p>
            <div class="code-block" style="border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 8px 10px;">
                GET /buildings/${building.id}/levels/${level.id}
            </div>
        `;

        dom.detailOverlay.classList.remove("is-hidden");
        dom.detailOverlay.setAttribute("aria-hidden", "false");
    } catch (err) {
        showBanner(describeError(err, "Nie udało się pobrać szczegółów poziomu."), "error");
    }
}

function closeDrawer() {
    dom.detailOverlay.classList.add("is-hidden");
    dom.detailOverlay.setAttribute("aria-hidden", "true");
}

// --- VIEW 2: Building Structure Form ---

function nextSuggestedBuildingId() {
    if (state.buildings.length === 0) return 1;
    return Math.max(...state.buildings.map((b) => b.id)) + 1;
}

function nextSuggestedLevelId() {
    const existing = state.formDraft.levels
        .map((lvl) => parseStrictInt(lvl.id))
        .filter((n) => Number.isFinite(n));
    if (existing.length > 0) return Math.max(...existing) + 1;
    const bId = parseStrictInt(state.formDraft.id);
    return Number.isFinite(bId) && bId > 0 ? bId * 10 : 10;
}

function nextSuggestedRoomId(levelDraft) {
    const roomIds = levelDraft.rooms
        .map((r) => parseStrictInt(r.id))
        .filter((n) => Number.isFinite(n));
    if (roomIds.length > 0) return Math.max(...roomIds) + 1;
    const lvlId = parseStrictInt(levelDraft.id);
    return Number.isFinite(lvlId) && lvlId > 0 ? lvlId * 10 + 1 : 101;
}

function createEmptyRoomDraft(levelDraft) {
    return {
        id: String(nextSuggestedRoomId(levelDraft)),
        name: "",
        area: "",
        cube: "",
        heating: "",
        light: ""
    };
}

function createEmptyLevelDraft() {
    const lvl = {
        id: String(nextSuggestedLevelId()),
        name: "",
        rooms: []
    };
    lvl.rooms.push(createEmptyRoomDraft(lvl));
    return lvl;
}

function resetFormToEmpty() {
    state.formLoadedExistingId = null;
    state.formDraft = {
        id: String(nextSuggestedBuildingId()),
        name: "",
        levels: []
    };
    state.formDraft.levels.push(createEmptyLevelDraft());
    clearFormErrors();
    renderStructureForm();
}

function loadBuildingIntoForm(building, markAsExisting = true) {
    state.formLoadedExistingId = markAsExisting ? building.id : null;
    state.formDraft = {
        id: String(building.id),
        name: building.name ?? "",
        levels: (building.levels || []).map((lvl) => ({
            id: String(lvl.id),
            name: lvl.name ?? "",
            rooms: (lvl.rooms || []).map((room) => ({
                id: String(room.id),
                name: room.name ?? "",
                area: String(room.area),
                cube: String(room.cube),
                heating: String(room.heating),
                light: String(room.light)
            }))
        }))
    };
    clearFormErrors();
    renderStructureForm();
}

function clearFormErrors() {
    dom.formErrors.classList.add("is-hidden");
    dom.formErrors.innerHTML = "";
}

function showFormErrors(errors, title = "Popraw następujące błędy przed zapisem:") {
    if (!errors.length) {
        clearFormErrors();
        return;
    }
    dom.formErrors.innerHTML = `
        <div>
            <strong>${escapeHtml(title)}</strong>
            <ul>${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>
        </div>
    `;
    dom.formErrors.classList.remove("is-hidden");
    dom.formErrors.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function updateReplaceNotice() {
    const enteredId = parseStrictInt(state.formDraft.id);
    const existing = Number.isFinite(enteredId)
        ? state.buildings.find((b) => b.id === enteredId)
        : null;

    if (existing) {
        dom.replaceNotice.textContent =
            `Budynek o ID ${existing.id} (${displayName(existing.name, "bez nazwy")}) już istnieje. ` +
            `Zapisanie zastąpi jego strukturę (zgodnie z działaniem POST /buildings).`;
        dom.replaceNotice.classList.remove("is-hidden");
    } else {
        dom.replaceNotice.classList.add("is-hidden");
    }

    const canDelete = isMockMode && existing !== null && existing !== undefined;
    dom.deleteMockBuildingBtn.classList.toggle("is-hidden", !canDelete);
}

function updateFormLiveSummary() {
    const levelCount = state.formDraft.levels.length;
    let roomCount = 0;
    let areaSum = 0;

    for (const lvl of state.formDraft.levels) {
        roomCount += lvl.rooms.length;
        for (const r of lvl.rooms) {
            const area = parseLocaleDecimal(r.area);
            const light = parseLocaleDecimal(r.light);
            if (Number.isFinite(area) && area > 0 && Number.isFinite(light) && light >= 0) {
                areaSum += area;
            }
        }
    }

    dom.formLiveSummary.textContent =
        `Poziomy: ${levelCount} · Pomieszczenia: ${roomCount} · Wstępna suma pow.: ${formatNum(areaSum)} m²`;
}

function renderStructureForm() {
    dom.buildingIdInput.value = state.formDraft.id;
    dom.buildingNameInput.value = state.formDraft.name;
    dom.loadCurrentToFormBtn.disabled = state.buildings.length === 0;

    if (state.formDraft.levels.length === 0) {
        dom.formLevelsContainer.innerHTML = `
            <div class="empty-state" style="padding: 20px;">
                <p class="empty-text" style="margin-bottom: 10px;">Budynek nie ma jeszcze żadnych poziomów (można go zapisać w tej postaci lub dodać poziom).</p>
                <button type="button" class="btn btn-secondary btn-sm" data-action="form-add-level">+ Dodaj pierwszy poziom</button>
            </div>
        `;
    } else {
        dom.formLevelsContainer.innerHTML = state.formDraft.levels
            .map((lvl, lvlIdx) => {
                const roomsTableHtml = lvl.rooms.length === 0
                    ? `<div class="form-rooms-empty">Brak pomieszczeń na tym poziomie. Kliknij „+ Pomieszczenie”.</div>`
                    : `
                        <div class="table-scroll">
                            <table class="form-rooms-table">
                                <thead>
                                    <tr>
                                        <th class="col-id">ID <span class="required">*</span></th>
                                        <th class="col-name">Nazwa pomieszczenia</th>
                                        <th class="col-num">Pow. (m²) <span class="required">*</span></th>
                                        <th class="col-num">Kub. (m³) <span class="required">*</span></th>
                                        <th class="col-num">Ogrzewanie <span class="required">*</span></th>
                                        <th class="col-num">Oświetlenie <span class="required">*</span></th>
                                        <th class="col-preview" style="text-align:right; padding-top:0;">Ogrz. / m³</th>
                                        <th class="col-del"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${lvl.rooms.map((room, roomIdx) => {
                                        const cube = parseLocaleDecimal(room.cube);
                                        const heating = parseLocaleDecimal(room.heating);
                                        const preview = Number.isFinite(cube) && Number.isFinite(heating) && cube > 0 && heating >= 0
                                            ? formatNum(computeHeatingPerCube(cube, heating))
                                            : "—";
                                        return `
                                            <tr>
                                                <td class="col-id">
                                                    <input type="text" inputmode="numeric" class="input"
                                                           value="${escapeHtml(room.id)}"
                                                           data-level-index="${lvlIdx}"
                                                           data-room-index="${roomIdx}"
                                                           data-field="id"
                                                           aria-label="ID pomieszczenia">
                                                </td>
                                                <td class="col-name">
                                                    <input type="text" class="input"
                                                           placeholder="np. Sala ${escapeHtml(room.id || "101")}"
                                                           value="${escapeHtml(room.name)}"
                                                           data-level-index="${lvlIdx}"
                                                           data-room-index="${roomIdx}"
                                                           data-field="name"
                                                           aria-label="Nazwa pomieszczenia">
                                                </td>
                                                <td class="col-num">
                                                    <input type="text" inputmode="decimal" class="input"
                                                           placeholder="0.0"
                                                           value="${escapeHtml(room.area)}"
                                                           data-level-index="${lvlIdx}"
                                                           data-room-index="${roomIdx}"
                                                           data-field="area"
                                                           aria-label="Powierzchnia pomieszczenia">
                                                </td>
                                                <td class="col-num">
                                                    <input type="text" inputmode="decimal" class="input"
                                                           placeholder="0.0"
                                                           value="${escapeHtml(room.cube)}"
                                                           data-level-index="${lvlIdx}"
                                                           data-room-index="${roomIdx}"
                                                           data-field="cube"
                                                           aria-label="Kubatura pomieszczenia">
                                                </td>
                                                <td class="col-num">
                                                    <input type="text" inputmode="decimal" class="input"
                                                           placeholder="0.0"
                                                           value="${escapeHtml(room.heating)}"
                                                           data-level-index="${lvlIdx}"
                                                           data-room-index="${roomIdx}"
                                                           data-field="heating"
                                                           aria-label="Zużycie ogrzewania">
                                                </td>
                                                <td class="col-num">
                                                    <input type="text" inputmode="decimal" class="input"
                                                           placeholder="0.0"
                                                           value="${escapeHtml(room.light)}"
                                                           data-level-index="${lvlIdx}"
                                                           data-room-index="${roomIdx}"
                                                           data-field="light"
                                                           aria-label="Moc oświetlenia">
                                                </td>
                                                <td class="col-preview" data-preview="${lvlIdx}-${roomIdx}">${preview}</td>
                                                <td class="col-del">
                                                    <button type="button" class="icon-btn is-danger"
                                                            data-action="form-remove-room"
                                                            data-level-index="${lvlIdx}"
                                                            data-room-index="${roomIdx}"
                                                            title="Usuń pomieszczenie"
                                                            aria-label="Usuń pomieszczenie">✕</button>
                                                </td>
                                            </tr>
                                        `;
                                    }).join("")}
                                </tbody>
                            </table>
                        </div>
                    `;

                return `
                    <div class="form-level-card">
                        <div class="form-level-header">
                            <div class="form-level-fields">
                                <div class="field field-id">
                                    <label class="field-label">ID poziomu <span class="required">*</span></label>
                                    <input type="text" inputmode="numeric" class="input"
                                           value="${escapeHtml(lvl.id)}"
                                           data-level-index="${lvlIdx}"
                                           data-level-field="id">
                                </div>
                                <div class="field field-name">
                                    <label class="field-label">Nazwa poziomu</label>
                                    <input type="text" class="input"
                                           placeholder="np. Parter, Piętro ${lvlIdx + 1}"
                                           value="${escapeHtml(lvl.name)}"
                                           data-level-index="${lvlIdx}"
                                           data-level-field="name">
                                </div>
                            </div>
                            <div class="form-level-actions">
                                <button type="button" class="btn btn-secondary btn-sm"
                                        data-action="form-add-room"
                                        data-level-index="${lvlIdx}">
                                    + Pomieszczenie
                                </button>
                                <button type="button" class="btn btn-danger-ghost btn-sm"
                                        data-action="form-remove-level"
                                        data-level-index="${lvlIdx}">
                                    Usuń poziom
                                </button>
                            </div>
                        </div>
                        <div class="form-rooms-body">
                            ${roomsTableHtml}
                        </div>
                    </div>
                `;
            })
            .join("");
    }

    updateReplaceNotice();
    updateFormLiveSummary();
}

function validateAndBuildPayload() {
    const errors = [];
    const buildingId = parseStrictInt(state.formDraft.id);
    if (!Number.isFinite(buildingId)) {
        errors.push("ID budynku musi być liczbą całkowitą (maks. 2147483647).");
    }

    const levelIds = new Set();
    const levels = [];

    state.formDraft.levels.forEach((lvl, lvlIdx) => {
        const lvlLabel = `Poziom #${lvlIdx + 1}`;
        const lvlId = parseStrictInt(lvl.id);
        if (!Number.isFinite(lvlId)) {
            errors.push(`${lvlLabel}: ID poziomu musi być liczbą całkowitą (maks. 2147483647).`);
        } else if (levelIds.has(lvlId)) {
            errors.push(`${lvlLabel}: zduplikowane ID poziomu (${lvlId}).`);
        } else {
            levelIds.add(lvlId);
        }

        const roomIds = new Set();
        const rooms = [];

        lvl.rooms.forEach((room, roomIdx) => {
            const roomLabel = `${lvlLabel}, pomieszczenie #${roomIdx + 1}`;
            const roomId = parseStrictInt(room.id);
            if (!Number.isFinite(roomId)) {
                errors.push(`${roomLabel}: ID musi być liczbą całkowitą (maks. 2147483647).`);
            } else if (roomIds.has(roomId)) {
                errors.push(`${roomLabel}: zduplikowane ID pomieszczenia (${roomId}) na tym poziomie.`);
            } else {
                roomIds.add(roomId);
            }

            const area = parseLocaleDecimal(room.area);
            const cube = parseLocaleDecimal(room.cube);
            const heating = parseLocaleDecimal(room.heating);
            const light = parseLocaleDecimal(room.light);

            if (!Number.isFinite(area)) errors.push(`${roomLabel}: powierzchnia musi być poprawną liczbą.`);
            if (!Number.isFinite(cube)) errors.push(`${roomLabel}: kubatura musi być poprawną liczbą.`);
            if (!Number.isFinite(heating)) errors.push(`${roomLabel}: zużycie ogrzewania musi być poprawną liczbą.`);
            if (!Number.isFinite(light)) errors.push(`${roomLabel}: moc oświetlenia musi być poprawną liczbą.`);

            rooms.push({
                id: roomId,
                name: room.name,
                area,
                cube,
                heating,
                light
            });
        });

        levels.push({
            id: lvlId,
            name: lvl.name,
            rooms
        });
    });

    if (errors.length > 0) {
        return { errors, payload: null };
    }

    return {
        errors: [],
        payload: toBuildingPayload({
            id: buildingId,
            name: state.formDraft.name,
            levels
        })
    };
}

async function handleStructureSubmit(event) {
    event.preventDefault();
    const { errors, payload } = validateAndBuildPayload();
    if (errors.length > 0) {
        showFormErrors(errors);
        return;
    }

    clearFormErrors();
    dom.saveBuildingBtn.disabled = true;
    try {
        const existedBefore = state.buildings.some((b) => b.id === payload.id);
        const saved = await buildingApi.saveBuilding(payload);
        state.expandedLevelIds.clear();
        if (saved.levels.length > 0) {
            state.expandedLevelIds.add(saved.levels[0].id);
        }
        await reloadBuildings(saved.id);
        state.normSearchInitialized = false;

        const verb = existedBefore ? "Zaktualizowano" : "Zapisano";
        const modeNote = isMockMode ? " (tryb mock)" : "";
        showBanner(
            `${verb} budynek „${displayName(saved.name, `#${saved.id}`)}” (ID ${saved.id})${modeNote}.`,
            "success"
        );
        switchView("parameters");
    } catch (err) {
        showFormErrors([describeError(err, "Błąd podczas zapisu budynku.")], "Nie udało się zapisać budynku:");
    } finally {
        dom.saveBuildingBtn.disabled = false;
    }
}

async function handleDeleteMockBuilding() {
    const id = parseStrictInt(state.formDraft.id);
    if (!Number.isFinite(id)) return;
    const target = state.buildings.find((b) => b.id === id);
    if (!target) return;

    const confirmed = window.confirm(
        `Czy na pewno usunąć budynek „${displayName(target.name, `#${id}`)}” (ID ${id}) z lokalnych danych mock?`
    );
    if (!confirmed) return;

    try {
        await buildingApi.deleteBuilding(id);
        await reloadBuildings();
        resetFormToEmpty();
        state.normSearchInitialized = false;
        showBanner(`Usunięto budynek o ID ${id} z danych mock.`, "success");
    } catch (err) {
        showFormErrors([describeError(err, "Nie udało się usunąć budynku.")]);
    }
}

// --- VIEW 3: Heating Norm Exceedance Search ---

function hideNormError() {
    dom.normError.classList.add("is-hidden");
    dom.normError.innerHTML = "";
}

function showNormError(status, message) {
    const statusLabel = status ? `Błąd ${status}: ` : "";
    dom.normError.innerHTML = `<span><strong>${escapeHtml(statusLabel)}</strong>${escapeHtml(message)}</span>`;
    dom.normError.classList.remove("is-hidden");
    dom.normResultsPanel.classList.add("is-hidden");
    dom.normSkippedNotice.classList.add("is-hidden");
}

async function runNormSearch() {
    const seq = ++normSearchSeq;
    hideNormError();

    const buildingId = parseStrictInt(dom.normBuildingSelect.value);
    const rawNorm = dom.normValueInput.value;

    if (!Number.isFinite(buildingId)) {
        showNormError(404, "Wybierz zapisany budynek, aby wykonać wyszukiwanie.");
        return;
    }

    try {
        const [building, exceedances] = await Promise.all([
            buildingApi.getBuilding(buildingId),
            buildingApi.findRoomsExceedingHeatingNorm(buildingId, rawNorm)
        ]);
        if (seq !== normSearchSeq) return;

        const normValue = parseLocaleDecimal(rawNorm);
        const levelNames = new Map(
            building.levels.map((lvl) => [lvl.id, displayName(lvl.name, `Poziom #${lvl.id}`)])
        );

        const skipped = countSkippedRooms(building);
        if (skipped.invalidCubeOrHeating > 0) {
            dom.normSkippedNotice.textContent =
                `Pominięto ${skipped.invalidCubeOrHeating} ` +
                `${pluralPl(skipped.invalidCubeOrHeating, "pomieszczenie", "pomieszczenia", "pomieszczeń")} ` +
                `z niepoprawną kubaturą (≤ 0) lub wartością nieliczbową.`;
            dom.normSkippedNotice.classList.remove("is-hidden");
        } else {
            dom.normSkippedNotice.classList.add("is-hidden");
        }

        dom.normResultsPanel.classList.remove("is-hidden");
        dom.normResultsTitle.textContent =
            exceedances.length === 0
                ? "Brak przekroczeń normy"
                : `Znaleziono ${exceedances.length} ${pluralPl(exceedances.length, "pomieszczenie", "pomieszczenia", "pomieszczeń")}`;
        dom.normResultsSubtitle.textContent =
            `${displayName(building.name, `Budynek #${building.id}`)} · warunek: heating / cube > ${formatNum(normValue, 4)}`;

        if (exceedances.length === 0) {
            dom.normResultsBody.innerHTML = `
                <div class="empty-state" style="padding: 28px 20px;">
                    <span class="pill pill-ok" style="margin-bottom: 8px;">W normie</span>
                    <p class="empty-text" style="margin-bottom: 0;">
                        Żadne oceniane pomieszczenie nie przekracza normy ${formatNum(normValue, 4)} na m³.
                    </p>
                </div>
            `;
            return;
        }

        const maxDiff = Math.max(...exceedances.map((item) => item.heatingPerCube - normValue), 0.0001);

        dom.normResultsBody.innerHTML = `
            <div class="table-scroll">
                <table class="data-table panel-table">
                    <thead>
                        <tr>
                            <th>Poziom</th>
                            <th>ID sali</th>
                            <th>Nazwa pomieszczenia</th>
                            <th class="num">Kubatura (m³)</th>
                            <th class="num">Ogrzewanie</th>
                            <th class="num">Zużycie / m³</th>
                            <th class="num">Przekroczenie</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${exceedances.map((item) => {
                            const diff = item.heatingPerCube - normValue;
                            const pct = Math.min(100, Math.max(8, (diff / maxDiff) * 100));
                            const levelLabel = levelNames.get(item.levelId) || `Poziom #${item.levelId}`;
                            return `
                                <tr class="is-clickable"
                                    data-action="inspect-norm-room"
                                    data-building-id="${building.id}"
                                    data-level-id="${item.levelId}"
                                    data-room-id="${item.roomId}">
                                    <td>
                                        ${escapeHtml(levelLabel)}
                                        <span class="id-mono" style="margin-left:4px;">#${item.levelId}</span>
                                    </td>
                                    <td class="id-mono">${item.roomId}</td>
                                    <td>${escapeHtml(displayName(item.roomName, `Pomieszczenie #${item.roomId}`))}</td>
                                    <td class="num">${formatNum(item.cube)}</td>
                                    <td class="num">${formatNum(item.heating)}</td>
                                    <td class="num"><strong>${formatNum(item.heatingPerCube)}</strong></td>
                                    <td class="num">
                                        <div class="exceed-bar-wrap">
                                            <div class="exceed-track" aria-hidden="true">
                                                <div class="exceed-fill" style="width:${pct.toFixed(1)}%"></div>
                                            </div>
                                            <span class="exceed-text">+${formatNum(diff)}</span>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        `;
    } catch (err) {
        if (seq !== normSearchSeq) return;
        showNormError(err.status, describeError(err, "Błąd wyszukiwania."));
    }
}

// --- Event wiring ---

function bindEvents() {
    // Tabs
    for (const btn of dom.tabButtons) {
        btn.addEventListener("click", () => switchView(btn.dataset.view));
    }

    // Global selector
    dom.globalBuildingSelect.addEventListener("change", (e) => {
        const id = parseStrictInt(e.target.value);
        if (Number.isFinite(id)) {
            setSelectedBuildingId(id);
        }
    });

    dom.quickNewBuildingBtn.addEventListener("click", () => {
        resetFormToEmpty();
        switchView("structure");
    });

    // View 1 actions
    dom.editSelectedBuildingBtn.addEventListener("click", () => {
        const building = getSelectedBuilding();
        if (building) {
            loadBuildingIntoForm(building);
            switchView("structure");
        }
    });

    dom.checkNormForSelectedBtn.addEventListener("click", () => {
        state.normSearchInitialized = true;
        dom.normBuildingSelect.value = String(state.selectedBuildingId ?? "");
        switchView("heating-norm");
        runNormSearch();
    });

    dom.emptyCreateBtn.addEventListener("click", () => {
        resetFormToEmpty();
        switchView("structure");
    });

    dom.expandAllLevelsBtn.addEventListener("click", () => {
        const building = getSelectedBuilding();
        if (!building) return;
        building.levels.forEach((lvl) => state.expandedLevelIds.add(lvl.id));
        renderLevelsAccordion(building);
    });

    dom.collapseAllLevelsBtn.addEventListener("click", () => {
        state.expandedLevelIds.clear();
        const building = getSelectedBuilding();
        if (building) renderLevelsAccordion(building);
    });

    dom.levelsAccordion.addEventListener("click", (e) => {
        const inspectLevelBtn = e.target.closest("[data-action='inspect-level']");
        if (inspectLevelBtn) {
            e.stopPropagation();
            const levelId = parseStrictInt(inspectLevelBtn.dataset.levelId);
            if (state.selectedBuildingId !== null && Number.isFinite(levelId)) {
                openLevelDrawer(state.selectedBuildingId, levelId);
            }
            return;
        }

        const roomRow = e.target.closest("[data-action='inspect-room']");
        if (roomRow) {
            const levelId = parseStrictInt(roomRow.dataset.levelId);
            const roomId = parseStrictInt(roomRow.dataset.roomId);
            if (state.selectedBuildingId !== null && Number.isFinite(levelId) && Number.isFinite(roomId)) {
                openRoomDrawer(state.selectedBuildingId, levelId, roomId);
            }
            return;
        }

        const toggleBtn = e.target.closest("[data-action='toggle-level']");
        if (toggleBtn) {
            const levelId = parseStrictInt(toggleBtn.dataset.levelId);
            if (state.expandedLevelIds.has(levelId)) {
                state.expandedLevelIds.delete(levelId);
            } else {
                state.expandedLevelIds.add(levelId);
            }
            const building = getSelectedBuilding();
            if (building) renderLevelsAccordion(building);
        }
    });

    dom.copyJsonBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const text = dom.buildingJsonPreview.textContent;
        try {
            await navigator.clipboard.writeText(text);
            const original = dom.copyJsonBtn.textContent;
            dom.copyJsonBtn.textContent = "Skopiowano";
            setTimeout(() => {
                dom.copyJsonBtn.textContent = original;
            }, 1600);
        } catch {
            showBanner("Nie udało się skopiować automatycznie — zaznacz tekst w podglądzie JSON.", "error", 4000);
        }
    });

    // View 2: Structure form
    dom.buildingIdInput.addEventListener("input", (e) => {
        state.formDraft.id = e.target.value;
        updateReplaceNotice();
    });

    dom.buildingNameInput.addEventListener("input", (e) => {
        state.formDraft.name = e.target.value;
    });

    dom.addLevelBtn.addEventListener("click", () => {
        state.formDraft.levels.push(createEmptyLevelDraft());
        renderStructureForm();
    });

    dom.loadTemplateBtn.addEventListener("click", () => {
        loadBuildingIntoForm(SAMPLE_FORM_TEMPLATE, false);
        showBanner("Wczytano przykładowy szablon budynku do formularza.", "success", 3500);
    });

    dom.loadCurrentToFormBtn.addEventListener("click", () => {
        const building = getSelectedBuilding();
        if (building) loadBuildingIntoForm(building, true);
    });

    dom.resetFormBtn.addEventListener("click", resetFormToEmpty);
    dom.deleteMockBuildingBtn.addEventListener("click", handleDeleteMockBuilding);
    dom.buildingForm.addEventListener("submit", handleStructureSubmit);

    dom.formLevelsContainer.addEventListener("click", (e) => {
        const actionEl = e.target.closest("[data-action]");
        if (!actionEl) return;
        const action = actionEl.dataset.action;
        const lvlIdx = Number(actionEl.dataset.levelIndex);
        const roomIdx = Number(actionEl.dataset.roomIndex);

        if (action === "form-add-level") {
            state.formDraft.levels.push(createEmptyLevelDraft());
            renderStructureForm();
        } else if (action === "form-remove-level" && Number.isFinite(lvlIdx)) {
            state.formDraft.levels.splice(lvlIdx, 1);
            renderStructureForm();
        } else if (action === "form-add-room" && Number.isFinite(lvlIdx)) {
            const lvl = state.formDraft.levels[lvlIdx];
            if (lvl) {
                lvl.rooms.push(createEmptyRoomDraft(lvl));
                renderStructureForm();
            }
        } else if (action === "form-remove-room" && Number.isFinite(lvlIdx) && Number.isFinite(roomIdx)) {
            const lvl = state.formDraft.levels[lvlIdx];
            if (lvl) {
                lvl.rooms.splice(roomIdx, 1);
                renderStructureForm();
            }
        }
    });

    dom.formLevelsContainer.addEventListener("input", (e) => {
        const target = e.target;
        const lvlIdx = Number(target.dataset.levelIndex);
        if (!Number.isFinite(lvlIdx) || !state.formDraft.levels[lvlIdx]) return;

        if (target.dataset.levelField) {
            state.formDraft.levels[lvlIdx][target.dataset.levelField] = target.value;
            return;
        }

        const roomIdx = Number(target.dataset.roomIndex);
        const field = target.dataset.field;
        if (Number.isFinite(roomIdx) && field && state.formDraft.levels[lvlIdx].rooms[roomIdx]) {
            const room = state.formDraft.levels[lvlIdx].rooms[roomIdx];
            room[field] = target.value;

            const previewCell = dom.formLevelsContainer.querySelector(`[data-preview="${lvlIdx}-${roomIdx}"]`);
            if (previewCell) {
                const cube = parseLocaleDecimal(room.cube);
                const heating = parseLocaleDecimal(room.heating);
                previewCell.textContent =
                    Number.isFinite(cube) && Number.isFinite(heating) && cube > 0 && heating >= 0
                        ? formatNum(computeHeatingPerCube(cube, heating))
                        : "—";
            }
            updateFormLiveSummary();
        }
    });

    // View 3: Heating norm search
    dom.normSearchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        runNormSearch();
    });

    dom.normBuildingSelect.addEventListener("change", (e) => {
        const id = parseStrictInt(e.target.value);
        if (Number.isFinite(id)) {
            state.selectedBuildingId = id;
            dom.globalBuildingSelect.value = String(id);
            renderParametersView();
            refreshSelectedBuilding();
            runNormSearch();
        }
    });

    for (const btn of dom.presetButtons) {
        btn.addEventListener("click", () => {
            dom.normValueInput.value = btn.dataset.norm;
            runNormSearch();
        });
    }

    dom.normResultsBody.addEventListener("click", (e) => {
        const row = e.target.closest("[data-action='inspect-norm-room']");
        if (!row) return;
        const bId = parseStrictInt(row.dataset.buildingId);
        const lId = parseStrictInt(row.dataset.levelId);
        const rId = parseStrictInt(row.dataset.roomId);
        if (Number.isFinite(bId) && Number.isFinite(lId) && Number.isFinite(rId)) {
            openRoomDrawer(bId, lId, rId);
        }
    });

    // Drawer
    dom.drawerCloseBtn.addEventListener("click", closeDrawer);
    dom.detailOverlay.addEventListener("click", (e) => {
        if (e.target === dom.detailOverlay) closeDrawer();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !dom.detailOverlay.classList.contains("is-hidden")) {
            closeDrawer();
        }
    });
}

// --- Bootstrap ---

async function init() {
    dom.dataModeBadge.textContent = isMockMode ? "Tryb mock" : "REST API";
    dom.dataModeBadge.title = isMockMode
        ? "Dane lokalne w przeglądarce (USE_MOCK w js/config.js)."
        : "Dane pochodzą z REST API aplikacji.";
    bindEvents();
    try {
        await reloadBuildings();
    } catch (err) {
        syncBuildingSelectors();
        renderParametersView();
        showBanner(describeError(err, "Nie udało się pobrać listy budynków."), "error", 0);
    }
    resetFormToEmpty();
}

init().catch((err) => {
    showBanner(describeError(err, "Nie udało się uruchomić interfejsu."), "error", 0);
});

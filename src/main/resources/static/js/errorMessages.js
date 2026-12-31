/**
 * Tłumaczy błędy z ApiExceptionHandler.java na komunikaty dla użytkownika GUI.
 */
const NOT_FOUND_LABELS = {
    Building: "Nie znaleziono budynku",
    Level: "Nie znaleziono poziomu",
    Room: "Nie znaleziono pomieszczenia"
};

export function describeError(err, fallback) {
    const message = err?.error || "";

    if (err?.status === 0) {
        return "Brak połączenia z serwerem. Sprawdź, czy aplikacja jest uruchomiona, i spróbuj ponownie.";
    }

    const notFound = /^(Building|Level|Room) (-?\d+) not found$/.exec(message);
    if (notFound) {
        return `${NOT_FOUND_LABELS[notFound[1]]} o ID ${notFound[2]}.`;
    }
    if (message === "Missing required parameter 'norm'") {
        return "Podaj normę zużycia ciepła.";
    }
    const invalidNorm = /^Parameter 'norm' has invalid value '(.*)'$/.exec(message);
    if (invalidNorm) {
        return `Norma musi być liczbą (podano „${invalidNorm[1]}”).`;
    }
    if (message === "Heating norm must be a finite, non-negative number") {
        return "Norma musi być skończoną liczbą nieujemną.";
    }
    if (message === "Request body is missing or malformed") {
        return "Serwer odrzucił dane budynku jako niepoprawne. Sprawdź identyfikatory i wartości liczbowe.";
    }
    if (err?.status >= 500) {
        return `Wystąpił błąd serwera (${err.status}). Spróbuj ponownie później.`;
    }
    return message || fallback;
}

/**
 * Przykładowe dane wejściowe (format identyczny z żądaniem POST /buildings).
 * Używane wyłącznie w trybie mock, zanim zostanie podpięte REST API.
 */
export const INITIAL_MOCK_BUILDINGS = [
    {
        id: 1,
        name: "Budynek A – Biurowiec Główny",
        levels: [
            {
                id: 10,
                name: "Parter",
                rooms: [
                    { id: 101, name: "Recepcja i hol", area: 48.0, cube: 168.0, heating: 134.4, light: 620.0 },
                    { id: 102, name: "Kotłownia", area: 14.5, cube: 43.5, heating: 95.7, light: 120.0 },
                    { id: 103, name: "Sala konferencyjna A", area: 36.0, cube: 108.0, heating: 118.8, light: 540.0 }
                ]
            },
            {
                id: 11,
                name: "Piętro 1",
                rooms: [
                    { id: 111, name: "Biuro księgowości", area: 42.0, cube: 117.6, heating: 105.8, light: 480.0 },
                    { id: 112, name: "Serwerownia", area: 12.0, cube: 36.0, heating: 64.8, light: 180.0 },
                    { id: 113, name: "Kuchnia socjalna", area: 18.0, cube: 50.4, heating: 65.5, light: 210.0 }
                ]
            },
            {
                id: 12,
                name: "Piętro 2",
                rooms: [
                    { id: 121, name: "Dział projektowy", area: 68.0, cube: 190.4, heating: 142.8, light: 820.0 },
                    { id: 122, name: "Gabinet zarządu", area: 26.0, cube: 78.0, heating: 78.0, light: 260.0 }
                ]
            }
        ]
    },
    {
        id: 2,
        name: "Budynek B – Centrum Laboratoryjne",
        levels: [
            {
                id: 20,
                name: "Parter techniczny",
                rooms: [
                    { id: 201, name: "Laboratorium pomiarowe", area: 54.0, cube: 172.8, heating: 224.6, light: 780.0 },
                    { id: 202, name: "Skład techniczny (niepełne dane)", area: 9.0, cube: 0.0, heating: 12.0, light: 60.0 }
                ]
            },
            {
                id: 21,
                name: "Piętro laboratoryjne",
                rooms: [
                    { id: 211, name: "Pracownia chemiczna", area: 44.0, cube: 140.8, heating: 253.4, light: 660.0 },
                    { id: 212, name: "Magazyn odczynników", area: 16.0, cube: 48.0, heating: 33.6, light: 140.0 }
                ]
            }
        ]
    },
    {
        id: 3,
        name: "Budynek C – Pawilon Magazynowy",
        levels: [
            {
                id: 30,
                name: "Hala główna",
                rooms: [
                    { id: 301, name: "Strefa przyjęć", area: 120.0, cube: 540.0, heating: 432.0, light: 960.0 },
                    { id: 302, name: "Biuro magazyniera", area: 20.0, cube: 60.0, heating: 90.0, light: 220.0 }
                ]
            }
        ]
    }
];

/**
 * Szablon budynku do szybkiego wstawienia przez przycisk "Wczytaj przykład" w formularzu.
 */
export const SAMPLE_FORM_TEMPLATE = {
    id: 4,
    name: "Budynek D – Pawilon Dydaktyczny",
    levels: [
        {
            id: 40,
            name: "Parter",
            rooms: [
                { id: 401, name: "Sala wykładowa 01", area: 60.0, cube: 210.0, heating: 252.0, light: 720.0 },
                { id: 402, name: "Portiernia", area: 10.0, cube: 30.0, heating: 48.0, light: 110.0 }
            ]
        },
        {
            id: 41,
            name: "Piętro 1",
            rooms: [
                { id: 411, name: "Laboratorium komputerowe", area: 45.0, cube: 135.0, heating: 216.0, light: 540.0 }
            ]
        }
    ]
};

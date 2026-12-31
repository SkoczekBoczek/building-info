# Building Info

## Opis projektu

Dla administratorów budynków, którzy pragną optymalizować koszty zarządzania budynkami, nasza aplikacja **Building Info** umożliwi pozyskanie informacji o parametrach budynku na poziomie pomieszczeń, kondygnacji oraz całych budynków. Aplikacja będzie dostępna poprzez GUI, a także jako zdalne API, dzięki czemu można ją zintegrować z istniejącymi narzędziami.

## Struktura danych

- **Lokacja** to budynek, poziom lub pomieszczenie.
- **Budynek** może składać się z poziomów, a te z pomieszczeń.
- **Każda lokalizacja** jest charakteryzowana przez:
  - `id` – unikalny identyfikator
  - `name` – opcjonalna nazwa lokalizacji
- **Pomieszczenie** dodatkowo jest charakteryzowane przez:
  - `area` – powierzchnia w m²
  - `cube` – kubatura pomieszczenia w m³
  - `heating` – poziom zużycia energii ogrzewania (`float`)
  - `light` – łączna moc oświetlenia

## GUI

Po uruchomieniu aplikacji (`mvn spring-boot:run`) interfejs jest dostępny pod adresem <http://localhost:8080/> i korzysta z opisanego niżej REST API. Budynki są przechowywane w pamięci serwera, więc znikają po jego restarcie.

Do pracy nad samym widokiem, bez backendu, można ustawić `USE_MOCK: true` w `src/main/resources/static/js/config.js`.

## API

Wszystkie endpointy przyjmują lub zwracają dane w formacie JSON.

| Metoda | Endpoint | Działanie |
| --- | --- | --- |
| `POST` | `/buildings` | Dodaje budynek wraz z poziomami i pomieszczeniami albo zastępuje budynek o tym samym ID. Zwraca zapisany budynek jako JSON wraz z wyliczonymi parametrami. |
| `GET` | `/buildings` | Zwraca listę wszystkich zapisanych budynków (posortowaną po ID) wraz z metrykami. |
| `GET` | `/buildings/{buildingId}` | Zwraca budynek oraz zagregowane metryki jego poziomów (`area`, `cube`, `heating`, `light`, `lightPerArea`, `heatingPerCube`). |
| `GET` | `/buildings/{buildingId}/levels/{levelId}` | Zwraca poziom budynku oraz zagregowane metryki jego pomieszczeń (`area`, `cube`, `heating`, `light`, `lightPerArea`, `heatingPerCube`). |
| `GET` | `/buildings/{buildingId}/levels/{levelId}/rooms/{roomId}` | Zwraca pomieszczenie wraz z jego parametrami (`area`, `cube`, `heating`, `light`, `lightPerArea`, `heatingPerCube`). |
| `GET` | `/buildings/{buildingId}/rooms/exceeding-heating-norm?norm={norm}` | Zwraca pomieszczenia budynku, w których zużycie ciepła na m³ (`heating / cube`) jest większe od normy `norm`. Brak budynku → `404`, niepoprawna norma (brak, nie liczba, ujemna) → `400`. |

Dla poziomów i całych budynków wskaźniki `lightPerArea` oraz `heatingPerCube` są wyliczane jako średnia ważona, tj. odpowiednio łączna moc oświetlenia podzielona przez łączną powierzchnię (`light / area`) oraz łączne zużycie energii cieplnej podzielone przez łączną kubaturę (`heating / cube`).

Przykładowe żądanie `POST /buildings` (`Content-Type: application/json`):

```json
{
  "id": 1,
  "name": "Budynek A",
  "levels": [
    {
      "id": 10,
      "name": "Parter",
      "rooms": [
        {
          "id": 101,
          "name": "Sala 101",
          "area": 10.0,
          "cube": 30.0,
          "heating": 60.0,
          "light": 300.0
        }
      ]
    }
  ]
}
```

Przykład wyszukiwania pomieszczeń przekraczających normę zużycia ciepła:

```
GET /buildings/1/rooms/exceeding-heating-norm?norm=1.0
```

```json
[
  {
    "levelId": 10,
    "roomId": 101,
    "roomName": "Sala 101",
    "cube": 30.0,
    "heating": 60.0,
    "heatingPerCube": 2.0
  }
]
```

Pomieszczenie przekracza normę, gdy `heating / cube > norm` (ostra nierówność). Pomieszczenia z niepoprawnymi danymi (kubatura ≤ 0 lub brak liczby) są pomijane.

## Wydania

Wypchnięcie tagu uruchamia GitHub Actions, które po udanym buildzie tworzy GitHub Release z plikami `building-info-<wersja>.jar` i `building-info-<wersja>-javadoc.zip`. Nazwy plików pochodzą z `<version>` w `pom.xml`, dlatego przed otagowaniem wersja musi być zaktualizowana.

```
git tag 2.0.0
git push origin 2.0.0
```

## Diagram klas UML

![Diagram klas UML](Diagram%20UML.png)

## Zespół projektowy

- **Scrum Master:** Nikodem Witkowski, [@SkoczekBoczek](https://github.com/SkoczekBoczek)
- **Proxy Product Owner:** Adrian Ciesielski, [@Kruwczak](https://github.com/Kruwczak)
- **Developer:** Jakub Stasierski, [@JakubS-001](https://github.com/JakubS-001)
- **Developer:** Jakub Walkowiak, [@Lejkus](https://github.com/Lejkus)

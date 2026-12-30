# Retrospektywa Sprintu #1

**Projekt:** Building Info  
**Zespół:** Nikodem Witkowski (Scrum Master), Adrian Ciesielski (Proxy PO), Jakub Stasierski, Jakub Walkowiak  
**Podsumowanie Sprintu #1:** W Sprincie 1 zrealizowaliśmy 6 elementów Product Backlogu (`#1`-`#6`, łącznie 6,5 BV) - wdrożyliśmy REST API, logikę opartą na wzorcu Kompozyt, CI w GitHub Actions, 40 testów, Javadoc oraz diagram UML. Całość wydaliśmy jako wersję `1.0.2`.


## Co poszło dobrze

- Równy podział pracy w zespole - każdy zrealizował zbliżoną liczbę zadań i Pull Requestów.
- Sprawny proces PR i code review - zmiany trafiały na `main` dopiero po przejrzeniu przez inną osobę i przejściu testów w GitHub Actions.
- Solidne testy logiki i API - 40 testów jednostkowych i integracyjnych pozwoliło wyłapać przypadki brzegowe (m.in. brakujące listy, ujemne wartości, błędne parametry zapytań).
- Porządek w Product Backlogu i Sprint Backlogu - zadania techniczne (`#11`-`#17`) zostały czytelnie podpięte jako sub-issues pod odpowiadające im elementy Product Backlogu (`#1`-`#6`).


## Co wymaga poprawy (problemy ze Sprintu #1)

1. Zbyt późne zaplanowanie zadań z Definition of Done - zadania dotyczące automatycznego Javadocu, diagramu UML, logowania `INFO` i tagu wydania (`#25`-`#28`) dodaliśmy dopiero pod koniec sprintu.
2. Ręczne publikowanie GitHub Release - po wypchnięciu tagu paczkę `.jar` i dokumentację `-javadoc.zip` trzeba było ręcznie dołączać do Release.
3. Konflikty przy scalaniu i drobne pozostałości z szablonu - równoległa praca nad kontrolerem i logiką wywołała konflikty w PR `#24`, a w kodzie zostały nieużywana klasa `BuildingInfo.java`, nieużywany parametr `params` w kontrolerze oraz nieaktywne `repo.spring.io` w `pom.xml` (ostrzeżenia HTTP 401 podczas budowania).


## Akcje naprawcze na Sprint #2

| #   | Akcja naprawcza                                                                                                                                                                               | Jak weryfikujemy wdrożenie                                                                                                        | Powiązane zadania (Sprint #2) |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| 1   | Zaplanowanie wszystkich wymagań DoD od początku sprintu (testy z mockami Mockito, pełny Javadoc w kolejnych klasach, aktualizacja UML, wydanie `2.0.0`).                                  | Wszystkie zadania techniczne są utworzone w Milestone `Sprint 2`, przypisane do osób i monitorowane na tablicy od startu sprintu. | `#35`, `#36`, `#37`, `#43`    |
| 2   | Automatyzacja publikacji GitHub Release w GitHub Actions: po wypchnięciu tagu workflow automatycznie tworzy Release z `.jar` i `-javadoc.zip`.                                             | Zmergowany PR z aktualizacją `.github/workflows/maven.yml` oraz automatycznie wygenerowany Release na koniec Sprintu #2.          | `#41`                         |
| 3   | Posprzątanie pozostałości po Sprincie #1: usunięcie `BuildingInfo.java` i jej testów, usunięcie parametru `params` w `BuildingInfoController` oraz usunięcie `repo.spring.io` z `pom.xml`. | Zmergowany PR porządkowy oraz czysty build `mvn -B clean package` bez ostrzeżeń HTTP 401.                                         | `#42`                         |
| 4   | Częstsza synchronizacja gałęzi z `main` oraz bieżąca aktualizacja `README.md` i Javadocu w ramach PR-ów.                                                                                  | Mniej konfliktów przy scalaniu oraz sprawdzanie aktualności dokumentacji podczas każdego code review.                             | Zasada zespołu                |

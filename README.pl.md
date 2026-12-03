# Manager 2.0 GUI

[English](README.md) | **Polski** | [Deutsch](README.de.md)

**Wersja przed wydaniem 1.0.0-RC - 26 listopada 2026**

Manager 2.0 GUI to frontend w React/TypeScript dla backendu logistycznego
Manager 2.0. Zawiera ekrany magazynu, przesyłek, procesów, oddziałów, kurierów,
użytkowników i konfiguracji, a także osobny Internal Panel właściciela platformy.

![Pulpit oddziału](docs/screenshots/pl/light/dashboard.png)

## Środowisko produkcyjne

Wersja produkcyjna działa pod adresem **https://app.managerv2.net**. Serwuje ją nginx razem z serwisami backendu
na AWS. Buduje ją `scripts/aws/build-and-push.sh` z repozytorium backendu z `REACT_APP_SERVER_URL=/v1/api`
i `REACT_APP_GATEWAY_URL=/gateway`. nginx (`infra/ec2/nginx.conf` w repozytorium backendu) kieruje
`/gateway/<serwis>/` bezpośrednio do mikroserwisów. Infrastrukturę i deploy opisuje README backendu.

## Dostęp MCP

Profil użytkownika obsługuje dedykowane klucze MCP: opcjonalny termin ważności, maskowanie i odsłanianie na pięć sekund,
kopiowanie i unieważnianie. Administrator w **Użytkownicy → Dostęp MCP** blokuje użytkownikowi MCP, unieważnia klucze
i ustawia widoczność oraz odczyt/zapis dla obszarów w dotychczasowym zakresie zarządzania użytkownikami. Wymagana
jest migracja backendu oraz endpointy `/auth/me/mcp-keys` i `/users/{userId}/mcp-access`.
Klient MCP widzi zmienione prawa po odświeżeniu listy narzędzi.

## O aplikacji

Manager 2.0 to aplikacja biurowa dla firm kurierskich i logistycznych. Po
zalogowaniu pracownik widzi pulpit swojego oddziału: liczbę przesyłek, aktywne
zwroty, obrót, wykres wolumenu z 7/14/30 dni oraz mapę połączonych oddziałów.
Z górnego menu rejestruje i śledzi przesyłki, obsługuje doręczenia i zwroty,
tworzy palety, zarządza oddziałami wraz z obszarami doręczeń i planami magazynu,
prowadzi katalog punktów odbioru i paczkomatów, przegląda procesy backendu
i rozmawia ze współpracownikami na czacie organizacji. Każdy ekran otwiera się
w osobnej karcie, więc można równolegle pracować na kilku przesyłkach lub
oddziałach. Interfejs jest zwarty i oparty na tabelach, z mapami
(OpenStreetMap/Leaflet) tam, gdzie liczy się lokalizacja. Aplikacja jest dostępna
po polsku, angielsku i niemiecku i ma zestaw motywów; poniższe zrzuty pokazują
motywy Jasny, Grafitowy i Magazyn.

## Zrzuty ekranu

Te same ekrany w trzech z dostępnych motywów. Kliknij miniaturę lub nazwę motywu, aby otworzyć obraz w pełnym rozmiarze.

<table>
  <tr>
    <th>Jasny</th>
    <th>Grafitowy</th>
    <th>Magazyn</th>
  </tr>
  <tr>
    <td><a href="docs/screenshots/pl/light/dashboard.png"><img src="docs/screenshots/pl/light/dashboard.png" alt="Pulpit – Jasny"></a></td>
    <td><a href="docs/screenshots/pl/graphite/dashboard.png"><img src="docs/screenshots/pl/graphite/dashboard.png" alt="Pulpit – Grafitowy"></a></td>
    <td><a href="docs/screenshots/pl/warehouse/dashboard.png"><img src="docs/screenshots/pl/warehouse/dashboard.png" alt="Pulpit – Magazyn"></a></td>
  </tr>
</table>

| Ekran | Co pokazuje | Jasny | Grafitowy | Magazyn |
| --- | --- | --- | --- | --- |
| Pulpit | Wskaźniki oddziału, wykres obrotu, mapa sieci | [Jasny](docs/screenshots/pl/light/dashboard.png) | [Grafitowy](docs/screenshots/pl/graphite/dashboard.png) | [Magazyn](docs/screenshots/pl/warehouse/dashboard.png) |
| Przesyłki | Lista przesyłek z zakładkami statusów, filtrami i akcjami | [Jasny](docs/screenshots/pl/light/shipments.png) | [Grafitowy](docs/screenshots/pl/graphite/shipments.png) | [Magazyn](docs/screenshots/pl/warehouse/shipments.png) |
| Szczegóły przesyłki | Dane, doręczenie, historia, koszty, etykieta QR i eksport | [Jasny](docs/screenshots/pl/light/shipment-details.png) | [Grafitowy](docs/screenshots/pl/graphite/shipment-details.png) | [Magazyn](docs/screenshots/pl/warehouse/shipment-details.png) |
| Doręczenia | Rejestr doręczeń z trasą, stanem i krokami | [Jasny](docs/screenshots/pl/light/deliveries.png) | [Grafitowy](docs/screenshots/pl/graphite/deliveries.png) | [Magazyn](docs/screenshots/pl/warehouse/deliveries.png) |
| Zwroty | Wyszukiwanie zwrotów i tabela zwrotów oddziału | [Jasny](docs/screenshots/pl/light/returns.png) | [Grafitowy](docs/screenshots/pl/graphite/returns.png) | [Magazyn](docs/screenshots/pl/warehouse/returns.png) |
| Palety | Palety z przewoźnikiem, etykietami i dokumentami transportowymi | [Jasny](docs/screenshots/pl/light/pallets.png) | [Grafitowy](docs/screenshots/pl/graphite/pallets.png) | [Magazyn](docs/screenshots/pl/warehouse/pallets.png) |
| Oddziały | Mapa obszarów doręczeń i lista oddziałów | [Jasny](docs/screenshots/pl/light/departments.png) | [Grafitowy](docs/screenshots/pl/graphite/departments.png) | [Magazyn](docs/screenshots/pl/warehouse/departments.png) |
| Mapa oddziału | Plan magazynu z lokalizacjami palet | [Jasny](docs/screenshots/pl/light/department-map.png) | [Grafitowy](docs/screenshots/pl/graphite/department-map.png) | [Magazyn](docs/screenshots/pl/warehouse/department-map.png) |
| Obszar doręczeń | Rysowanie obszaru obsługiwanego przez oddział | [Jasny](docs/screenshots/pl/light/delivery-area.png) | [Grafitowy](docs/screenshots/pl/graphite/delivery-area.png) | [Magazyn](docs/screenshots/pl/warehouse/delivery-area.png) |
| Punkty odbioru | Katalog punktów odbioru i paczkomatów na mapie | [Jasny](docs/screenshots/pl/light/pickup-points.png) | [Grafitowy](docs/screenshots/pl/graphite/pickup-points.png) | [Magazyn](docs/screenshots/pl/warehouse/pickup-points.png) |
| Procesy | Log procesów mikroserwisów ze statusem | [Jasny](docs/screenshots/pl/light/processes.png) | [Grafitowy](docs/screenshots/pl/graphite/processes.png) | [Magazyn](docs/screenshots/pl/warehouse/processes.png) |
| Czat | Czat organizacji z katalogiem pracowników | [Jasny](docs/screenshots/pl/light/chat.png) | [Grafitowy](docs/screenshots/pl/graphite/chat.png) | [Magazyn](docs/screenshots/pl/warehouse/chat.png) |
| Konfiguracja globalna | Ustawienia operatora w podziale na sekcje | [Jasny](docs/screenshots/pl/light/global-configuration.png) | [Grafitowy](docs/screenshots/pl/graphite/global-configuration.png) | [Magazyn](docs/screenshots/pl/warehouse/global-configuration.png) |
| Kurierzy | Lista kurierów ze statusem prawa jazdy, certyfikatów i pojazdu | [Jasny](docs/screenshots/pl/light/couriers.png) | [Grafitowy](docs/screenshots/pl/graphite/couriers.png) | [Magazyn](docs/screenshots/pl/warehouse/couriers.png) |
| Użytkownicy | Użytkownicy operatora z loginem, e-mailem, oddziałem i rolą | [Jasny](docs/screenshots/pl/light/users.png) | [Grafitowy](docs/screenshots/pl/graphite/users.png) | [Magazyn](docs/screenshots/pl/warehouse/users.png) |
| Incydenty | Incydenty przesyłek z wagą, stanem i osobą odpowiedzialną | [Jasny](docs/screenshots/pl/light/incidents.png) | [Grafitowy](docs/screenshots/pl/graphite/incidents.png) | [Magazyn](docs/screenshots/pl/warehouse/incidents.png) |
| Analityka | Przychód, koszty, wynik i prognoza organizacji | [Jasny](docs/screenshots/pl/light/analytics.png) | [Grafitowy](docs/screenshots/pl/graphite/analytics.png) | [Magazyn](docs/screenshots/pl/warehouse/analytics.png) |

<details>
<summary>Wszystkie ekrany w motywie Jasny</summary>

<p>
  <img src="docs/screenshots/pl/light/dashboard.png" alt="Pulpit – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/shipments.png" alt="Przesyłki – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/shipment-details.png" alt="Szczegóły przesyłki – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/deliveries.png" alt="Doręczenia – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/returns.png" alt="Zwroty – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/pallets.png" alt="Palety – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/departments.png" alt="Oddziały – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/department-map.png" alt="Mapa oddziału – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/delivery-area.png" alt="Obszar doręczeń – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/pickup-points.png" alt="Punkty odbioru – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/processes.png" alt="Procesy – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/chat.png" alt="Czat – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/global-configuration.png" alt="Konfiguracja globalna – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/couriers.png" alt="Kurierzy – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/users.png" alt="Użytkownicy – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/incidents.png" alt="Incydenty – Jasny" width="49%">
  <img src="docs/screenshots/pl/light/analytics.png" alt="Analityka – Jasny" width="49%">
</p>
</details>

<details>
<summary>Wszystkie ekrany w motywie Grafitowy</summary>

<p>
  <img src="docs/screenshots/pl/graphite/dashboard.png" alt="Pulpit – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/shipments.png" alt="Przesyłki – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/shipment-details.png" alt="Szczegóły przesyłki – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/deliveries.png" alt="Doręczenia – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/returns.png" alt="Zwroty – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/pallets.png" alt="Palety – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/departments.png" alt="Oddziały – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/department-map.png" alt="Mapa oddziału – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/delivery-area.png" alt="Obszar doręczeń – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/pickup-points.png" alt="Punkty odbioru – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/processes.png" alt="Procesy – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/chat.png" alt="Czat – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/global-configuration.png" alt="Konfiguracja globalna – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/couriers.png" alt="Kurierzy – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/users.png" alt="Użytkownicy – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/incidents.png" alt="Incydenty – Grafitowy" width="49%">
  <img src="docs/screenshots/pl/graphite/analytics.png" alt="Analityka – Grafitowy" width="49%">
</p>
</details>

<details>
<summary>Wszystkie ekrany w motywie Magazyn</summary>

<p>
  <img src="docs/screenshots/pl/warehouse/dashboard.png" alt="Pulpit – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/shipments.png" alt="Przesyłki – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/shipment-details.png" alt="Szczegóły przesyłki – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/deliveries.png" alt="Doręczenia – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/returns.png" alt="Zwroty – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/pallets.png" alt="Palety – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/departments.png" alt="Oddziały – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/department-map.png" alt="Mapa oddziału – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/delivery-area.png" alt="Obszar doręczeń – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/pickup-points.png" alt="Punkty odbioru – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/processes.png" alt="Procesy – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/chat.png" alt="Czat – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/global-configuration.png" alt="Konfiguracja globalna – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/couriers.png" alt="Kurierzy – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/users.png" alt="Użytkownicy – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/incidents.png" alt="Incydenty – Magazyn" width="49%">
  <img src="docs/screenshots/pl/warehouse/analytics.png" alt="Analityka – Magazyn" width="49%">
</p>
</details>

## Technologie

- React 18 z TypeScript
- Create React App / `react-scripts`
- Material UI
- React Router
- Klienty HTTP oparte na Axios
- Leaflet do map tras przesyłek
- Generowanie kodów QR na etykiety przesyłek
- Jest i React Testing Library

## Główne funkcje

- Logowanie i uwierzytelnione klienty HTTP.
- Powłoka aplikacji z kartami i tytułami kart zależnymi od trasy.
- Pulpit oddziału z metrykami przesyłek i zwrotów, wykresem obrotu z 7/14/30 dni,
  ostatnią aktywnością operacyjną i mapą bezpośrednich połączeń oddziału; kafelki
  nawigacji po modułach pozostają osobnym komponentem wielokrotnego użytku.
- Lista przesyłek, formularz tworzenia, widok szczegółów/edycji i historia przesyłki, w tym sposób nadania i doręczenia.
- Katalog punktów odbioru z tworzeniem, edycją, akcjami cyklu życia, filtrami i mapą lokalizacji.
- Wybór punktu odbioru z mapy z wyszukiwaniem po ulicy/mieście podczas tworzenia i edycji przesyłki; w przesyłce zapisywany jest identyfikator punktu, a użytkownikowi pokazywany jest jego kod.
- Mapa historii przesyłki z trasą przez oddziały i przetłumaczonymi nazwami zdarzeń.
- Pobieranie dokumentów przesyłki, podgląd i wydruk etykiety QR.
- Rejestracja zwrotów, lista i szczegóły, akcje przetwarzania/zakończenia/anulowania, zmiana powodu i walidacja tokenu.
- Lista dostaw ze zwijanymi filtrami, sortowaniem po stronie serwera, akcjami zbiorczymi i dla wierszy oraz szczegóły dostawy z etapami cyklu życia, potwierdzeniem doręczenia, mapą trasy, powiązanymi dostawami i historią zmian.
- Lista oddziałów i tworzenie oddziału. Lista pokazuje mapę zapisanych granic obszarów doręczeń i lokalizacji oddziałów zgodnie z filtrami listy. Kliknięcie oddziału otwiera osobną kartę (`/departments/:departmentId`) z edytowalnymi danymi, użytkownikami, mapą oddziału i edytorem obszaru doręczeń.
- Edytor obszaru doręczeń: rysowanie wielu granic na dużej mapie Leaflet (z widokiem rozszerzonym), zamykanie granicy w punkcie początkowym, dodawanie i przeciąganie wierzchołków oraz zapis szkicu w pamięci lokalnej przeglądarki. W Konfiguracja globalna → Oddziały ustawienie automatycznego obszaru doręczeń dzieli Polskę między aktywne oddziały z poprawnymi współrzędnymi przy zapisie i po utworzeniu oddziału. Zastępuje lokalne szkice uczestniczących oddziałów. W tej samej sekcji można łączyć każdy nowy oddział z najbliższą aktywną sortownią oraz ukryć w GUI usuwanie i archiwizację oddziałów. Te flagi i szkice obszarów są lokalne dla przeglądarki; API nie egzekwuje tych ograniczeń. Połączenia sieci są zapisywane przez API sieci doręczeń. Szkice obszarów nie wpływają na przypisywanie przesyłek. Odległość liczona jest w przybliżonym płaskim rzucie mapy; drogi i czas przejazdu nie są brane pod uwagę. Dołączony, przybliżony kontur Polski pochodzi z [Natural Earth 1:10m Admin-0](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/) przez [zbiór GeoJSON geo-countries](https://github.com/datasets/geo-countries) (domena publiczna).
- Mapa oddziału: edytor SVG w widoku z góry dla pomieszczeń, ścian, alejek, stref, regałów i miejsc składowania (zoom, przesuwanie, siatka, przenoszenie, obrót, zmiana rozmiaru, cofanie) oraz tryb operacyjny do odkładania, przenoszenia, rezerwowania, wyszukiwania i śledzenia lokalizacji palet. Korzysta z endpointów `/department-maps` Managera.
- Lista kurierów, szczegóły i tworzenie kuriera.
- Lista procesów i szczegóły procesu.
- Zarządzanie użytkownikami z oknami tworzenia, edycji, ról i uprawnień.
- Czat organizacji oparty na prawdziwym katalogu użytkowników i trwałych rozmowach REST, z wyszukiwaniem i dymkami rozmów zgrupowanymi w prawym dolnym rogu.
- Parowanie urządzeń.
- Panele konfiguracji globalnej, geokodowania i integracji.
- Strona statusu mikroserwisów.
- Strona profilu użytkownika.
- Internal Panel: aplikacja właściciela platformy z osobnym logowaniem i zarządzaniem operatorami.
- Plany subskrypcji operatorów (`MINI`, `BASIC`, `ENTERPRISE`) zarządzane w obszarze operatora w Internal Panel; operatorzy
  bez planu albo z planem wygasłym lub jeszcze nierozpoczętym widzą ekran z prośbą o kontakt z pomocą techniczną.
- Lista palet, szczegóły, dokumenty, przypisanie przewoźnika, skanowanie przesyłek i widok skanowania przy rozładunku palet.
- Lista incydentów, szczegóły, okna zgłaszania i rozwiązywania (także przepakowanie) ze statystykami, filtrami i przypisaniem.
- Mapa floty z pojazdami na aktywnych trasach i przejechaną trasą wybranego pojazdu.
- Panel analityki z porównaniem oddziałów, rejestrem kosztów i wykresami prognozy przesyłek.
- Moduły przewoźników i kierowców, widok dziennika audytu oraz onboarding użytkownika ze zgodami i samouczkiem.
- Wybór motywu kolorystycznego, w tym motyw o wysokim kontraście.
- Tłumaczenia polskie, angielskie i niemieckie.

Część tras to zaślepki planowanych modułów: pojazdy, doręczenia kurierskie,
dostawcy, umowy, rozliczenia i pomoc.

## Internal Panel

Internal Panel (`/super-admin`) to aplikacja właściciela platformy z osobnym logowaniem. Służy do zarządzania
operatorami (dane, użytkownicy, oddziały, kurierzy, funkcje i limity, ustawienia, płatności, plan, dostęp, urządzenia,
read modele i RODO), pokazuje macierz funkcji wszystkich operatorów wraz ze statusem systemu, trybem serwisowym,
zmiennymi systemowymi i nieudanymi zdarzeniami oraz zawiera konta panelu, dziennik audytu platformy i ogłoszenia
dla operatorów.

<p>
  <a href="docs/screenshots/pl/internal-panel/operators.png"><img src="docs/screenshots/pl/internal-panel/operators.png" alt="Internal Panel – operatorzy" width="49%"></a>
  <a href="docs/screenshots/pl/internal-panel/features.png"><img src="docs/screenshots/pl/internal-panel/features.png" alt="Internal Panel – macierz funkcji" width="49%"></a>
  <a href="docs/screenshots/pl/internal-panel/accounts.png"><img src="docs/screenshots/pl/internal-panel/accounts.png" alt="Internal Panel – konta panelu" width="49%"></a>
  <a href="docs/screenshots/pl/internal-panel/audit.png"><img src="docs/screenshots/pl/internal-panel/audit.png" alt="Internal Panel – dziennik audytu" width="49%"></a>
</p>

## Tryb impersonacji

Właściciel platformy może pracować w aplikacji operatora w imieniu jego superadministratora, ale tylko za zgodą
operatora:

- W obszarze operatora w Internal Panel przycisk **Tryb impersonacji** otwiera okno, w którym właściciel
  platformy wysyła prośbę o zgodę z opcjonalnym powodem widocznym dla operatora. Okno odświeża status prośby co pięć
  sekund.
- Superadministratorzy operatora widzą prośbę na pasku u góry aplikacji i w powiadomieniach w nawigacji. Wybierają
  czas dostępu (od 30 minut do 8 godzin) i zatwierdzają lub odrzucają prośbę, a aktywny dostęp mogą później cofnąć.
  Lista aktualizuje się na bieżąco przez WebSocket.
- Po zatwierdzeniu **Wejdź do aplikacji** otwiera aplikację operatora w nowej karcie z pełnymi uprawnieniami jego
  superadministratora. Sesja trwa najwyżej 30 minut i kończy się wcześniej, gdy dostęp wygaśnie albo zostanie cofnięty.
- Podczas sesji baner **Tryb impersonacji** pokazuje, kto pracuje w imieniu operatora. **Zakończ sesję** wylogowuje
  i wraca do listy operatorów w Internal Panel. Ekran trybu serwisowego nie jest pokazywany podczas impersonacji.
- Każda zmiana wykonana podczas impersonacji trafia do dziennika audytu platformy.

<p>
  <a href="docs/screenshots/pl/internal-panel/impersonation-consent.png"><img src="docs/screenshots/pl/internal-panel/impersonation-consent.png" alt="Impersonacja – prośba o zgodę" width="49%"></a>
  <a href="docs/screenshots/pl/internal-panel/impersonation-session.png"><img src="docs/screenshots/pl/internal-panel/impersonation-session.png" alt="Impersonacja – aplikacja operatora z banerem impersonacji" width="49%"></a>
</p>

Korzysta z endpointów backendu `/operators/{operatorId}/impersonation-consents`, `/platform/auth/impersonations`,
`/impersonation-consents` i `/auth/me/impersonation`.

## Struktura projektu

| Ścieżka | Przeznaczenie |
| --- | --- |
| `src/components` | Strony aplikacji i moduły UI. |
| `src/components/AppShell` | Główny układ, routing, karty i ich zapamiętywanie. |
| `src/auth` | Sesja uwierzytelniania i typy profilu użytkownika. |
| `src/hooks` | Serwisy API i domenowe opakowania HTTP. |
| `src/api` | Wspólny klient backendu i pomocniki wyników/błędów API. |
| `src/config` | Wersja aplikacji, środowisko i ustawienia profilu operacyjnego. |
| `src/i18n` | Tłumaczenia `pl`, `en`, `de` i pomocniki języka. |
| `src/theme` | Wspólny motyw wizualny. |
| `src/utils` | Drobne wspólne narzędzia. |
| `docker/nginx` | Konfiguracja Nginx dla produkcyjnego obrazu Docker. |

## Konfiguracja

Projekt korzysta ze zmiennych środowiskowych Create React App. Lokalne wartości
domyślne są w `.env`.

Najważniejsze zmienne:

- `REACT_APP_SERVER_URL` - główne API Managera, domyślnie `http://localhost:8080/v1/api`
- `REACT_APP_MANAGER_API_URL` - alias API Managera
- `REACT_APP_GATEWAY_URL` - adres bramy, domyślnie `http://localhost:8088/gateway`
- `REACT_APP_DELIVERY_PROTECTION_URL` - serwis ochrony doręczeń
- `REACT_APP_RETURNING_TRACK_MANAGER_URL` - serwis zwrotów
- `REACT_APP_ROUTE_TRACKER_FLOW_URL` - serwis śledzenia tras
- `REACT_APP_VERSION` - wyświetlana wersja aplikacji
- `REACT_APP_MAP_TILE_URL` - szablon adresu kafelków Leaflet
- `REACT_APP_MAP_TILE_ATTRIBUTION` - atrybucja wyświetlana na mapie

Jeśli zmienne kafelków mapy nie są ustawione, aplikacja używa
`https://tile.openstreetmap.org/{z}/{x}/{y}.png` z atrybucją OpenStreetMap.

## Dostępne skrypty

Style UI są podzielone na wspólne kontrolki i style należące do funkcji.
Zasady własności plików i kaskady opisuje [Technical UI](src/theme/technical/README.md).
`check:styles` sprawdza importy arkuszy stylów i kontrast podstawowego tekstu we wszystkich
motywach:

```bash
npm run check:styles
```

Instalacja zależności:

```bash
npm install
```

Uruchomienie serwera deweloperskiego:

```bash
npm start
```

Uruchomienie testów:

```bash
npm test -- --watchAll=false
```

Budowanie wersji produkcyjnej:

```bash
npm run build
```

## Docker

Obraz Docker buduje aplikację React na Node 20 i serwuje wygenerowane pliki
statyczne przez Nginx na porcie `80`.

```bash
docker build -t manager-v2-gui .
```

Istotne argumenty budowania:

- `REACT_APP_SERVER_URL`
- `REACT_APP_GATEWAY_URL`
- `REACT_APP_VERSION`
- `REACT_APP_ENVIRONMENT`

## Wymagania wobec backendu

Do pracy lokalnej frontend oczekuje backendu Managera pod
`http://localhost:8080/v1/api` i bramy pod `http://localhost:8088/gateway`.
Uwierzytelnianie opiera się na ciasteczkach/JWT, a konfiguracja CORS backendu
dopuszcza adres GUI, zwykle `http://localhost:3000`.

Informacje o wydaniach są prowadzone w `CHANGELOG.md`.

Klucze API i MCP są domyślnie zasłonięte. Odsłanianie wymaga migracji szyfrowania w backendzie; starych kluczy zapisanych tylko jako skrót nie da się odsłonić, dopóki nie zostaną wygenerowane ponownie.

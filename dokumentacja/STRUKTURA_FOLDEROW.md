# Gdzie co leży na dysku

Ten plik opisuje foldery. Cel: klucze API nie mieszają się, a kod jest zawsze aktualny w obu wersjach.

## 1. Najważniejsze: jeden kod, dwa środowiska

```
GitHub: MateuszDroz/ministranci_wersja-_PROD_i_TEST
  |-- branch `testing`  -->  Netlify: testnmpnp.netlify.app  (wersja TEST)
  |-- branch `main`     -->  Netlify: nmpnp.netlify.app      (wersja PROD)
```

Kod jest ten sam. Różnią się tylko **zmienne środowiska w Netlify**:

| Zmienna | TEST | PROD |
|---|---|---|
| `GAS_URL` | adres wdrożenia GAS dla TEST | adres wdrożenia GAS dla PROD |
| `ONESIGNAL_APP_ID` | App ID aplikacji testowej | App ID aplikacji produkcyjnej |
| `SITE_URL` | `https://testnmpnp.netlify.app` | `https://nmpnp.netlify.app` |
| `ICONS` | `test` | `prod` |

Kluczy nie ma w kodzie. `config.js` powstaje przy każdym buildzie z tych zmiennych.

## 2. Foldery na komputerze

### `Strona kościół - PROD/index na netlify` — JEDYNE miejsce, gdzie zmieniasz kod

To repozytorium git. Zawiera strony Netlify:

| Plik / folder | Rola |
|---|---|
| `index.html` | powłoka aplikacji, w środku iframe z GAS |
| `checkin.html` | check-in na Mszę (GPS) |
| `tablet.html` | odbicie obecności na tablet |
| `404.html` | strona błędu |
| `build-config.mjs` | tworzy `config.js` i kopiuje ikony z `ikony/` |
| `ikony/prod/` | 7 ikon dla PROD |
| `ikony/test/` | 7 ikon dla TEST |
| `testy/` | testy, które pilnują kluczy i konfiguracji |
| `config.js` | **generowany**, nie edytuj, nie commituj |
| `.env` | Twoje lokalne wartości, nie commituj |

### `Strona kościół - TEST/Pliki GAS` — kod Google Apps Script

`Kod.gs`, `KolejkaPUSH.gs`, `LSOBackend.gs`, `SpojnoscPunktow.gs`, `Tablet.html`,
`indexappscipts.html`, `appscripts.json`.

Ten kod **nie idzie z GitHuba**. Wklejasz go ręcznie w script.google.com:
osobno do projektu TEST, osobno do PROD. Po wklejeniu zrób nową wersję wdrożenia,
inaczej link `/exec` dalej daje stary kod.
**Nie nadpisuj linii z kluczami OneSignal** (są w `Kod.gs`), bo TEST wyśle push do prawdziwych użytkowników.

### `Strona kościół - TEST/kod esp` i `Strona kościół - PROD/kod esp`

Kod ESP32 (`KOD_ESP_2026-11-29.ino`). Tam jest `WEBAPP_URL` — w wersji TEST musi być adres GAS TEST.

### Foldery starych kopii — NIE edytuj, NIE wgrywaj

| Folder | Stan |
|---|---|
| `Strona kościół - TEST/netlify` | stara kopia stron z wpisanymi kluczami |
| `Strona kościół - PROD/pliki gemini/ai do edycji/netlify` | stara kopia stron z wpisanymi kluczami |
| `Strona kościół - PROD/pliki gemini/ai do edycji/Kod.gs` | starsza kopia GAS (bez zmian z grudnia) |

Te foldery nie są już źródłem prawdy. Zmieniasz kod tylko w `index na netlify`.

### Backupy — tylko do czytania

| Folder | Co to |
|---|---|
| `_BACKUP_PROD_2026-12-25_21-10/` | kopia PROD z 25.12.2026 (pliki read-only), `MANIFEST_SHA256.txt` |
| `Strona kościół - PROD/pliki gemini/ai do edycji/backup 25.12.2026 h_20.00` | Twoja kopia GAS — **zakaz dotykania** |

## 3. Zasada, która chroni klucze

1. Klucz jest tylko w dwóch miejscach: w Netlify (Environment variables) i lokalnie w `.env`.
2. Klucz nigdy nie trafia do pliku w repo. Pilnuje tego `testy/struktura.test.mjs`.
3. Nowy klucz? Zmieniasz go w Netlify dla TEST i osobno dla PROD. Kodu nie ruszasz.

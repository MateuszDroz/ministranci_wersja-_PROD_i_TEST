# Jak zrobić zmianę

## A. Zmiana w stronach Netlify (index, checkin, tablet, 404)

Pracujesz **tylko** w folderze `Strona kościół - PROD/index na netlify`.

```bash
cd "Strona kościół - PROD/index na netlify"

git checkout testing          # 1. praca na TEST
# ... edytujesz pliki ...
node --test                   # 2. testy muszą przejść
git add -A
git commit -m "Opis zmiany"
git push origin testing       # 3. Netlify buduje TEST

# 4. sprawdzasz https://testnmpnp.netlify.app

git checkout main
git merge testing             # 5. TEST -> PROD
git push origin main          # 6. Netlify buduje PROD
git checkout testing
```

`main` = PROD. Merge do `main` to jedyna bramka. Bez merge nic nie idzie na PROD.

## B. Zmiana w Google Apps Script

1. Otwórz `Strona kościół - TEST/Pliki GAS` i skopiuj zmieniony plik.
2. script.google.com → projekt TEST → wklej kod.
3. script.google.com → projekt PROD → wklej ten sam kod.
4. **Klucze OneSignal są teraz w Script Properties, nie w kodzie.**
   W każdym projekcie uruchom raz z edytora:
   `ustawKluczeOneSignal("APP_ID_Z_TEGO_PROJEKTU", "REST_KEY_Z_TEGO_PROJEKTU")`
   W projekcie TEST użyj App ID testowego, w PROD — produkcyjnego.
   Bez tego krok push po prostu się nie wyśle (nic nie trafi do złego projektu).
5. Wdróż → Zarządzaj wdrożeniami → ołówek → Wersja: Nowa wersja → Wdróż.
   Link `/exec` zostaje ten sam.
6. Sprawdź TEST. Dopiero potem PROD.

## C. Zmiana klucza API

1. Netlify → projekt TEST → Site configuration → Environment variables → zmień wartość.
2. Netlify → projekt PROD → to samo.
3. Deploys → Trigger deploy → Clear cache and deploy site (w obu projektach).
   Bez tego `config.js` zostanie stary.

Kodu nie zmieniasz. Klucza nie wpisujesz w plikach.

## D. Nowa ikona

1. Podmień plik w `ikony/prod/` (dla PROD) albo `ikony/test/` (dla TEST). Nazwy muszą zostać te same.
2. `node --test` — test sprawdzi, czy oba zestawy mają 7 plików.
3. Commit i push wg punktu A.

## Zasady, których testy pilnują

- W repo nie ma kluczy API ani App ID (`testy/struktura.test.mjs`).
- `config.js` i `.env` nie są w repo.
- Każda strona używająca `APP_CONFIG` ładuje `/config.js`.
- Build bez wymaganych zmiennych kończy się błędem, a nie pustym `config.js`.
- Kod JS w każdej stronie ma poprawną składnię (`testy/skladnia.test.mjs`).

Testy: `node --test` (albo `npm test`). Build: `npm run build` (albo `node build-config.mjs`).

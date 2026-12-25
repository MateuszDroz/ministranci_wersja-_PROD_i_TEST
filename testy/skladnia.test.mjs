// Test skladni: kazdy blok <script> w stronach Netlify musi byc poprawnym JS.
// Wylapuje literowki, brakujace nawiasy i zle wklejone fragmenty, ktore
// przegladarka pokazuje dopiero jako blad w konsoli.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "..");

function strony() {
  return execFileSync("git", ["ls-files", "*.html"], { cwd: REPO, encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
}

for (const plik of strony()) {
  test("skladnia JS w " + plik, () => {
    const html = readFileSync(path.join(REPO, plik), "utf8");
    const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let m;
    let nr = 0;
    while ((m = re.exec(html))) {
      const atrybuty = m[1] || "";
      const kod = m[2] || "";
      if (/\bsrc\s*=/.test(atrybuty)) continue; // skrypt z pliku
      if (/type\s*=\s*["'](application\/ld\+json|text\/template)["']/i.test(atrybuty)) continue;
      if (!kod.trim()) continue;
      nr++;
      assert.doesNotThrow(
        () => new vm.Script(kod, { filename: plik + "#script" + nr }),
        plik + ": blad skladni w bloku <script> nr " + nr
      );
    }
    assert.ok(nr > 0, plik + ": brak blokow <script> do sprawdzenia");
  });
}

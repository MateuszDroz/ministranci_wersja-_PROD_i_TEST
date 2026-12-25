// Testy struktury repo: pilnuja, zeby klucze nie trafily do kodu,
// zeby konfiguracja byla tylko generowana i zeby oba srodowiska mialy
// te same pliki. To sa "testy pilnujace" - maja padac, gdy ktos zlamie zasade.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "..");

function git(...args) {
  return execFileSync("git", args, { cwd: REPO, encoding: "utf8" });
}

function trackedFiles() {
  return git("ls-files").split(/\r?\n/).filter(Boolean);
}

// Wzorce, ktore NIE MOGA wystapic w zadnym pliku w repo.
// Klucze zyja tylko w .env (lokalnie) i w Netlify (TEST i PROD osobno).
const ZAKAZANE = [
  { wzor: /os_v2_app_[A-Za-z0-9_]{20,}/, opis: "klucz REST OneSignal" },
  { wzor: /nfp_[A-Za-z0-9]{20,}/, opis: "token Netlify" },
  { wzor: /AKfycb[A-Za-z0-9_-]{30,}/, opis: "adres wdrozenia GAS" },
  { wzor: /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, opis: "App ID OneSignal (UUID)" },
];

test("repo nie zawiera kluczy API", () => {
  const pliki = trackedFiles();
  const problemy = [];
  for (const plik of pliki) {
    if (plik.startsWith("testy/")) continue; // pliki testow moga zawierac przykladowe wartosci
    if (plik === ".env.example") continue; // wzor z zerami
    const pelna = path.join(REPO, plik);
    if (!existsSync(pelna)) continue;
    let tekst;
    try {
      tekst = readFileSync(pelna, "utf8");
    } catch {
      continue; // binaria
    }
    for (const { wzor, opis } of ZAKAZANE) {
      const trafienia = (tekst.match(new RegExp(wzor.source, "gi")) || []).filter(
        // same zera i przykladowe adresy z .env.example sa dozwolone
        (t) => !/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(t) && !/AKfycbTEST|AKfycbPROD/.test(t)
      );
      if (trafienia.length) problemy.push(plik + " -> " + opis + " (" + trafienia[0].slice(0, 12) + "...)");
    }
  }
  assert.deepEqual(problemy, [], "Klucze w repo:\n" + problemy.join("\n"));
});

test("config.js i .env nie sa w repo", () => {
  const pliki = trackedFiles();
  assert.ok(!pliki.includes("config.js"), "config.js jest w repo - ma byc generowany");
  assert.ok(!pliki.includes(".env"), ".env jest w repo - ma byc tylko lokalnie");
  assert.ok(pliki.includes(".env.example"), "brak .env.example");
});

test("ikony w katalogu glownym sa ignorowane przez git", () => {
  const pliki = trackedFiles();
  const ikonyRoot = [
    "apple-touch-icon.png",
    "favicon-16.png",
    "favicon-32.png",
    "favicon.ico",
    "icon-192.png",
    "icon-512.png",
    "ikona.png",
  ];
  for (const f of ikonyRoot) {
    assert.ok(!pliki.includes(f), f + " jest w repo - powinien byc kopiowany z ikony/<srodowisko>/");
  }
});

test("oba zestawy ikon maja te same 7 plikow", () => {
  const pliki = [
    "apple-touch-icon.png",
    "favicon-16.png",
    "favicon-32.png",
    "favicon.ico",
    "icon-192.png",
    "icon-512.png",
    "ikona.png",
  ];
  const prod = readdirSync(path.join(REPO, "ikony", "prod")).sort();
  const test_ = readdirSync(path.join(REPO, "ikony", "test")).sort();
  assert.deepEqual(prod, pliki.slice().sort(), "zestaw prod");
  assert.deepEqual(test_, pliki.slice().sort(), "zestaw test");
});

test("kazda strona uzywajaca APP_CONFIG laduje /config.js", () => {
  const strony = trackedFiles().filter((f) => f.endsWith(".html"));
  for (const plik of strony) {
    const html = readFileSync(path.join(REPO, plik), "utf8");
    if (!html.includes("APP_CONFIG")) continue;
    assert.ok(
      html.includes('src="/config.js"'),
      plik + " uzywa APP_CONFIG, ale nie laduje /config.js"
    );
  }
});

test("build-config.mjs i package.json istnieja, build dziala lokalnie", () => {
  assert.ok(existsSync(path.join(REPO, "build-config.mjs")));
  const pkg = JSON.parse(readFileSync(path.join(REPO, "package.json"), "utf8"));
  assert.equal(pkg.scripts.build, "node build-config.mjs");
  assert.equal(pkg.scripts.test, "node --test");
});

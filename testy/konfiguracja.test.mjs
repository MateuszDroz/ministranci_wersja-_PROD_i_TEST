// Testy generatora konfiguracji (build-config.mjs).
// Sprawdzaja, ze klucze biora sie TYLKO ze zmiennych srodowiska
// i ze kazde srodowisko dostaje swoj zestaw ikon.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "..");

const ICON_FILES = [
  "apple-touch-icon.png",
  "favicon-16.png",
  "favicon-32.png",
  "favicon.ico",
  "icon-192.png",
  "icon-512.png",
  "ikona.png",
];

const GAS_TEST = "https://script.google.com/macros/s/AKfycbTESTtestTESTtestTESTtestTESTtestTEST/exec";
const GAS_PROD = "https://script.google.com/macros/s/AKfycbPRODprodPRODprodPRODprodPRODprodPROD/exec";
const OS_TEST = "3211ecd3-6bd2-4a33-8741-384e6a9d8572";
const OS_PROD = "21630f0a-00ba-4fea-a2dc-ea02a075e5fd";

function przygotujKatalog() {
  const dir = mkdtempSync(path.join(tmpdir(), "cfg-"));
  cpSync(path.join(REPO, "build-config.mjs"), path.join(dir, "build-config.mjs"));
  cpSync(path.join(REPO, "ikony"), path.join(dir, "ikony"), { recursive: true });
  return dir;
}

function uruchom(dir, env) {
  // Czyste srodowisko: bez GAS_URL z powloki, bez .env.
  const czyste = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, ...env };
  try {
    const out = execFileSync(process.execPath, ["build-config.mjs"], {
      cwd: dir,
      env: czyste,
      encoding: "utf8",
      stdio: "pipe",
    });
    return { kod: 0, out };
  } catch (e) {
    return { kod: e.status == null ? 1 : e.status, out: String(e.stdout || "") + String(e.stderr || "") };
  }
}

function md5(p) {
  return createHash("md5").update(readFileSync(p)).digest("hex");
}

test("TEST: config.js ma wartosci testowe i ikony testowe", () => {
  const dir = przygotujKatalog();
  const r = uruchom(dir, {
    GAS_URL: GAS_TEST,
    ONESIGNAL_APP_ID: OS_TEST,
    SITE_URL: "https://testnmpnp.netlify.app/",
    ICONS: "test",
  });
  assert.equal(r.kod, 0, r.out);

  const cfgTxt = readFileSync(path.join(dir, "config.js"), "utf8");
  assert.match(cfgTxt, /window\.APP_CONFIG = Object\.freeze\(/);
  assert.ok(cfgTxt.includes(GAS_TEST), "GAS_URL testowy w config.js");
  assert.ok(cfgTxt.includes(OS_TEST), "App ID testowy w config.js");
  assert.match(cfgTxt, /"SITE_URL": "https:\/\/testnmpnp\.netlify\.app"/);
  assert.ok(!cfgTxt.includes(OS_PROD), "brak App ID PROD w config TEST");
  assert.ok(!cfgTxt.includes(GAS_PROD), "brak GAS_URL PROD w config TEST");

  for (const f of ICON_FILES) {
    assert.equal(md5(path.join(dir, f)), md5(path.join(dir, "ikony", "test", f)), "ikona " + f);
  }
});

test("PROD: domyslne ICONS=prod daje ikony prod", () => {
  const dir = przygotujKatalog();
  const r = uruchom(dir, { GAS_URL: GAS_PROD, ONESIGNAL_APP_ID: OS_PROD });
  assert.equal(r.kod, 0, r.out);
  const cfgTxt = readFileSync(path.join(dir, "config.js"), "utf8");
  assert.ok(cfgTxt.includes(OS_PROD), "App ID PROD w config.js");
  assert.match(cfgTxt, /"SITE_URL": ""/);
  for (const f of ICON_FILES) {
    assert.equal(md5(path.join(dir, f)), md5(path.join(dir, "ikony", "prod", f)), "ikona " + f);
  }
});

test("brak GAS_URL konczy build bledem", () => {
  const dir = przygotujKatalog();
  const r = uruchom(dir, { ONESIGNAL_APP_ID: OS_PROD });
  assert.notEqual(r.kod, 0);
  assert.match(r.out, /Brak zmiennej GAS_URL/);
  assert.equal(existsSync(path.join(dir, "config.js")), false);
});

test("brak ONESIGNAL_APP_ID konczy build bledem", () => {
  const dir = przygotujKatalog();
  const r = uruchom(dir, { GAS_URL: GAS_TEST });
  assert.notEqual(r.kod, 0);
  assert.match(r.out, /Brak zmiennej ONESIGNAL_APP_ID/);
});

test("zly GAS_URL (nie wdrozenie Apps Script) konczy build bledem", () => {
  const dir = przygotujKatalog();
  const r = uruchom(dir, { GAS_URL: "https://example.com/exec", ONESIGNAL_APP_ID: OS_TEST });
  assert.notEqual(r.kod, 0);
  assert.match(r.out, /GAS_URL musi byc adresem wdrozenia/);
});

test("zly ONESIGNAL_APP_ID (nie UUID) konczy build bledem", () => {
  const dir = przygotujKatalog();
  const r = uruchom(dir, { GAS_URL: GAS_TEST, ONESIGNAL_APP_ID: "123" });
  assert.notEqual(r.kod, 0);
  assert.match(r.out, /ONESIGNAL_APP_ID musi byc identyfikatorem UUID/);
});

test("zla wartosc ICONS konczy build bledem", () => {
  const dir = przygotujKatalog();
  const r = uruchom(dir, { GAS_URL: GAS_TEST, ONESIGNAL_APP_ID: OS_TEST, ICONS: "produkcja" });
  assert.notEqual(r.kod, 0);
  assert.match(r.out, /ICONS musi miec wartosc prod albo test/);
});

test("brak pliku ikony konczy build bledem", () => {
  const dir = przygotujKatalog();
  rmSync(path.join(dir, "ikony", "test", "ikona.png"));
  const r = uruchom(dir, { GAS_URL: GAS_TEST, ONESIGNAL_APP_ID: OS_TEST, ICONS: "test" });
  assert.notEqual(r.kod, 0);
  assert.match(r.out, /Brak pliku ikony: ikony\/test\/ikona\.png/);
});

// Generuje config.js z danych srodowiska (Netlify -> Environment variables).
// Wymagane: GAS_URL, ONESIGNAL_APP_ID. Opcjonalne: SITE_URL.
// Lokalnie czyta tez plik .env (nie jest commitowany).
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const REQUIRED = ["GAS_URL", "ONESIGNAL_APP_ID"];

function readDotEnv(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq < 1) continue;
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[t.slice(0, eq).trim()] = v;
  }
  return out;
}

const fromFile = readDotEnv(".env");
const get = (name) => String(process.env[name] ?? fromFile[name] ?? "").trim();

const cfg = {
  GAS_URL: get("GAS_URL"),
  ONESIGNAL_APP_ID: get("ONESIGNAL_APP_ID"),
  SITE_URL: get("SITE_URL").replace(/\/+$/, ""),
};

const errors = [];
for (const k of REQUIRED) {
  if (!cfg[k]) errors.push("Brak zmiennej " + k + " (ustaw ja w Netlify: Site configuration -> Environment variables)");
}
if (cfg.GAS_URL && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(cfg.GAS_URL)) {
  errors.push("GAS_URL musi byc adresem wdrozenia Google Apps Script (https://script.google.com/macros/s/.../exec)");
}
if (cfg.ONESIGNAL_APP_ID && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cfg.ONESIGNAL_APP_ID)) {
  errors.push("ONESIGNAL_APP_ID musi byc identyfikatorem UUID z OneSignal (App ID)");
}
if (errors.length) {
  console.error("BLAD konfiguracji:\n - " + errors.join("\n - "));
  process.exit(1);
}

const js =
  "// Plik wygenerowany automatycznie przez build-config.mjs - nie edytuj i nie commituj.\n" +
  "// Wartosci pochodza ze zmiennych srodowiskowych Netlify (osobne dla TEST i PROD).\n" +
  "window.APP_CONFIG = Object.freeze(" + JSON.stringify(cfg, null, 2) + ");\n";

writeFileSync("config.js", js);
console.log("config.js: OK");
console.log("  GAS_URL = " + cfg.GAS_URL);
console.log("  ONESIGNAL_APP_ID = " + cfg.ONESIGNAL_APP_ID);

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { stateFilePath } from "./pathway-guidance.mjs";

const LANGUAGE_IDS = new Set(["en", "id", "jp", "kr", "cn", "ru", "es", "fr"]);
const LANGUAGE_CHOICES = new Set(["auto", ...LANGUAGE_IDS]);
const LANGUAGE_ALIASES = { ja: "jp", ko: "kr", zh: "cn" };
const PREFERENCES_VERSION = 1;

export const DEFAULT_LANGUAGE_PREFERENCES = Object.freeze({ systemLanguage: "auto", deckLanguage: "auto" });

export function parseLanguagePreferences(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("language preferences must be an object");
  }
  for (const key of ["systemLanguage", "deckLanguage"]) {
    if (!LANGUAGE_CHOICES.has(value[key])) throw new TypeError(`unsupported ${key}: ${String(value[key])}`);
  }
  return { systemLanguage: value.systemLanguage, deckLanguage: value.deckLanguage };
}

export function normalizeDshLocale(locale) {
  if (typeof locale !== "string") return "en";
  const language = locale.trim().toLowerCase().split(/[-_]/)[0];
  const normalized = LANGUAGE_ALIASES[language] ?? language;
  return LANGUAGE_IDS.has(normalized) ? normalized : "en";
}

export function resolveLanguagePreferences(preferences, dshLocale) {
  const parsed = parseLanguagePreferences(preferences);
  const systemLanguage = parsed.systemLanguage === "auto"
    ? (dshLocale == null ? "auto" : normalizeDshLocale(dshLocale))
    : parsed.systemLanguage;
  return {
    systemLanguage,
    deckLanguage: parsed.deckLanguage === "auto" ? systemLanguage : parsed.deckLanguage
  };
}

export function languagePreferencesFilePath() {
  return path.join(path.dirname(stateFilePath()), "preferences.json");
}

export function readLanguagePreferences(filePath) {
  let store;
  try {
    store = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return DEFAULT_LANGUAGE_PREFERENCES;
    throw error;
  }
  if (store?.version !== PREFERENCES_VERSION) return DEFAULT_LANGUAGE_PREFERENCES;
  try {
    return parseLanguagePreferences({ systemLanguage: store.preferences?.systemLanguage, deckLanguage: "auto" });
  } catch (error) {
    if (error instanceof TypeError) return DEFAULT_LANGUAGE_PREFERENCES;
    throw error;
  }
}

export function writeLanguagePreferences(filePath, preferences) {
  const parsed = parseLanguagePreferences(preferences);
  const directory = path.dirname(filePath);
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temporary = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  const descriptor = fs.openSync(temporary, "w", 0o600);
  try {
    fs.writeSync(descriptor, JSON.stringify({ version: PREFERENCES_VERSION, preferences: parsed }));
    fs.fsyncSync(descriptor);
  } finally {
    fs.closeSync(descriptor);
  }
  fs.renameSync(temporary, filePath);
  return parsed;
}

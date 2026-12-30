import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const language = await import("../pathway-language.mjs").catch((error) => {
  if (error.code === "ERR_MODULE_NOT_FOUND") return null;
  throw error;
});
const api = () => {
  assert.ok(language, "Pathway language API is not implemented");
  return language;
};

function withTempDir(run) {
  const directory = mkdtempSync(join(tmpdir(), "dsh-pathway-language-"));
  try {
    run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("defaults both language preferences to auto", () => {
  assert.deepEqual(api().DEFAULT_LANGUAGE_PREFERENCES, { systemLanguage: "auto", deckLanguage: "auto" });
});

test("rejects unsupported values in either language preference", () => {
  const { parseLanguagePreferences } = api();
  assert.throws(() => parseLanguagePreferences({ systemLanguage: "de", deckLanguage: "auto" }), /unsupported/);
  assert.throws(() => parseLanguagePreferences({ systemLanguage: "auto", deckLanguage: "de" }), /unsupported/);
});

test("normalizes supported DSH locale aliases and falls back to English", () => {
  const { normalizeDshLocale } = api();
  assert.equal(normalizeDshLocale("ja-JP"), "jp");
  assert.equal(normalizeDshLocale("ko-KR"), "kr");
  assert.equal(normalizeDshLocale("zh-CN"), "cn");
  assert.equal(normalizeDshLocale("ja_JP"), "jp");
  assert.equal(normalizeDshLocale("xx-XX"), "en");
});

test("resolves system and deck choices independently", () => {
  const { resolveLanguagePreferences } = api();
  assert.deepEqual(resolveLanguagePreferences({ systemLanguage: "id", deckLanguage: "auto" }, "ja-JP"), {
    systemLanguage: "id", deckLanguage: "id"
  });
  assert.deepEqual(resolveLanguagePreferences({ systemLanguage: "auto", deckLanguage: "fr" }, null), {
    systemLanguage: "auto", deckLanguage: "fr"
  });
});

test("uses DSH_HOME for the preference file", () => {
  const directory = mkdtempSync(join(tmpdir(), "dsh-pathway-language-"));
  const previous = process.env.DSH_HOME;
  try {
    process.env.DSH_HOME = directory;
    assert.equal(api().languagePreferencesFilePath(), join(directory, "pathway", "preferences.json"));
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previous;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("persists language preferences across reload", () => {
  const { readLanguagePreferences, writeLanguagePreferences } = api();
  withTempDir((directory) => {
    const file = join(directory, "nested", "preferences.json");
    const preferences = { systemLanguage: "id", deckLanguage: "auto" };
    assert.deepEqual(writeLanguagePreferences(file, preferences), preferences);
    assert.deepEqual(readLanguagePreferences(file), preferences);
  });
});

test("rejects unsupported preferences before writing", () => {
  const { writeLanguagePreferences } = api();
  withTempDir((directory) => {
    assert.throws(() => writeLanguagePreferences(join(directory, "preferences.json"), {
      systemLanguage: "auto", deckLanguage: "de"
    }), /unsupported/);
  });
});

test("defaults missing preferences", () => {
  const { DEFAULT_LANGUAGE_PREFERENCES, readLanguagePreferences } = api();
  withTempDir((directory) => {
    assert.deepEqual(readLanguagePreferences(join(directory, "missing.json")), DEFAULT_LANGUAGE_PREFERENCES);
  });
});

test("migrates the previous system language even when deck language is invalid", () => {
  withTempDir((directory) => {
    const file = join(directory, "preferences.json");
    writeFileSync(file, JSON.stringify({ version: 1, preferences: { systemLanguage: "id", deckLanguage: "invalid" } }));
    assert.deepEqual(api().readLanguagePreferences(file), { systemLanguage: "id", deckLanguage: "auto" });
  });
});

test("ignores the old deck language when restoring preferences", () => {
  withTempDir((directory) => {
    const file = join(directory, "preferences.json");
    writeFileSync(file, JSON.stringify({ version: 1, preferences: { systemLanguage: "id", deckLanguage: "ru" } }));
    assert.deepEqual(api().readLanguagePreferences(file), { systemLanguage: "id", deckLanguage: "auto" });
  });
});

test("defaults corrupt preferences without changing workflow state", () => {
  const { DEFAULT_LANGUAGE_PREFERENCES, readLanguagePreferences } = api();
  withTempDir((directory) => {
    const file = join(directory, "preferences.json");
    const stateFile = join(directory, "state.json");
    writeFileSync(file, "{");
    writeFileSync(stateFile, '{"sessions":{"s1":{"events":[]}}}');
    const stateBefore = readFileSync(stateFile, "utf8");
    assert.deepEqual(readLanguagePreferences(file), DEFAULT_LANGUAGE_PREFERENCES);
    assert.equal(readFileSync(stateFile, "utf8"), stateBefore);
  });
});

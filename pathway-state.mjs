import { chmodSync, closeSync, constants, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { CREATOR_IDS, buildPathway } from "./pathway-data.mjs";
import { normalizePstackState } from "./pathway-pstack.mjs";
import { normalizeRun } from "./pathway-run.mjs";

const SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/;

function assertSessionId(sessionId) {
  if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) {
    throw new TypeError("sessionId must be 1-200 letters, digits, dots, colons, underscores, or hyphens");
  }
}

function entryFor(state, sessionId) {
  return Object.hasOwn(state.sessions, sessionId) ? state.sessions[sessionId] : undefined;
}

export function resolveDshHome() {
  return process.env.DSH_HOME?.trim() || join(homedir(), ".dsh");
}

export function stateFilePath() {
  return join(resolveDshHome(), "pathway", "state.json");
}

function emptyState() {
  return { version: 1, sessions: {} };
}

function validSelection(value) {
  if (!Array.isArray(value)) return undefined;
  if (value.some((id) => typeof id !== "string" || !CREATOR_IDS.includes(id))) return undefined;
  if (new Set(value).size !== value.length) return undefined;
  return CREATOR_IDS.filter((id) => value.includes(id));
}

export function readState(file = stateFilePath()) {
  let raw;
  try {
    raw = readFileSync(file, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return emptyState();
    throw error;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.warn(`[dsh-pathway] ignoring unreadable state file ${file}`);
    return emptyState();
  }
  if (parsed?.version !== 1 || typeof parsed.sessions !== "object" || parsed.sessions === null || Array.isArray(parsed.sessions)) {
    return emptyState();
  }
  const sessions = {};
  for (const [sessionId, entry] of Object.entries(parsed.sessions)) {
    if (!SESSION_ID.test(sessionId) || typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
    const selected = validSelection(entry?.creators);
    if (selected === undefined) continue;
    const stored = { creators: selected, updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt : "" };
    const run = normalizeRun(entry?.run, buildPathway(selected));
    if (run !== undefined) stored.run = run;
    const pstack = normalizePstackState(entry?.pstack);
    if (pstack !== undefined) stored.pstack = pstack;
    sessions[sessionId] = stored;
  }
  return { version: 1, sessions };
}

export function storedSelection(state, sessionId) {
  return entryFor(state, sessionId)?.creators;
}

export function storedRun(state, sessionId) {
  return entryFor(state, sessionId)?.run;
}

export function storedPstack(state, sessionId) {
  return entryFor(state, sessionId)?.pstack;
}

function sameCreators(left, right) {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

function writeState(file, state) {
  const dir = dirname(file);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (process.platform !== "win32") chmodSync(dir, 0o700);
  const temp = join(dir, `.${basename(file)}.${process.pid}.${randomBytes(8).toString("hex")}.tmp`);
  const flags = constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW ?? 0);
  let descriptor;
  try {
    descriptor = openSync(temp, flags, 0o600);
    writeFileSync(descriptor, JSON.stringify(state, null, 2) + "\n", "utf8");
    fsyncSync(descriptor);
    closeSync(descriptor);
    descriptor = undefined;
    renameSync(temp, file);
  } catch (error) {
    if (descriptor !== undefined) closeSync(descriptor);
    try { unlinkSync(temp); } catch {}
    throw error;
  }
}

export function writeSelection(file, sessionId, creators, now = new Date()) {
  assertSessionId(sessionId);
  const normalized = validSelection(creators);
  if (normalized === undefined) throw new TypeError("creators must be unique known creator ids");
  const state = readState(file);
  const previous = entryFor(state, sessionId);
  const entry = { creators: normalized, updatedAt: now.toISOString() };
  if (previous !== undefined && sameCreators(previous.creators, normalized) && previous.run !== undefined) entry.run = previous.run;
  if (previous !== undefined && normalized.includes("pstack") && previous.pstack !== undefined) entry.pstack = previous.pstack;
  state.sessions[sessionId] = entry;
  writeState(file, state);
  return normalized;
}

export function writeRun(file, sessionId, creators, run, now = new Date()) {
  assertSessionId(sessionId);
  const normalized = validSelection(creators);
  if (normalized === undefined) throw new TypeError("creators must be unique known creator ids");
  const state = readState(file);
  const entry = { creators: normalized, updatedAt: now.toISOString() };
  const checked = normalizeRun(run, buildPathway(normalized));
  if (checked !== undefined) entry.run = checked;
  const previous = entryFor(state, sessionId);
  if (previous !== undefined && normalized.includes("pstack") && previous.pstack !== undefined) entry.pstack = previous.pstack;
  state.sessions[sessionId] = entry;
  writeState(file, state);
  return checked;
}

export function writePstack(file, sessionId, pstack, now = new Date()) {
  assertSessionId(sessionId);
  const state = readState(file);
  const previous = entryFor(state, sessionId);
  if (previous === undefined || !previous.creators.includes("pstack")) {
    throw new Error("Select pstack in the pathway menu before storing pstack state for this session.");
  }
  const checked = normalizePstackState(pstack);
  if (checked === undefined) throw new TypeError("pstack state must be a valid version 1 playbook state");
  const entry = { creators: previous.creators, updatedAt: now.toISOString(), pstack: checked };
  if (previous.run !== undefined) entry.run = previous.run;
  state.sessions[sessionId] = entry;
  writeState(file, state);
  return checked;
}

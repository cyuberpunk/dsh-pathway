import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { hostNote } from "./host-note-locales.mjs";
import { WORKFLOW_LOCALES } from "./client/workflow-locales.mjs";

export const STORE_VERSION = 2;
export const EVENT_TYPES = Object.freeze(["switch", "start", "pause", "done", "skip", "blocked", "approval", "evidence"]);
const STAGE_EVENT_TYPES = Object.freeze(["start", "pause", "done", "skip", "blocked"]);
const STATE_BY_EVENT = Object.freeze({ start: "running", pause: "pending", done: "done", skip: "skipped", blocked: "blocked" });
const MAX_EVENTS = 2000;
const MAX_NOTE = 400;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value, max = MAX_NOTE) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function storedNote(value) {
  return typeof value === "string" ? value : "";
}

function noteStageTitle(key, title, language) {
  const translated = WORKFLOW_LOCALES[language]?.stages?.[key]?.title;
  return translated && translated !== title ? `${translated} (${title})` : title;
}

export function stateFilePath() {
  const home = process.env.DSH_HOME?.trim() || path.join(os.homedir(), ".dsh");
  return path.join(home, "pathway", "state.json");
}

function normalizeEvent(value, index, validIds) {
  if (!isRecord(value) || !EVENT_TYPES.includes(value.type) || typeof value.at !== "string") return undefined;
  const bundle = validIds.has(value.bundle) ? value.bundle : undefined;
  if (bundle === undefined) return undefined;
  const base = { seq: index + 1, at: value.at, bundle, type: value.type };
  if (value.type === "switch") {
    return { ...base, from: validIds.has(value.from) ? value.from : null, note: storedNote(value.note) };
  }
  if (typeof value.stage !== "string" || value.stage === "") return undefined;
  if (STAGE_EVENT_TYPES.includes(value.type)) {
    const event = {
      ...base,
      stage: value.stage,
      attempt: Number.isInteger(value.attempt) && value.attempt > 0 ? value.attempt : 1,
      note: storedNote(value.note),
      ...(value.type === "start" && value.source === "user" && value.resume === true ? { resume: true } : {}),
      ...(value.source === "user" ? { source: "user" } : {})
    };
    if (value.type === "blocked") {
      return {
        ...event,
        tool: text(value.tool, 40),
        targetStage: text(value.targetStage, 80),
        targetTitle: text(value.targetTitle, 120),
        targetSkill: text(value.targetSkill, 120)
      };
    }
    return event;
  }
  if (value.type === "approval") {
    const outcome = ["requested", "approved", "denied"].includes(value.outcome) ? value.outcome : "requested";
    return { ...base, stage: value.stage, outcome, note: storedNote(value.note) };
  }
  const userEvidence = value.source === "user" && Number.isInteger(value.attempt) && value.attempt > 0;
  return { ...base, stage: value.stage, note: storedNote(value.note), ...(userEvidence ? { source: "user", attempt: value.attempt } : {}) };
}

function normalizePending(value, validIds) {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.stage !== "string") return null;
  if (!validIds.has(value.bundle) || typeof value.at !== "string") return null;
  const callId = typeof value.callId === "string" && value.callId.trim() ? value.callId : null;
  return { id: value.id, bundle: value.bundle, stage: value.stage, reason: text(value.reason), at: value.at, callId };
}

export function emptySession() {
  return { active: null, updatedAt: null, events: [], pending: null, pstack: null };
}

export function normalizeSession(raw, validIds) {
  if (!isRecord(raw)) return emptySession();
  const events = [];
  for (const [index, entry] of (Array.isArray(raw.events) ? raw.events : []).entries()) {
    const event = normalizeEvent(entry, index, validIds);
    if (event !== undefined) events.push(event);
  }
  const trimmed = events.slice(-MAX_EVENTS).map((event, index) => ({ ...event, seq: index + 1 }));
  const active = validIds.has(raw.active) ? raw.active : null;
  return {
    active,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
    events: trimmed,
    pending: normalizePending(raw.pending, validIds),
    pstack: isRecord(raw.pstack) ? raw.pstack : null
  };
}

export function normalizeStore(raw, validIds) {
  if (!isRecord(raw) || raw.version !== STORE_VERSION || !isRecord(raw.sessions)) {
    return { version: STORE_VERSION, sessions: {} };
  }
  const sessions = {};
  for (const [id, value] of Object.entries(raw.sessions)) {
    if (/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(id)) sessions[id] = normalizeSession(value, validIds);
  }
  return { version: STORE_VERSION, sessions };
}

export function readStore(file, validIds) {
  try {
    return normalizeStore(JSON.parse(fs.readFileSync(file, "utf8")), validIds);
  } catch {
    return { version: STORE_VERSION, sessions: {} };
  }
}

export function writeStore(file, store) {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const fd = fs.openSync(tmp, "w", 0o600);
  try {
    fs.writeSync(fd, JSON.stringify(store));
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
}

export function sessionFor(store, sessionId) {
  return normalizeSession(store.sessions[sessionId], new Set(["addy", "superpowers", "matt", "pstack", "emil"]));
}

export function nextRevision(session, now = new Date().toISOString()) {
  const last = Date.parse(session.updatedAt);
  return Date.parse(now) <= last ? new Date(last + 1).toISOString() : now;
}

function append(session, event) {
  const last = session.events[session.events.length - 1];
  const seq = (last?.seq ?? 0) + 1;
  const events = [...session.events, { seq, ...event }].slice(-MAX_EVENTS).map((entry, index) => ({ ...entry, seq: index + 1 }));
  return { ...session, events, updatedAt: nextRevision(session, event.at) };
}

export function deriveBundle(route, events, bundle = route.id) {
  if (route === null) return null;
  const byStage = new Map();
  const evidenceByStage = new Map();
  for (const event of events) {
    if (event.bundle !== bundle || typeof event.stage !== "string") continue;
    if (STAGE_EVENT_TYPES.includes(event.type)) byStage.set(event.stage, event);
    if (event.type === "evidence" && event.source === "user") evidenceByStage.set(event.stage, event);
  }
  let upstreamNewest = 0;
  const stages = route.stages.map((stage) => {
    const latest = byStage.get(stage.key);
    const saved = evidenceByStage.get(stage.key);
    const previous = events.filter((event) => event.bundle === bundle && event.stage === stage.key && STAGE_EVENT_TYPES.includes(event.type) && event.type !== "blocked" && event.seq < (latest?.seq ?? Infinity)).at(-1);
    const state = latest === undefined ? "pending" : STATE_BY_EVENT[latest.type];
    const terminal = state === "done" || state === "skipped";
    const stale = state === "done" && latest !== undefined && latest.seq < upstreamNewest;
    if (latest !== undefined && latest.seq > upstreamNewest) upstreamNewest = latest.seq;
    return {
      ...stage,
      state,
      stale,
      attempt: latest?.attempt ?? 0,
      note: latest?.note ?? "",
      evidence: saved && saved.attempt === latest?.attempt && (latest?.type !== "done" || saved.seq > latest.seq) ? saved.note : (latest?.type === "blocked" ? previous?.note : latest?.note) ?? "",
      updatedAt: latest?.at ?? null,
      blocked: latest?.type === "blocked"
        ? { tool: latest.tool ?? "", targetStage: latest.targetStage ?? "", targetTitle: latest.targetTitle ?? "", targetSkill: latest.targetSkill ?? "", note: latest.note ?? "" }
        : null
    };
  });
  const counts = { total: stages.length, done: 0, skipped: 0, resolved: 0, running: 0, blocked: 0, pending: 0, stale: 0 };
  for (const stage of stages) {
    counts[stage.state] += 1;
    if (stage.state === "done" || stage.state === "skipped") counts.resolved += 1;
    if (stage.stale) counts.stale += 1;
  }
  const resume = [...events].reverse().find((event) => event.bundle === bundle && event.type === "start" && event.resume === true);
  const resumeIndex = resume ? stages.findIndex((stage) => stage.key === resume.stage) : -1;
  const current = stages.find((stage) => stage.state === "running" || stage.state === "blocked")
    ?? stages.find((stage) => stage.stale)
    ?? (resumeIndex >= 0 ? stages.slice(resumeIndex).find((stage) => stage.state === "pending") : null)
    ?? stages.find((stage) => stage.state === "pending")
    ?? null;
  let status = "idle";
  if (counts.resolved === counts.total) status = "complete";
  else if (counts.blocked > 0) status = "blocked";
  else if (counts.stale > 0) status = "stale";
  else if (counts.running > 0) status = "running";
  else if (counts.resolved > 0) status = "progress";
  if (counts.resolved === counts.total && counts.stale > 0) status = "stale";
  return {
    bundle,
    stages,
    current: current?.key ?? null,
    currentStage: current,
    status,
    counts,
    percent: Math.round((counts.resolved / counts.total) * 100)
  };
}

export function switchNote(fromId, toId, fromDerived, toDerived, bundleName, language = "en") {
  const name = bundleName ?? toId;
  const started = toDerived.counts.resolved > 0 || toDerived.counts.running > 0 || toDerived.counts.blocked > 0;
  const target = hostNote({ language, key: started ? "resumed" : "initial", name, resolved: toDerived.counts.resolved, total: toDerived.counts.total });
  if (fromId === null || fromId === toId) return hostNote({ language, key: "started", target });
  const saved = fromDerived.counts.resolved === fromDerived.counts.total
    ? hostNote({ language, key: "complete" })
    : hostNote({ language, key: "saved", resolved: fromDerived.counts.resolved, total: fromDerived.counts.total });
  return hostNote({ language, key: "switched", from: fromId, saved, target });
}

export function selectBundle(session, bundle, { now = new Date().toISOString(), note = "" } = {}) {
  if (session.active === bundle) return session;
  const next = append(session, { at: now, bundle, type: "switch", from: session.active, note: text(note, 200) });
  return { ...next, active: bundle, pending: null };
}

export class SkipApprovalRequired extends Error {
  constructor(stageKey, reason) {
    super(`Skipping stage ${stageKey} needs the user's approval. Call pathway checkpoint with state "skipped" and the reason as note.`);
    this.code = "PATHWAY_SKIP_APPROVAL";
    this.stage = stageKey;
    this.reason = reason;
  }
}

export function checkpointStage(session, route, stageKey, state, note, { now = new Date().toISOString(), approvedSkip = false, source, language = "en", resume = false } = {}) {
  if (route === null || session.active !== route.id) throw new Error("Select this pathway before recording stage progress.");
  if (!["running", "done", "skipped", "blocked"].includes(state)) throw new TypeError(`unknown stage state: ${String(state)}`);
  const stage = route.stages.find((item) => item.key === stageKey);
  if (stage === undefined) throw new Error(`Unknown stage "${stageKey}" for ${route.name}.`);
  const clean = source === "user" && typeof note === "string" ? note.slice(0, MAX_NOTE) : text(note);
  if ((state === "done" || state === "blocked") && clean.trim() === "") {
    throw new Error(`${state} requires a short note with evidence or a reason.`);
  }
  const derived = deriveBundle(route, session.events);
  const current = derived.currentStage;
  const complete = current === null;
  if (state === "skipped" && current?.key !== stageKey) throw new Error("Only the active stage can be skipped.");
  if (resume && (source !== "user" || state !== "running")) throw new Error("Only the user can choose a stage to resume.");
  if (resume && current && ["running", "blocked"].includes(current.state) && current.key !== stageKey) {
    session = append(session, { at: now, bundle: route.id, stage: current.key, type: "pause", attempt: current.attempt || 1, note: current.evidence || current.note, source: "user" });
  }
  if (!resume && !complete && current.key !== stageKey) {
    const targetIndex = route.stages.findIndex((item) => item.key === stageKey);
    const currentIndex = route.stages.findIndex((item) => item.key === current.key);
    if (targetIndex > currentIndex) {
      throw new Error(`Stage "${stage.title}" is locked until "${current.title}" is done. Finish "${current.title}" first with stage "${current.key}". Skipping it needs the user's approval.`);
    }
    if (state !== "running") throw new Error(`Stage "${current.title}" is the active stage. Finish or record it before reopening "${stage.title}".`);
  }
  const latest = [...session.events].reverse().find((event) => event.bundle === route.id && event.stage === stageKey && STAGE_EVENT_TYPES.includes(event.type));
  const lastState = latest === undefined ? "pending" : STATE_BY_EVENT[latest.type];
  if (state === "skipped") {
    if (!approvedSkip) throw new SkipApprovalRequired(stageKey, clean);
    const reason = clean || hostNote({ language, key: "noReason" });
    const approved = append(session, { at: now, bundle: route.id, stage: stageKey, type: "approval", outcome: "approved", note: hostNote({ language, key: "approved", stage: noteStageTitle(stage.key, stage.title, language), reason }) });
    const skipped = append(approved, { at: now, bundle: route.id, stage: stageKey, type: "skip", attempt: latest?.attempt || 1, note: hostNote({ language, key: "skipped", reason }) });
    return { ...skipped, pending: null };
  }
  const user = source === "user" ? { source } : {};
  if (state === "done") {
    if (lastState !== "running") throw new Error(`Start "${stage.title}" first with state "running", then record it done with evidence.`);
    return append(session, { at: now, bundle: route.id, stage: stageKey, type: "done", attempt: latest?.attempt ?? 1, note: clean, ...user });
  }
  if (state === "blocked") {
    return append(session, { at: now, bundle: route.id, stage: stageKey, type: "blocked", attempt: latest?.attempt || 1, note: clean });
  }
  const attempt = lastState === "running" && latest !== undefined ? latest.attempt : (latest?.attempt ?? 0) + 1;
  return append(session, { at: now, bundle: route.id, stage: stageKey, type: "start", attempt, note: clean, ...user, ...(resume ? { resume: true } : {}) });
}

export function saveStageEvidence(session, route, stage, note, { now = new Date().toISOString() } = {}) {
  return append(session, { at: now, bundle: route.id, stage: stage.key, attempt: stage.attempt, type: "evidence", source: "user", note: typeof note === "string" ? note.slice(0, MAX_NOTE) : "" });
}

export function beginSkipRequest(session, route, stageKey, reason, { now = new Date().toISOString(), callId = null } = {}) {
  if (route === null || session.active !== route.id) throw new Error("Select this pathway before skipping a stage.");
  const stage = route.stages.find((item) => item.key === stageKey);
  if (stage === undefined) throw new Error(`Unknown stage "${stageKey}" for ${route.name}.`);
  const clean = text(reason);
  const derived = deriveBundle(route, session.events);
  if (derived.currentStage?.key !== stageKey) {
    throw new Error(`Only the active stage can be skipped. Active stage is "${derived.currentStage?.title ?? "none"}".`);
  }
  if (session.pending?.stage === stageKey && session.pending.callId === callId) return session;
  const requested = append(session, { at: now, bundle: route.id, stage: stageKey, type: "approval", outcome: "requested", note: clean });
  const last = requested.events[requested.events.length - 1];
  return { ...requested, pending: { id: `skip-${last.seq}`, bundle: route.id, stage: stageKey, reason: clean, at: now, callId } };
}

export function resolveSkip(session, route, stageKey, approved, { now = new Date().toISOString(), note = "", language = "en" } = {}) {
  const pending = session.pending;
  const reason = pending?.stage === stageKey ? pending.reason : text(note);
  if (!approved) {
    return append({ ...session, pending: null }, { at: now, bundle: route.id, stage: stageKey, type: "approval", outcome: "denied", note: reason || hostNote({ language, key: "declined" }) });
  }
  const cleared = { ...session, pending: null };
  return checkpointStage(cleared, route, stageKey, "skipped", reason || hostNote({ language, key: "userApproved" }), { now, approvedSkip: true, language });
}

export function recordBlockedAttempt(session, route, stageKey, details, { now = new Date().toISOString(), language = "en" } = {}) {
  const stage = route.stages.find((item) => item.key === stageKey);
  if (stage === undefined) return session;
  const latest = [...session.events].reverse().find((event) => event.bundle === route.id && event.stage === stageKey && STAGE_EVENT_TYPES.includes(event.type));
  const target = route.stages.find((item) => item.key === details.targetStage);
  const targetTitle = details.targetTitle || target?.title;
  const note = hostNote({ language, key: "blocked", target: targetTitle ? noteStageTitle(details.targetStage, targetTitle, language) : hostNote({ language, key: "nextStage" }), skill: details.targetSkill ? ` (${details.targetSkill})` : "", tool: details.tool, stage: noteStageTitle(stage.key, stage.title, language) });
  return append(session, {
    at: now,
    bundle: route.id,
    stage: stageKey,
    type: "blocked",
    attempt: latest?.attempt || 1,
    note,
    tool: details.tool ?? "",
    targetStage: details.targetStage ?? "",
    targetTitle: details.targetTitle ?? target?.title ?? "",
    targetSkill: details.targetSkill ?? ""
  });
}

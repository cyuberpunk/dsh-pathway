import { PSTACK_PLAYBOOK_BY_ID, pstackStepRoute } from "./pathway-pstack-data.mjs";
import { recordCheckpoint, normalizeRun } from "./pathway-run.mjs";

const MAX_FINDINGS = 24;
const MAX_LANES = 32;
const LANE_STATES = Object.freeze(["verified", "held", "queued"]);
const VERDICTS = Object.freeze(["kept", "dismissed"]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value, max, { multiline = false, required = false } = {}) {
  if (typeof value !== "string") {
    if (required) throw new TypeError("expected a non-empty string");
    return "";
  }
  const trimmed = (multiline ? value.replace(/\r\n?/g, "\n") : value.replace(/\s+/g, " ")).trim();
  if (required && trimmed === "") throw new TypeError("expected a non-empty string");
  return trimmed.slice(0, max).trim();
}

function count(value) {
  return Number.isInteger(value) && value >= 0 && value <= 9999 ? value : 0;
}

function emptyEvidence() {
  return { runId: "", adversaries: 0, reruns: 0, findings: [] };
}

function readFinding(value) {
  if (!isRecord(value) || !VERDICTS.includes(value.verdict) || typeof value.title !== "string") return undefined;
  const title = text(value.title, 180);
  if (title === "") return undefined;
  return {
    verdict: value.verdict,
    proof: text(value.proof, 90),
    title,
    detail: text(value.detail, 600, { multiline: true })
  };
}

function readEvidence(value) {
  if (!isRecord(value)) return emptyEvidence();
  const findings = [];
  for (const entry of Array.isArray(value.findings) ? value.findings : []) {
    if (findings.length >= MAX_FINDINGS) break;
    const finding = readFinding(entry);
    if (finding !== undefined) findings.push(finding);
  }
  return {
    runId: text(value.runId, 40),
    adversaries: count(value.adversaries),
    reruns: count(value.reruns),
    findings
  };
}

function readLane(value) {
  if (!isRecord(value) || !LANE_STATES.includes(value.state)) return undefined;
  if (typeof value.pr !== "string" || typeof value.title !== "string") return undefined;
  const pr = text(value.pr, 24);
  const title = text(value.title, 140);
  if (pr === "" || title === "") return undefined;
  return {
    pr,
    state: value.state,
    title,
    detail: text(value.detail, 360, { multiline: true }),
    meta: text(value.meta, 180)
  };
}

function readLanes(value) {
  const lanes = [];
  for (const entry of Array.isArray(value) ? value : []) {
    if (lanes.length >= MAX_LANES) break;
    const lane = readLane(entry);
    if (lane !== undefined) lanes.push(lane);
  }
  return lanes;
}

export function emptyPstackState() {
  return { version: 1, playbook: null, doneWhen: "", run: null, evidence: emptyEvidence(), lanes: [] };
}

export function normalizePstackState(value) {
  if (!isRecord(value) || value.version !== 1) return undefined;
  if (value.playbook !== null && !PSTACK_PLAYBOOK_BY_ID.has(value.playbook)) return undefined;
  const playbook = value.playbook;
  const run = playbook === "bug-fix" ? normalizeRun(value.run, pstackStepRoute("bug-fix")) : undefined;
  return {
    version: 1,
    playbook,
    doneWhen: text(value.doneWhen, 240),
    run: run === undefined ? null : run,
    evidence: readEvidence(value.evidence),
    lanes: readLanes(value.lanes)
  };
}

export function setPstackPlaybook(state, playbookId, { doneWhen = "" } = {}) {
  if (!PSTACK_PLAYBOOK_BY_ID.has(playbookId)) throw new TypeError(`unknown pstack playbook: ${String(playbookId)}`);
  const current = normalizePstackState(state);
  const base = current !== undefined && current.playbook === playbookId ? current : emptyPstackState();
  return normalizePstackState({
    ...base,
    playbook: playbookId,
    doneWhen: text(doneWhen, 240)
  });
}

export function recordPstackStep(state, stepId, stepState, note, now = new Date()) {
  const current = normalizePstackState(state);
  if (current === undefined) throw new TypeError("pstack state is missing or invalid");
  const route = pstackStepRoute(current.playbook);
  if (route === null) throw new TypeError("the active pstack playbook has no checkpoint steps");
  const run = recordCheckpoint(current.run, route, stepId, stepState, note, now);
  return normalizePstackState({ ...current, run });
}

export function recordPstackEvidence(state, evidence) {
  const current = normalizePstackState(state);
  if (current === undefined || current.playbook !== "bug-fix") {
    throw new TypeError("evidence requires the active pstack playbook to be bug-fix");
  }
  if (!isRecord(evidence) || !Array.isArray(evidence.findings)) {
    throw new TypeError("evidence requires a findings array");
  }
  if (evidence.findings.length > MAX_FINDINGS) throw new TypeError(`evidence accepts at most ${MAX_FINDINGS} findings`);
  const findings = evidence.findings.map((entry, index) => {
    if (!isRecord(entry)) throw new TypeError(`finding ${index} must be an object`);
    if (!VERDICTS.includes(entry.verdict)) throw new TypeError(`finding ${index} verdict must be kept or dismissed`);
    if (typeof entry.title !== "string" || entry.title.trim() === "") throw new TypeError(`finding ${index} requires a non-empty title`);
    for (const field of ["proof", "detail"]) {
      if (entry[field] !== undefined && typeof entry[field] !== "string") throw new TypeError(`finding ${index} ${field} must be a string`);
    }
    return entry;
  });
  if (evidence.runId !== undefined && typeof evidence.runId !== "string") throw new TypeError("evidence runId must be a string");
  const next = readEvidence({ runId: evidence.runId, adversaries: evidence.adversaries, reruns: evidence.reruns, findings });
  return { ...current, evidence: next };
}

export function setPstackLanes(state, lanes) {
  const current = normalizePstackState(state);
  if (current === undefined || current.playbook !== "autopilot-stack") {
    throw new TypeError("queue lanes require the active pstack playbook to be autopilot-stack");
  }
  if (!Array.isArray(lanes)) throw new TypeError("lanes must be an array");
  if (lanes.length > MAX_LANES) throw new TypeError(`queue accepts at most ${MAX_LANES} lanes`);
  for (const [index, lane] of lanes.entries()) {
    if (!isRecord(lane)) throw new TypeError(`lane ${index} must be an object`);
    if (typeof lane.pr !== "string" || lane.pr.trim() === "") throw new TypeError(`lane ${index} requires a non-empty pr`);
    if (!LANE_STATES.includes(lane.state)) throw new TypeError(`lane ${index} state must be verified, held, or queued`);
    if (typeof lane.title !== "string" || lane.title.trim() === "") throw new TypeError(`lane ${index} requires a non-empty title`);
    for (const field of ["detail", "meta"]) {
      if (lane[field] !== undefined && typeof lane[field] !== "string") throw new TypeError(`lane ${index} ${field} must be a string`);
    }
  }
  return { ...current, lanes: readLanes(lanes) };
}

export function pstackSnapshot(raw) {
  return normalizePstackState(raw) ?? emptyPstackState();
}

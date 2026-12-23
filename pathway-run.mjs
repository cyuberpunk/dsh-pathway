export const RUN_STATES = Object.freeze(["running", "done", "skipped", "blocked"]);

const MAX_NOTE = 400;
const MAX_EVENTS = 500;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function nextAttempt(previous, state) {
  if (previous === undefined) return 1;
  const reopened = state === "running" && previous.state !== "running";
  return reopened || previous.state === "done" || previous.state === "skipped" ? previous.attempt + 1 : previous.attempt;
}

function readEvent(entry, keys) {
  if (!isRecord(entry)) return undefined;
  if (typeof entry.stage !== "string" || !keys.has(entry.stage)) return undefined;
  if (!RUN_STATES.includes(entry.state)) return undefined;
  const note = typeof entry.note === "string" ? entry.note.slice(0, MAX_NOTE) : "";
  if (entry.state !== "running" && note.trim() === "") return undefined;
  const rawAt = typeof entry.at === "string" ? entry.at : typeof entry.updatedAt === "string" ? entry.updatedAt : "";
  const at = rawAt.length <= 40 && Number.isFinite(Date.parse(rawAt)) ? rawAt : "";
  return {
    stage: entry.stage,
    state: entry.state,
    note,
    at,
    attempt: isPositiveInteger(entry.attempt) ? entry.attempt : undefined
  };
}

export function normalizeRun(value, route) {
  if (!isRecord(value)) return undefined;
  const keys = new Set(route?.stages.map((stage) => stage.key) ?? []);
  const modern = value.version === 2 && Array.isArray(value.events);
  const legacy = !modern && isRecord(value.stages);
  if (!modern && !legacy) return undefined;
  const events = [];
  if (modern) {
    for (const entry of value.events) {
      const event = readEvent(entry, keys);
      if (event !== undefined) events.push(event);
    }
  } else {
    for (const stage of route?.stages ?? []) {
      const entry = value.stages[stage.key];
      if (!isRecord(entry)) continue;
      const event = readEvent({
        stage: stage.key,
        state: entry.state,
        note: entry.note,
        at: entry.at,
        updatedAt: entry.updatedAt,
        attempt: 1
      }, keys);
      if (event !== undefined) events.push(event);
    }
    if (events.length === 0) return undefined;
  }
  if (modern && value.events.length > 0 && events.length === 0) return undefined;
  const lastByStage = new Map();
  const normalized = events.map((event, index) => {
    const previous = lastByStage.get(event.stage);
    const attempt = event.attempt ?? nextAttempt(previous, event.state);
    lastByStage.set(event.stage, { state: event.state, attempt });
    return { seq: index + 1, at: event.at, stage: event.stage, state: event.state, note: event.note, attempt };
  });
  const kept = normalized.slice(-MAX_EVENTS).map((event, index) => ({ ...event, seq: index + 1 }));
  return { version: 2, events: kept };
}

export function deriveRun(run, route) {
  const normalized = normalizeRun(run, route);
  const events = normalized?.events ?? [];
  const latest = new Map();
  for (const event of events) latest.set(event.stage, event);
  const stages = [];
  let upstreamNewestSeq = 0;
  for (const stage of route?.stages ?? []) {
    const event = latest.get(stage.key);
    const terminal = event !== undefined && (event.state === "done" || event.state === "skipped");
    const stale = terminal && event.seq < upstreamNewestSeq;
    stages.push({
      key: stage.key,
      title: stage.title,
      state: event?.state ?? "pending",
      note: event?.note ?? "",
      attempt: event?.attempt ?? 0,
      stale,
      updatedAt: event?.at ?? ""
    });
    if (event !== undefined) upstreamNewestSeq = Math.max(upstreamNewestSeq, event.seq);
  }
  return { run: normalized, events, stages };
}

export function recordCheckpoint(run, route, stageKey, state, note, now = new Date()) {
  if (!route) throw new Error("Select a pathway before recording stage progress.");
  if (typeof stageKey !== "string" || !route.stages.some((stage) => stage.key === stageKey)) {
    throw new TypeError(`unknown stage for the active route: ${String(stageKey)}`);
  }
  if (!RUN_STATES.includes(state)) throw new TypeError(`unknown checkpoint state: ${String(state)}`);
  const text = typeof note === "string" ? note.trim().slice(0, MAX_NOTE) : "";
  if (state !== "running" && text === "") {
    throw new TypeError(`state ${state} requires a short note with a reason or evidence`);
  }
  const events = normalizeRun(run, route)?.events ?? [];
  let previous;
  for (let index = events.length - 1; index >= 0; index -= 1) {
    if (events[index].stage === stageKey) {
      previous = events[index];
      break;
    }
  }
  const event = {
    seq: events.length === 0 ? 1 : events[events.length - 1].seq + 1,
    at: new Date(now).toISOString(),
    stage: stageKey,
    state,
    note: text,
    attempt: nextAttempt(previous, state)
  };
  return normalizeRun({ version: 2, events: [...events, event] }, route);
}

export function progressSummary(snapshot) {
  const { stages } = deriveRun(snapshot?.run, snapshot?.route);
  const counts = { pending: 0, running: 0, done: 0, skipped: 0, blocked: 0, stale: 0 };
  for (const stage of stages) counts[stage.stale ? "stale" : stage.state] += 1;
  const total = stages.length;
  const resolved = counts.done + counts.skipped;
  const status =
    total > 0 && resolved === total
      ? "complete"
      : counts.running > 0
        ? "running"
        : counts.blocked > 0
          ? "blocked"
          : counts.stale > 0
            ? "stale"
            : resolved > 0
              ? "progress"
              : "guidance";
  return { total, resolved, counts, status, stages };
}

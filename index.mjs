import { Service } from "@deepseek-ai/cordis";
import { TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import {
  ACTIVE_CREATORS,
  COMING_SOON_CREATORS,
  CREATOR_BY_ID,
  CREATOR_IDS,
  buildPathway,
  buildPresetPersona,
  creatorFromPresetId,
  comingSoonSummary,
  creatorSummary,
  normalizeCreatorIds,
  renderPathwayPrompt,
  renderStatusText
} from "./pathway-data.mjs";
import {
  beginSkipRequest,
  checkpointStage,
  deriveBundle,
  nextRevision,
  normalizeSession,
  readStore,
  recordBlockedAttempt,
  resolveSkip,
  saveStageEvidence,
  selectBundle,
  stateFilePath,
  switchNote,
  writeStore
} from "./pathway-guidance.mjs";
import {
  languagePreferencesFilePath,
  normalizeDshLocale,
  parseLanguagePreferences,
  readLanguagePreferences,
  resolveLanguagePreferences,
  writeLanguagePreferences
} from "./pathway-language.mjs";
import { PSTACK_PLAYBOOK_BY_ID } from "./pathway-pstack-data.mjs";
import { hostNote } from "./host-note-locales.mjs";
import { skipApprovalText } from "./approval-locales.mjs";
import { WORKFLOW_LOCALES } from "./client/workflow-locales.mjs";
import {
  pstackSnapshot,
  recordPstackEvidence,
  recordPstackStep,
  setPstackLanes,
  setPstackPlaybook
} from "./pathway-pstack.mjs";

export const name = "pathway";
export const REMOTE_PACKAGE = "dsh-pathway";
export const PATHWAY_SERVICE = "pathway";
const VALID_IDS = new Set(CREATOR_IDS);
const pad = (number) => String(number).padStart(2, "0");

function codec(typeSymbol, parse) {
  return { mode: "strict", typeSymbol, create: () => ({ parse }), decode: parse };
}

function parameter(name, typeSymbol, parse) {
  return { name, wire: name, source: "json", codec: codec(typeSymbol, parse) };
}

function directMethods(service) {
  return function method(method, result, parameters = [], cancellable = false) {
    return {
      id: `${REMOTE_PACKAGE}#${service}/${method}`,
      service,
      namespace: service,
      method,
      invocation: { kind: "direct" },
      parameters,
      result,
      ...(cancellable ? { cancellation: { parameter: "signal" } } : {}),
      input() {
        return {
          create: () => ({
            parse(value) {
              if (typeof value !== "object" || value === null || Array.isArray(value)) {
                throw new TypeError("the method input must be an object");
              }
              const parsed = {};
              for (const item of parameters) parsed[item.wire] = item.codec.create().parse(value[item.wire]);
              return parsed;
            }
          })
        };
      },
      invoke(remote, input, signal) {
        const namespace = Reflect.get(remote, service);
        const values = parameters.map((item) => input[item.wire]);
        if (cancellable) values.push(signal);
        return namespace[method](...values);
      }
    };
  };
}

function remoteInfo(descriptors) {
  return {
    package: REMOTE_PACKAGE,
    descriptors,
    methods: Object.fromEntries(descriptors.map((descriptor) => [`${descriptor.namespace}/${descriptor.method}`, descriptor]))
  };
}

function parseString(value, field) {
  if (typeof value !== "string" || value.trim() === "") throw new TypeError(`${field} must be a non-empty string`);
  return value;
}

function parseCreators(value) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new TypeError("creators must be an array with zero or one creator id");
  }
  return normalizeCreatorIds(value);
}

function parseStageDecision(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some((key) => !["stage", "revision", "action", "note"].includes(key))) {
    throw new TypeError("decision must contain stage, revision, action, and an optional note");
  }
  const stage = parseString(value.stage, "stage");
  const revision = value.revision === null ? null : parseString(value.revision, "revision");
  const { action } = value;
  if (!["start", "resume-stage", "save-evidence", "confirm-complete"].includes(action)) throw new TypeError("unknown stage action");
  if (value.note !== undefined && typeof value.note !== "string") throw new TypeError("note must be a string");
  const note = value.note ?? "";
  if (action !== "start" && action !== "resume-stage" && note.trim() === "") throw new TypeError("note is required to save evidence or confirm completion");
  return { stage, revision, action, ...(value.note === undefined ? {} : { note }) };
}

function matchesSkip(pending, bundle, stage, callId) {
  return typeof callId === "string" && callId.trim() !== "" &&
    pending?.callId === callId && pending.bundle === bundle && pending.stage === stage;
}

function parseSnapshot(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("pathway result must be an object");
  if (typeof value.sessionId !== "string" || !Array.isArray(value.selected) || !Array.isArray(value.creators)) {
    throw new TypeError("pathway result is missing sessionId, selected, or creators");
  }
  if (value.route !== null && (typeof value.route !== "object" || !Array.isArray(value.route.stages))) {
    throw new TypeError("pathway result route must be null or an object with stages");
  }
  return value;
}

function timelineTasks(tasks) {
  const children = new Map();
  for (const task of tasks) {
    if (task.status !== "retired" && task.parent !== null) {
      const list = children.get(task.parent) ?? [];
      list.push(task);
      children.set(task.parent, list);
    }
  }
  const statusOf = (task) => {
    const descendants = children.get(task.id);
    if (!descendants?.length) return task.status;
    const states = descendants.map(statusOf);
    return states.every((state) => state === "done") ? "done" : ["active", "blocked", "paused"].find((state) => states.includes(state)) ?? "pending";
  };
  return tasks.filter((task) => task.status !== "retired").map(({ id, parent, title, status, done }) => ({ id, parent, title, status: statusOf({ id, status }), done }));
}

function parseLanguageState(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("pathway language state must be an object");
  }
  const preferences = parseLanguagePreferences(value.preferences);
  const resolved = parseLanguagePreferences({
    systemLanguage: value.systemLanguage,
    deckLanguage: value.deckLanguage
  });
  return { preferences, ...resolved };
}

const sessionId = parameter("sessionId", "PathwaySessionId", (value) => parseString(value, "sessionId"));
const creators = parameter("creators", "PathwayCreators", parseCreators);
const stageDecision = parameter("decision", "PathwayStageDecision", parseStageDecision);
const languagePreferences = parameter("preferences", "PathwayLanguagePreferences", parseLanguagePreferences);
const dshLocale = parameter("locale", "PathwayLocale", (value) => parseString(value, "locale"));
const languageStateCodec = codec("PathwayLanguageState", parseLanguageState);
const method = directMethods(PATHWAY_SERVICE);
const pathwayRemote = remoteInfo([
  method("status", codec("PathwaySnapshot", parseSnapshot), [sessionId]),
  method("select", codec("PathwaySnapshot", parseSnapshot), [sessionId, creators]),
  method("stageAction", codec("PathwaySnapshot", parseSnapshot), [sessionId, stageDecision]),
  method("getLanguageState", languageStateCodec),
  method("setLanguagePreferences", languageStateCodec, [languagePreferences]),
  method("syncDshLocale", languageStateCodec, [dshLocale])
]);

export const hostContribution = {
  package: REMOTE_PACKAGE,
  face: "host",
  schemas: [],
  model: { services: [], events: [], objects: [] },
  invocations: pathwayRemote.descriptors
};

export class PathwayService extends TypertRemoteService {
  static inject = ["typert", "tools", "systemPrompt"];

  constructor(ctx) {
    super(ctx, PATHWAY_SERVICE);
    this.stateFile = stateFilePath();
    this.languagePreferencesFile = languagePreferencesFilePath();
    this.languagePreferences = readLanguagePreferences(this.languagePreferencesFile);
    this.dshLocale = null;
    this.skipCalls = new Map();
  }

  [Service.init]() {
    this.ctx.typert.register(hostContribution);
    this.registerTool();
    this.ctx.on("tools/pre-execute", async (exec, next) => {
      const decision = this.enforce(exec);
      return decision === undefined ? next() : decision;
    });
    this.ctx.on("tools/post-execute", async (exec, result, next) => {
      try {
        this.settleDeniedSkip(exec, result);
      } catch {
        // A failed bookkeeping write must not change the tool outcome.
      }
      return next();
    });
    this.ctx.effect(() => this.ctx.systemPrompt.section({
      name: "pathway:workflow",
      order: 10,
      interpolate: false,
      text: ({ agent }) => {
        const id = agent?.session?.header?.id;
        if (id === undefined) return "";
        const snapshot = this.snapshot(id);
        return renderPathwayPrompt(snapshot, snapshot.language);
      }
    }), "dsh-pathway.workflow-section");
  }

  read() {
    return readStore(this.stateFile, VALID_IDS);
  }

  write(store) {
    writeStore(this.stateFile, store);
  }

  getLanguageState() {
    this.languagePreferences = readLanguagePreferences(this.languagePreferencesFile);
    const localeConfig = this.ctx.get("settings")?.describe({ redactSecrets: true }).find((item) => item.ns === "locale")?.value;
    const configuredLocale = typeof localeConfig?.preference === "string" ? localeConfig.preference : null;
    return {
      preferences: { ...this.languagePreferences },
      ...resolveLanguagePreferences(this.languagePreferences, configuredLocale ?? this.dshLocale)
    };
  }

  setLanguagePreferences(preferences) {
    const parsed = parseLanguagePreferences(preferences);
    this.languagePreferences = writeLanguagePreferences(this.languagePreferencesFile, { ...parsed, deckLanguage: "auto" });
    return this.getLanguageState();
  }

  syncDshLocale(locale) {
    this.dshLocale = normalizeDshLocale(parseString(locale, "locale"));
    return this.getLanguageState();
  }

  presetDefault(sessionId) {
    try {
      const session = this.ctx.get("sessions")?.get?.(sessionId);
      if (session === undefined) return [];
      const presetId = this.ctx.get("agentPresets")?.presetForSession?.(session);
      const creatorId = creatorFromPresetId(presetId);
      return creatorId === undefined ? [] : [creatorId];
    } catch {
      return [];
    }
  }

  pendingSkip(sessionId, session) {
    const exec = this.skipCalls.get(sessionId);
    return matchesSkip(session.pending, session.active, exec?.arguments?.stage, exec?.callId) ? session.pending : null;
  }

  snapshot(sessionId, store = this.read()) {
    const entry = Object.hasOwn(store.sessions, sessionId) ? store.sessions[sessionId] : undefined;
    const session = normalizeSession(entry, VALID_IDS);
    const selected = entry === undefined ? this.presetDefault(sessionId) : session.active === null ? [] : [session.active];
    const source = entry !== undefined ? "session" : selected.length > 0 ? "preset" : "none";
    const route = buildPathway(selected);
    const history = session.events;
    const timelineSession = this.ctx.get("sessions")?.get?.(sessionId);
    const timelineView = timelineSession ? this.ctx.get("sessionProjections")?.getProjections?.(timelineSession, ["timeline"])?.values?.timeline : null;
    const timelineTree = timelineView?.trees?.find((tree) => tree.id === timelineView.activeTreeId);
    const bundles = {};
    for (const id of CREATOR_IDS) {
      if (id === route?.id || history.some((event) => event.bundle === id)) {
        bundles[id] = deriveBundle(buildPathway([id]), history, id);
      }
    }
    const snapshot = {
      sessionId,
      selected,
      source,
      updatedAt: session.updatedAt,
      creators: ACTIVE_CREATORS.map(creatorSummary),
      comingSoon: COMING_SOON_CREATORS.map(comingSoonSummary),
      language: this.getLanguageState(),
      timeline: timelineTree ? { title: timelineTree.title, tasks: timelineTasks(timelineTree.tasks) } : null,
      route,
      history,
      bundles,
      pendingApproval: this.pendingSkip(sessionId, session),
      run: route === null ? null : { version: 2, bundle: route.id, events: history.filter((event) => event.bundle === route.id), stages: bundles[route.id]?.stages ?? [] },
      pstack: route?.id === "pstack" ? pstackSnapshot(session.pstack) : null
    };
    if (route !== null) {
      const derived = bundles[route.id];
      snapshot.progress = {
        stages: derived.stages,
        counts: derived.counts,
        status: derived.status,
        percent: derived.percent,
        currentStage: derived.currentStage
      };
    }
    return snapshot;
  }

  async status(sessionId) {
    return this.snapshot(parseString(sessionId, "sessionId"));
  }

  async select(sessionId, creatorIds) {
    const id = parseString(sessionId, "sessionId");
    const normalized = normalizeCreatorIds(creatorIds);
    const store = this.read();
    const current = store.sessions[id] === undefined ? null : normalizeSession(store.sessions[id], VALID_IDS);
    const session = current ?? normalizeSession(undefined, VALID_IDS);
    if (normalized.length === 0) {
      if (session.active !== null) {
        store.sessions[id] = { ...session, active: null, pending: null, updatedAt: nextRevision(session) };
        this.write(store);
        this.skipCalls.delete(id);
      }
      return this.snapshot(id);
    }
    const target = normalized[0];
    if (session.active === target) return this.snapshot(id);
    const now = new Date().toISOString();
    const fromId = session.active;
    const fromDerived = fromId === null ? null : deriveBundle(buildPathway([fromId]), session.events, fromId);
    const toDerived = deriveBundle(buildPathway([target]), session.events, target);
    const note = switchNote(fromId, target, fromDerived, toDerived, CREATOR_BY_ID.get(target)?.shortName, this.getLanguageState().systemLanguage);
    store.sessions[id] = selectBundle(session, target, { now, note });
    this.write(store);
    this.skipCalls.delete(id);
    return this.snapshot(id);
  }

  async stageAction(sessionId, decision) {
    const id = parseString(sessionId, "sessionId");
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(id)) throw new TypeError("invalid pathway session id");
    const { stage, revision, action, note = "" } = parseStageDecision(decision);
    const store = this.read();
    const current = this.snapshot(id, store);
    if (current.updatedAt !== revision) throw new Error("Workflow changed. Refresh before trying again.");
    const active = current.progress?.currentStage;
    if (action !== "resume-stage" && active?.key !== stage) throw new Error("Only the active stage can be updated.");
    if (current.pendingApproval) throw new Error("Resolve the pending skip approval before updating the stage.");

    const session = { ...normalizeSession(store.sessions[id], VALID_IDS), active: current.route.id, pending: null };
    if (action === "resume-stage") {
      const target = current.progress?.stages.find((item) => item.key === stage);
      if (!target || target.key === active?.key) throw new Error("Choose a different stage to resume.");
      store.sessions[id] = checkpointStage(session, current.route, stage, "running", note || target.evidence || "", { source: "user", resume: true });
    } else if (action === "start") {
      if (!active.stale && active.state !== "pending" && active.state !== "blocked") throw new Error("Only a pending, blocked, or stale stage can be started.");
      store.sessions[id] = checkpointStage(session, current.route, stage, "running", note, { source: "user" });
    } else {
      if (active.state !== "running") throw new Error("Start the active stage before saving evidence or confirming completion.");
      store.sessions[id] = action === "save-evidence"
        ? saveStageEvidence(session, current.route, active, note)
        : checkpointStage(session, current.route, stage, "done", note, { source: "user" });
    }
    this.write(store);
    return this.snapshot(id, store);
  }

  async checkpoint(sessionId, stage, state, note) {
    const id = parseString(sessionId, "sessionId");
    const store = this.read();
    const current = this.snapshot(id, store);
    if (current.route === null) throw new Error("Select a pathway before recording stage progress.");
    if (current.pendingApproval) throw new Error("Resolve the pending skip approval before updating the stage.");
    const session = { ...normalizeSession(store.sessions[id], VALID_IDS), active: current.route.id, pending: null };
    const playbook = PSTACK_PLAYBOOK_BY_ID.get(current.pstack?.playbook);
    if (current.route?.id === "pstack" && playbook?.steps.some((step) => step.id === stage)) {
      const updated = recordPstackStep(current.pstack, stage, state, note);
      const now = new Date().toISOString();
      const detail = typeof note === "string" && note.trim() ? `: ${note.trim().slice(0, 300)}` : "";
      const event = { seq: (session.events.at(-1)?.seq ?? 0) + 1, at: now, bundle: "pstack", stage: "pstack:prove", type: "evidence", note: hostNote({ language: this.getLanguageState().systemLanguage, key: "playbook", stage, state, detail }) };
      store.sessions[id] = { ...session, events: [...session.events, event], pstack: updated, updatedAt: nextRevision(session, now) };
      this.write(store);
      return this.snapshot(id);
    }
    const next = checkpointStage(session, current.route, parseString(stage, "stage"), parseString(state, "state"), typeof note === "string" ? note : "");
    store.sessions[id] = next;
    this.write(store);
    return this.snapshot(id);
  }

  pstackSession(sessionId, action) {
    const current = this.snapshot(sessionId);
    if (current.route?.id !== "pstack") throw new Error(`Select pstack before using ${action}.`);
    const store = this.read();
    return { store, session: { ...normalizeSession(store.sessions[sessionId], VALID_IDS), active: current.route.id } };
  }

  async setPlaybook(sessionId, playbookId, doneWhen = "") {
    const id = parseString(sessionId, "sessionId");
    if (typeof doneWhen !== "string") throw new TypeError("doneWhen must be a string");
    const { store, session } = this.pstackSession(id, "a playbook");
    store.sessions[id] = { ...session, pstack: setPstackPlaybook(pstackSnapshot(session.pstack), playbookId, { doneWhen }), updatedAt: nextRevision(session) };
    this.write(store);
    return this.snapshot(id);
  }

  async recordEvidence(sessionId, evidence) {
    const id = parseString(sessionId, "sessionId");
    const { store, session } = this.pstackSession(id, "evidence");
    const updated = recordPstackEvidence(pstackSnapshot(session.pstack), evidence);
    const now = new Date().toISOString();
    const { runId, adversaries, reruns, findings } = updated.evidence;
    const language = this.getLanguageState().systemLanguage;
    const run = runId ? hostNote({ language, key: "run", runId }) : "";
    const event = { seq: (session.events.at(-1)?.seq ?? 0) + 1, at: now, bundle: "pstack", stage: "pstack:prove", type: "evidence", note: hostNote({ language, key: "proof", findings: findings.length, adversaries, reruns, run }) };
    store.sessions[id] = { ...session, pstack: updated, events: [...session.events, event], updatedAt: nextRevision(session, now) };
    this.write(store);
    return this.snapshot(id);
  }

  async setQueue(sessionId, lanes) {
    const id = parseString(sessionId, "sessionId");
    const { store, session } = this.pstackSession(id, "a queue");
    store.sessions[id] = { ...session, pstack: setPstackLanes(pstackSnapshot(session.pstack), lanes), updatedAt: nextRevision(session) };
    this.write(store);
    return this.snapshot(id);
  }

  settleSkip(exec, approved) {
    const id = exec.agent?.session?.header?.id;
    if (typeof id !== "string" || this.skipCalls.get(id) !== exec) return undefined;
    const store = this.read();
    const session = normalizeSession(store.sessions[id], VALID_IDS);
    const stage = exec.arguments?.stage;
    if (!this.pendingSkip(id, session)) return undefined;
    const route = buildPathway([session.active]);
    store.sessions[id] = resolveSkip(session, route, stage, approved, { language: this.getLanguageState().systemLanguage });
    this.write(store);
    this.skipCalls.delete(id);
    return this.snapshot(id, store);
  }

  settleDeniedSkip(exec, result) {
    if (exec.name === "pathway" && exec.arguments?.action === "checkpoint" && exec.arguments?.state === "skipped" && result?.isError) {
      this.settleSkip(exec, false);
    }
  }

  enforce(exec) {
    const args = exec.arguments ?? {};
    const checkpoint = exec.name === "pathway" && args.action === "checkpoint";
    if (!checkpoint && exec.name !== "skill") return undefined;
    const skip = checkpoint && args.state === "skipped";
    const sessionKey = exec.agent?.session?.header?.id;
    if (typeof sessionKey !== "string") return skip ? { kind: "deny", reason: "Skipping requires a session-scoped tool call." } : undefined;
    const store = this.read();
    const entry = Object.hasOwn(store.sessions, sessionKey) ? store.sessions[sessionKey] : undefined;
    const session = normalizeSession(entry, VALID_IDS);
    if (entry === undefined) session.active = this.presetDefault(sessionKey)[0] ?? null;
    const route = session.active === null ? null : buildPathway([session.active]);
    const current = route === null ? null : deriveBundle(route, session.events).currentStage;
    if (skip) {
      if (current === null || args.stage !== current.key) return { kind: "deny", reason: "Only the active stage can be skipped." };
      if (typeof exec.callId !== "string" || exec.callId.trim() === "") return { kind: "deny", reason: "Skipping requires a tool call ID." };
      const pending = this.pendingSkip(sessionKey, session);
      if (pending && this.skipCalls.get(sessionKey) !== exec) {
        return { kind: "deny", reason: "A skip approval is already pending." };
      }
      const reason = typeof args.note === "string" ? args.note : "";
      store.sessions[sessionKey] = beginSkipRequest({ ...session, pending }, route, current.key, reason, { callId: exec.callId });
      this.write(store);
      this.skipCalls.set(sessionKey, exec);
      const language = this.getLanguageState().systemLanguage;
      const translated = WORKFLOW_LOCALES[language]?.stages?.[current.key]?.title;
      const title = translated && translated !== current.title ? `${translated} (${current.title})` : current.title;
      const display = skipApprovalText({ language, title, number: pad(current.number), reason: reason.slice(0, 400) });
      return {
        kind: "ask",
        reason: display,
        displayReason: Object.fromEntries(["en", "id", "ja", "ko", "zh", "es", "fr", "ru"].map((locale) => [locale, display]))
      };
    }
    if (current === null) return undefined;
    const now = new Date().toISOString();

    if (checkpoint && typeof args.stage === "string") {
      const target = route.stages.find((stage) => stage.key === args.stage);
      if (target !== undefined && target.number > current.number) {
        store.sessions[sessionKey] = recordBlockedAttempt(session, route, current.key, { tool: "pathway", targetStage: target.key, targetTitle: target.title }, { now, language: this.getLanguageState().systemLanguage });
        this.write(store);
        return { kind: "deny", reason: `Blocked by Pathway. Stage ${pad(current.number)} ${current.title} is not finished yet. Finish "${current.key}" with state "done" and evidence before reporting "${target.title}". Skipping requires the user's approval.` };
      }
    }

    if (exec.name === "skill") {
      const requested = args.name ?? args.skill ?? args.id;
      if (typeof requested !== "string") return undefined;
      const target = route.stages.find((stage) => stage.skills.includes(requested));
      if (target === undefined || target.number <= current.number) return undefined;
      store.sessions[sessionKey] = recordBlockedAttempt(session, route, current.key, { tool: "skill", targetStage: target.key, targetTitle: target.title, targetSkill: requested }, { now, language: this.getLanguageState().systemLanguage });
      this.write(store);
      return { kind: "deny", reason: `Blocked by Pathway. Stage ${pad(current.number)} ${current.title} (${current.state === "running" ? "in progress" : current.stale ? "needs recheck" : "not finished"}) has no finished evidence yet, so "${target.title}" cannot start. Skill "${requested}" belongs to stage ${pad(target.number)} ${target.title}, which is locked. Keep working on "${current.title}", attach evidence, then call the pathway tool with stage "${current.key}" and state "done". The blocked attempt was recorded in History.` };
    }
    return undefined;
  }

  registerTool() {
    this.ctx.tools.register({
      name: "pathway",
      description: "Read and update the active guided workflow (one bundle per session). Use action status when starting or resuming a task to see the active stage, its done criteria, and its skills. Use action checkpoint with stage key and state running when starting the active stage, then state done with a short evidence note when the stage is actually finished. Use blocked with a reason if work cannot proceed. Never pass skipped directly to skip work: state skipped asks the user for approval, and the harness records whether they approved or declined. Tools and skills that belong to later stages are blocked until the active stage is done. When pstack is active, action playbook, evidence, and queue keep the legacy pstack proof ledger available.",
      parameters: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["status", "select", "checkpoint", "playbook", "evidence", "queue"], description: "status reads the active route and progress; select stores the chosen bundle; checkpoint records a stage state; playbook, evidence, and queue manage the pstack proof ledger." },
          creators: { type: "array", maxItems: 1, items: { type: "string", enum: [...CREATOR_IDS] }, description: "Single creator id to follow. Required for select. An empty array clears the choice while keeping progress." },
          stage: { type: "string", description: "Stage key from the active route, for example addy:build or matt:implement. Required for checkpoint." },
          state: { type: "string", enum: ["running", "done", "skipped", "blocked"], description: "running starts the active stage; done records evidence for the active stage; blocked marks the active stage blocked; skipped asks the user to approve skipping the active stage." },
          note: { type: "string", description: "Short evidence for done, reason for skipped or blocked, optional progress note for running. At most 400 characters." },
          playbook: { type: "string", enum: ["bug-fix", "autopilot-stack"], description: "pstack playbook for action playbook." },
          doneWhen: { type: "string", description: "Optional task-specific done-when override for action playbook." },
          runId: { type: "string" },
          adversaries: { type: "integer", minimum: 0, maximum: 9999 },
          reruns: { type: "integer", minimum: 0, maximum: 9999 },
          findings: {
            type: "array",
            items: {
              type: "object",
              properties: {
                verdict: { type: "string", enum: ["kept", "dismissed"] },
                proof: { type: "string" },
                title: { type: "string" },
                detail: { type: "string" }
              },
              required: ["verdict", "title"],
              additionalProperties: false
            }
          },
          lanes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                pr: { type: "string" },
                state: { type: "string", enum: ["verified", "held", "queued"] },
                title: { type: "string" },
                detail: { type: "string" },
                meta: { type: "string" }
              },
              required: ["pr", "state", "title"],
              additionalProperties: false
            }
          }
        },
        required: ["action"],
        additionalProperties: false
      },
      output: {
        schema: { type: "object", additionalProperties: true },
        render(_args, value) {
          return [{ type: "text", text: typeof value?.text === "string" ? value.text : JSON.stringify(value) }];
        }
      },
      execute: async (args, exec) => {
        const id = exec?.agent?.session?.header?.id;
        if (typeof id !== "string") throw new Error("pathway requires a session-scoped tool call");
        let snapshot;
        if (args.action === "status") snapshot = await this.status(id);
        else if (args.action === "select") {
          if (!Array.isArray(args.creators)) throw new TypeError("select requires a creators array");
          snapshot = await this.select(id, args.creators);
        } else if (args.action === "checkpoint") {
          snapshot = args.state === "skipped"
            ? this.settleSkip(exec, true)
            : await this.checkpoint(id, args.stage, args.state, args.note);
          if (snapshot === undefined) throw new Error("Skipping requires approval for this tool call.");
        } else if (args.action === "playbook") {
          if (typeof args.playbook !== "string") throw new TypeError("playbook requires a playbook id");
          if (args.doneWhen !== undefined && typeof args.doneWhen !== "string") throw new TypeError("doneWhen must be a string");
          snapshot = await this.setPlaybook(id, args.playbook, args.doneWhen ?? "");
        } else if (args.action === "evidence") {
          snapshot = await this.recordEvidence(id, { runId: args.runId, adversaries: args.adversaries, reruns: args.reruns, findings: args.findings });
        } else if (args.action === "queue") {
          snapshot = await this.setQueue(id, args.lanes);
        } else throw new TypeError(`unknown pathway action: ${String(args.action)}`);
        const progress = snapshot.progress ?? null;
        return {
          text: renderStatusText(snapshot),
          selected: snapshot.selected,
          route: snapshot.route?.name ?? null,
          stages: progress?.stages ?? [],
          counts: progress?.counts ?? null,
          percent: progress?.percent ?? 0,
          status: progress?.status ?? "idle",
          activeStage: progress?.currentStage?.key ?? null,
          pendingApproval: snapshot.pendingApproval,
          pstack: snapshot.pstack
        };
      }
    });
  }
}

export { buildPresetPersona };
export default PathwayService;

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
  normalizeSession,
  readStore,
  recordBlockedAttempt,
  resolveSkip,
  selectBundle,
  stateFilePath,
  switchNote,
  writeStore
} from "./pathway-guidance.mjs";
import { PSTACK_PLAYBOOK_BY_ID } from "./pathway-pstack-data.mjs";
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

const sessionId = parameter("sessionId", "PathwaySessionId", (value) => parseString(value, "sessionId"));
const creators = parameter("creators", "PathwayCreators", parseCreators);
const method = directMethods(PATHWAY_SERVICE);
const pathwayRemote = remoteInfo([
  method("status", codec("PathwaySnapshot", parseSnapshot), [sessionId]),
  method("select", codec("PathwaySnapshot", parseSnapshot), [sessionId, creators])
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
        return id === undefined ? "" : renderPathwayPrompt(this.snapshot(id));
      }
    }), "dsh-pathway.workflow-section");
  }

  read() {
    return readStore(this.stateFile, VALID_IDS);
  }

  write(store) {
    writeStore(this.stateFile, store);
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

  snapshot(sessionId) {
    const store = this.read();
    const entry = store.sessions[sessionId];
    const session = normalizeSession(entry, VALID_IDS);
    const selected = entry === undefined ? this.presetDefault(sessionId) : session.active === null ? [] : [session.active];
    const source = entry !== undefined ? "session" : selected.length > 0 ? "preset" : "none";
    const route = buildPathway(selected);
    const history = session.events;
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
      route,
      history,
      bundles,
      pendingApproval: session.pending,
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
        store.sessions[id] = { ...session, active: null, pending: null, updatedAt: new Date().toISOString() };
        this.write(store);
      }
      return this.snapshot(id);
    }
    const target = normalized[0];
    if (session.active === target) return this.snapshot(id);
    const now = new Date().toISOString();
    const fromId = session.active;
    const fromDerived = fromId === null ? null : deriveBundle(buildPathway([fromId]), session.events, fromId);
    const toDerived = deriveBundle(buildPathway([target]), session.events, target);
    const note = switchNote(fromId, target, fromDerived, toDerived, CREATOR_BY_ID.get(target)?.shortName);
    store.sessions[id] = selectBundle(session, target, { now, note });
    this.write(store);
    return this.snapshot(id);
  }

  async checkpoint(sessionId, stage, state, note, { approvedSkip = false } = {}) {
    const id = parseString(sessionId, "sessionId");
    const current = this.snapshot(id);
    const playbook = PSTACK_PLAYBOOK_BY_ID.get(current.pstack?.playbook);
    if (current.route?.id === "pstack" && playbook?.steps.some((step) => step.id === stage)) {
      const updated = recordPstackStep(current.pstack, stage, state, note);
      const store = this.read();
      const session = normalizeSession(store.sessions[id], VALID_IDS);
      const now = new Date().toISOString();
      const detail = typeof note === "string" && note.trim() ? `: ${note.trim().slice(0, 300)}` : "";
      const event = { seq: (session.events.at(-1)?.seq ?? 0) + 1, at: now, bundle: "pstack", stage: "pstack:prove", type: "evidence", note: `Playbook step ${stage} ${state}${detail}` };
      store.sessions[id] = { ...session, events: [...session.events, event], pstack: updated, updatedAt: now };
      this.write(store);
      return this.snapshot(id);
    }
    if (current.route === null) throw new Error("Select a pathway before recording stage progress.");
    const store = this.read();
    const session = normalizeSession(store.sessions[id], VALID_IDS);
    const next = checkpointStage(session, current.route, parseString(stage, "stage"), parseString(state, "state"), typeof note === "string" ? note : "", { approvedSkip });
    store.sessions[id] = next;
    this.write(store);
    return this.snapshot(id);
  }

  pstackSession(sessionId, action) {
    const current = this.snapshot(sessionId);
    if (current.route?.id !== "pstack") throw new Error(`Select pstack before using ${action}.`);
    const store = this.read();
    return { store, session: normalizeSession(store.sessions[sessionId], VALID_IDS) };
  }

  async setPlaybook(sessionId, playbookId, doneWhen = "") {
    const id = parseString(sessionId, "sessionId");
    if (typeof doneWhen !== "string") throw new TypeError("doneWhen must be a string");
    const { store, session } = this.pstackSession(id, "a playbook");
    store.sessions[id] = { ...session, pstack: setPstackPlaybook(pstackSnapshot(session.pstack), playbookId, { doneWhen }) };
    this.write(store);
    return this.snapshot(id);
  }

  async recordEvidence(sessionId, evidence) {
    const id = parseString(sessionId, "sessionId");
    const { store, session } = this.pstackSession(id, "evidence");
    const updated = recordPstackEvidence(pstackSnapshot(session.pstack), evidence);
    const now = new Date().toISOString();
    const { runId, adversaries, reruns, findings } = updated.evidence;
    const event = { seq: (session.events.at(-1)?.seq ?? 0) + 1, at: now, bundle: "pstack", stage: "pstack:prove", type: "evidence", note: `Proof ledger updated: ${findings.length} findings, ${adversaries} adversaries, ${reruns} reruns${runId ? ` (run ${runId})` : ""}` };
    store.sessions[id] = { ...session, pstack: updated, events: [...session.events, event], updatedAt: now };
    this.write(store);
    return this.snapshot(id);
  }

  async setQueue(sessionId, lanes) {
    const id = parseString(sessionId, "sessionId");
    const { store, session } = this.pstackSession(id, "a queue");
    store.sessions[id] = { ...session, pstack: setPstackLanes(pstackSnapshot(session.pstack), lanes) };
    this.write(store);
    return this.snapshot(id);
  }

  settleDeniedSkip(exec, result) {
    if (exec.name !== "pathway" || exec.arguments?.action !== "checkpoint" || exec.arguments?.state !== "skipped") return;
    if (!result?.isError) return;
    const id = exec.agent?.session?.header?.id;
    if (typeof id !== "string") return;
    const store = this.read();
    const session = store.sessions[id];
    if (!session?.pending) return;
    const route = buildPathway([session.active]);
    if (route === null) return;
    store.sessions[id] = resolveSkip(normalizeSession(session, VALID_IDS), route, session.pending.stage, false);
    this.write(store);
  }

  enforce(exec) {
    const sessionKey = exec.agent?.session?.header?.id;
    if (typeof sessionKey !== "string") return undefined;
    const store = this.read();
    const raw = store.sessions[sessionKey];
    if (raw === undefined || raw.active === null) return undefined;
    const session = normalizeSession(raw, VALID_IDS);
    const route = buildPathway([session.active]);
    const derived = deriveBundle(route, session.events);
    const current = derived.currentStage;
    if (current === null) return undefined;
    const args = exec.arguments ?? {};
    const now = new Date().toISOString();

    if (exec.name === "pathway" && args.action === "checkpoint" && typeof args.stage === "string") {
      const target = route.stages.find((stage) => stage.key === args.stage);
      if (target !== undefined && target.number > current.number && args.state !== "skipped") {
        store.sessions[sessionKey] = recordBlockedAttempt(session, route, current.key, { tool: "pathway", targetStage: target.key, targetTitle: target.title }, { now });
        this.write(store);
        return { kind: "deny", reason: `Blocked by Pathway. Stage ${pad(current.number)} ${current.title} is not finished yet. Finish "${current.key}" with state "done" and evidence before reporting "${target.title}". Skipping requires the user's approval.` };
      }
    }

    if (exec.name === "pathway" && args.action === "checkpoint" && args.state === "skipped" && args.stage === current.key) {
      const reason = typeof args.note === "string" ? args.note : "";
      const next = beginSkipRequest(session, route, current.key, reason, { now });
      store.sessions[sessionKey] = next;
      this.write(store);
      return {
        kind: "ask",
        reason: `Skip stage "${current.title}"?`,
        displayReason: {
          en: `Skip "${current.title}"?\n\nThe agent wants to move from ${pad(current.number)} ${current.title} straight to the next stage without finishing it. Later stages stay locked until you decide.\n\nAgent's reason: "${reason.slice(0, 400)}"\n\nApproving marks this stage Skipped - approved; it counts as resolved. Your approval and the reason are recorded in History.`
        }
      };
    }

    if (exec.name === "skill") {
      const requested = args.name ?? args.skill ?? args.id;
      if (typeof requested !== "string") return undefined;
      const target = route.stages.find((stage) => stage.skills.includes(requested));
      if (target === undefined || target.number <= current.number) return undefined;
      store.sessions[sessionKey] = recordBlockedAttempt(session, route, current.key, { tool: "skill", targetStage: target.key, targetTitle: target.title, targetSkill: requested }, { now });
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
          snapshot = await this.checkpoint(id, args.stage, args.state, typeof args.note === "string" ? args.note : "", { approvedSkip: args.state === "skipped" });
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

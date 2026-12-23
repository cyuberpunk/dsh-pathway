import { Service } from "@deepseek-ai/cordis";
import { TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import {
  ACTIVE_CREATORS,
  COMING_SOON_CREATORS,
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
import { PSTACK_PLAYBOOK_BY_ID } from "./pathway-pstack-data.mjs";
import {
  pstackSnapshot,
  recordPstackEvidence,
  recordPstackStep,
  setPstackLanes,
  setPstackPlaybook
} from "./pathway-pstack.mjs";
import { normalizeRun, progressSummary, recordCheckpoint } from "./pathway-run.mjs";
import {
  readState,
  stateFilePath,
  storedPstack,
  storedRun,
  storedSelection,
  writePstack,
  writeRun,
  writeSelection
} from "./pathway-state.mjs";

export const name = "pathway";
export const REMOTE_PACKAGE = "dsh-pathway";
export const PATHWAY_SERVICE = "pathway";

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
    throw new TypeError("creators must be an array of creator ids");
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
    const state = readState(this.stateFile);
    const stored = storedSelection(state, sessionId);
    const selected = stored === undefined ? this.presetDefault(sessionId) : stored;
    const source = stored !== undefined ? "session" : selected.length > 0 ? "preset" : "none";
    const route = buildPathway(selected);
    const snapshot = {
      sessionId,
      selected,
      source,
      updatedAt: state.sessions[sessionId]?.updatedAt ?? null,
      creators: ACTIVE_CREATORS.map(creatorSummary),
      comingSoon: COMING_SOON_CREATORS.map(comingSoonSummary),
      route,
      run: route === null ? null : (normalizeRun(storedRun(state, sessionId), route) ?? null),
      pstack: selected.includes("pstack") ? pstackSnapshot(storedPstack(state, sessionId)) : null
    };
    if (route !== null) snapshot.progress = progressSummary(snapshot);
    return snapshot;
  }

  async status(sessionId) {
    return this.snapshot(parseString(sessionId, "sessionId"));
  }

  async select(sessionId, creatorIds) {
    const id = parseString(sessionId, "sessionId");
    const normalized = normalizeCreatorIds(creatorIds);
    writeSelection(this.stateFile, id, normalized);
    return this.snapshot(id);
  }

  async checkpoint(sessionId, stage, state, note) {
    const id = parseString(sessionId, "sessionId");
    const current = this.snapshot(id);
    const playbook = PSTACK_PLAYBOOK_BY_ID.get(current.pstack?.playbook);
    if (playbook?.steps.some((step) => step.id === stage)) {
      const updated = recordPstackStep(current.pstack, stage, state, note);
      if (storedSelection(readState(this.stateFile), id) === undefined) writeSelection(this.stateFile, id, current.selected);
      writePstack(this.stateFile, id, updated);
      return this.snapshot(id);
    }
    if (current.route === null) throw new Error("Select a pathway before recording stage progress.");
    const run = recordCheckpoint(current.run, current.route, parseString(stage, "stage"), parseString(state, "state"), note);
    writeRun(this.stateFile, id, current.selected, run);
    return this.snapshot(id);
  }

  pstackState(sessionId, action) {
    const current = this.snapshot(sessionId);
    if (!current.selected.includes("pstack")) {
      throw new Error(`Select pstack in the pathway menu before using ${action}.`);
    }
    const state = readState(this.stateFile);
    if (storedSelection(state, sessionId) === undefined) writeSelection(this.stateFile, sessionId, current.selected);
    return storedPstack(state, sessionId);
  }

  async setPlaybook(sessionId, playbookId, doneWhen = "") {
    const id = parseString(sessionId, "sessionId");
    if (typeof doneWhen !== "string") throw new TypeError("doneWhen must be a string");
    const current = this.pstackState(id, "a playbook");
    writePstack(this.stateFile, id, setPstackPlaybook(current, playbookId, { doneWhen }));
    return this.snapshot(id);
  }

  async recordEvidence(sessionId, evidence) {
    const id = parseString(sessionId, "sessionId");
    const current = this.pstackState(id, "evidence");
    writePstack(this.stateFile, id, recordPstackEvidence(current, evidence));
    return this.snapshot(id);
  }

  async setQueue(sessionId, lanes) {
    const id = parseString(sessionId, "sessionId");
    const current = this.pstackState(id, "a queue");
    writePstack(this.stateFile, id, setPstackLanes(current, lanes));
    return this.snapshot(id);
  }

  registerTool() {
    this.ctx.tools.register({
      name: "pathway",
      description: "Read or change the user's creator-workflow preference for this session, and report real stage progress. Use action status when starting or resuming a task to see the active route and its stage keys. Use action select when the user names a preferred creator or method (Addy Osmani, Matt Pocock, pstack) or asks to blend several. Use action checkpoint with a stage key from the route and state running, done, skipped, or blocked. done, skipped, and blocked require a short note with evidence or a reason. When pstack is selected, choose the playbook that fits the real task with action playbook (bug-fix or autopilot-stack) before reporting playbook progress. On an active bug-fix playbook, checkpoint with the plain playbook step id as stage (reproduce, investigate, fix, verify, ship) records playbook progress, including a new attempt when fix reopens. After interrogation, action evidence records the proof ledger. On autopilot-stack, action queue records PR lanes with their independent verdicts. When Matt Pocock is selected, the main flow is six stages with keys matt:grill, matt:spec, matt:tickets, matt:implement, matt:review, matt:retro. The Matt field guide's optional branches (/wayfinder, /prototype, /research, /diagnosing-bugs, /improve-codebase-architecture, /triage) return to the main flow and are not checkpoint stages; never pass a branch name as stage. Report only progress that actually happened.",
      parameters: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["status", "select", "checkpoint", "playbook", "evidence", "queue"], description: "status reads the active route and progress; select stores the chosen creators; checkpoint records a stage or pstack step state; playbook chooses the pstack playbook for the task; evidence records the bug-fix proof ledger; queue records autopilot-stack PR lanes." },
          creators: {
            type: "array",
            items: { type: "string", enum: [...CREATOR_IDS] },
            description: "Creator ids to follow, in preference order. Required for select. An empty array clears the preference."
          },
          stage: { type: "string", description: "Stage key from the active route, for example addy:build or matt:implement. Required for checkpoint." },
          state: { type: "string", enum: ["running", "done", "skipped", "blocked"], description: "New state for the stage. Required for checkpoint." },
          note: { type: "string", description: "Short evidence for done, reason for skipped or blocked, optional progress note for running. At most 400 characters." },
          playbook: { type: "string", enum: ["bug-fix", "autopilot-stack"], description: "pstack playbook to use. Required for action playbook." },
          doneWhen: { type: "string", description: "Optional task-specific done-when override for action playbook. At most 240 characters." },
          runId: { type: "string", description: "Run or round identifier for the evidence proof ledger." },
          adversaries: { type: "integer", minimum: 0, maximum: 9999, description: "How many adversaries attacked the work for action evidence." },
          reruns: { type: "integer", minimum: 0, maximum: 9999, description: "How many proof reruns backed the findings for action evidence." },
          findings: {
            type: "array",
            description: "Proof ledger findings for action evidence. Order is kept.",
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
            description: "PR lanes for action queue. Land from the root; every PR needs its own verdict.",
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
        const sessionId = exec?.agent?.session?.header?.id;
        if (typeof sessionId !== "string") throw new Error("pathway requires a session-scoped tool call");
        let snapshot;
        if (args.action === "status") snapshot = await this.status(sessionId);
        else if (args.action === "select") {
          if (!Array.isArray(args.creators)) throw new TypeError("select requires a creators array");
          snapshot = await this.select(sessionId, args.creators);
        } else if (args.action === "checkpoint") {
          snapshot = await this.checkpoint(sessionId, args.stage, args.state, typeof args.note === "string" ? args.note : "");
        } else if (args.action === "playbook") {
          if (typeof args.playbook !== "string") throw new TypeError("playbook requires a playbook id");
          if (args.doneWhen !== undefined && typeof args.doneWhen !== "string") throw new TypeError("doneWhen must be a string");
          snapshot = await this.setPlaybook(sessionId, args.playbook, args.doneWhen ?? "");
        } else if (args.action === "evidence") {
          snapshot = await this.recordEvidence(sessionId, {
            runId: args.runId,
            adversaries: args.adversaries,
            reruns: args.reruns,
            findings: args.findings
          });
        } else if (args.action === "queue") {
          snapshot = await this.setQueue(sessionId, args.lanes);
        } else throw new TypeError(`unknown pathway action: ${String(args.action)}`);
        const progress = snapshot.progress ?? progressSummary(snapshot);
        return {
          text: renderStatusText(snapshot),
          selected: snapshot.selected,
          route: snapshot.route?.name ?? null,
          stages: progress.stages,
          counts: progress.counts,
          pstack: snapshot.pstack
        };
      }
    });
  }
}

export { buildPresetPersona };
export default PathwayService;

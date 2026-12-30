import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CREATOR_IDS } from "../pathway-data.mjs";

const hostModules = {
  "@deepseek-ai/cordis": 'export const Service = { init: Symbol.for("test.service.init") };',
  "@deepseek-ai/dsh-typert-protocol": "export class TypertRemoteService { constructor(ctx) { this.ctx = ctx; } }"
};
const hooks = registerHooks({
  resolve(specifier, context, next) {
    const source = hostModules[specifier];
    return source === undefined ? next(specifier, context) : { url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true };
  }
});
const { PathwayService } = await import("../index.mjs").finally(() => hooks.deregister());

function host(t, presetId) {
  const directory = mkdtempSync(join(tmpdir(), "dsh-pathway-actions-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const handlers = new Map();
  let tool;
  let descriptor;
  let invocations = [];
  const previousDshHome = process.env.DSH_HOME;
  process.env.DSH_HOME = directory;
  let service;
  try {
    service = new PathwayService({
      typert: { register(contribution) {
        invocations = contribution.invocations;
        descriptor = invocations.find((item) => item.method === "stageAction");
      } },
      tools: { register(definition) { tool = definition; } },
      on(name, handler) { handlers.set(name, handler); },
      effect() {},
      get(name) {
        if (name === "sessions") return { get: (id) => id === "session-1" ? { id } : undefined };
        if (name === "agentPresets") return { presetForSession: () => presetId };
      }
    });
  } finally {
    if (previousDshHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previousDshHome;
  }
  service.stateFile = join(directory, "state.json");
  service[Symbol.for("test.service.init")]();
  return {
    service,
    tool,
    descriptor,
    invocations,
    decide(snapshot, action, changes = {}) {
      const input = descriptor.input().create().parse({
        sessionId: snapshot.sessionId,
        decision: { stage: snapshot.progress?.currentStage?.key, revision: snapshot.updatedAt, action, ...changes }
      });
      return descriptor.invoke({ pathway: service }, input);
    },
    pre(exec) { return handlers.get("tools/pre-execute")(exec, () => undefined); },
    post(exec, result) { return handlers.get("tools/post-execute")(exec, result, () => undefined); }
  };
}

function skip(stage, callId, sessionId = "session-1") {
  return {
    name: "pathway",
    agent: { session: { header: { id: sessionId } } },
    callId,
    arguments: { action: "checkpoint", stage, state: "skipped", note: "Already covered in the project brief" }
  };
}

test("user can resume at a chosen stage without claiming earlier work is complete", async (t) => {
  const { service, decide } = host(t);
  const selected = await service.select("session-1", ["matt"]);
  const resumed = await decide(selected, "resume-stage", { stage: "matt:implement" });
  assert.equal(resumed.progress.currentStage.key, "matt:implement");
  assert.equal(resumed.progress.currentStage.state, "running");
  assert.deepEqual(resumed.progress.stages.slice(0, 3).map((stage) => stage.state), ["pending", "pending", "pending"]);
  const reloaded = await service.status("session-1");
  assert.equal(reloaded.progress.currentStage.key, "matt:implement");
  const complete = await decide(reloaded, "confirm-complete", { note: "Existing work verified" });
  assert.equal(complete.progress.currentStage.key, "matt:review");
  assert.deepEqual(complete.progress.stages.slice(0, 3).map((stage) => stage.state), ["pending", "pending", "pending"]);
});

test("choosing another stage pauses the currently running stage", async (t) => {
  const { service, decide } = host(t);
  const selected = await service.select("session-1", ["matt"]);
  const running = await decide(selected, "start");
  const saved = await decide(running, "save-evidence", { note: "Notes already recorded" });
  const moved = await decide(saved, "resume-stage", { stage: "matt:implement" });
  assert.equal(moved.progress.currentStage.key, "matt:implement");
  assert.equal(moved.progress.stages[0].state, "pending");
  assert.equal(moved.progress.stages[0].evidence, "Notes already recorded");
  assert.equal((await service.status("session-1")).progress.currentStage.key, "matt:implement");
  const returned = await decide(moved, "resume-stage", { stage: "matt:grill" });
  assert.equal(returned.progress.currentStage.evidence, "Notes already recorded");
});

test("user can reopen a completed stage without deleting its evidence", async (t) => {
  const { service, decide } = host(t);
  const selected = await service.select("session-1", ["matt"]);
  const started = await decide(selected, "start");
  const completed = await decide(started, "confirm-complete", { note: "Interview complete" });
  const reopened = await decide(completed, "resume-stage", { stage: "matt:grill" });
  assert.equal(reopened.progress.currentStage.key, "matt:grill");
  assert.equal(reopened.progress.currentStage.evidence, "Interview complete");
  assert.ok(reopened.history.some((event) => event.type === "done" && event.note === "Interview complete"));
});

test("snapshot shows the selected Timeline tree from the same session", async (t) => {
  const { service } = host(t);
  const originalGet = service.ctx.get;
  service.ctx.get = (name) => name === "sessionProjections" ? { getProjections(session, keys) {
    assert.equal(session.id, "session-1");
    assert.deepEqual(keys, ["timeline"]);
    return { values: { timeline: { activeTreeId: "tree-1", trees: [{ id: "other", title: "Other project", tasks: [
      { id: "secret", parent: null, title: "Other task", status: "active", done: [0, 1] }
    ] }, { id: "tree-1", title: "Project", tasks: [
      { id: "group", parent: null, title: "Group", status: "pending", done: [0, 1] },
      { id: "a", parent: "group", title: "Finished", status: "done", done: [1, 1] },
      { id: "b", parent: null, title: "Remaining", status: "pending", done: [0, 1] },
      { id: "retired", parent: null, title: "Removed", status: "retired", done: [0, 1] }
    ] }] } } };
  } } : originalGet(name);
  const snapshot = await service.status("session-1");
  assert.equal(snapshot.timeline.title, "Project");
  assert.deepEqual(snapshot.timeline.tasks.map(({ title, status }) => [title, status]), [["Group", "done"], ["Finished", "done"], ["Remaining", "pending"]]);
});

test("snapshot remains available when no Timeline projection is present", async (t) => {
  const { service } = host(t);
  const snapshot = await service.status("session-1");
  assert.equal(snapshot.timeline, null);
});

test("a missing session never exposes another session's Timeline", async (t) => {
  const { service } = host(t);
  const originalGet = service.ctx.get;
  service.ctx.get = (name) => name === "sessionProjections" ? { getProjections() {
    throw new Error("Timeline must not be read without the requested session");
  } } : originalGet(name);
  const snapshot = await service.status("session-2");
  assert.equal(snapshot.timeline, null);
});

test("Timeline status reflects later changes in the same session", async (t) => {
  const { service } = host(t);
  const originalGet = service.ctx.get;
  let status = "pending";
  service.ctx.get = (name) => name === "sessionProjections" ? { getProjections() {
    return { values: { timeline: { activeTreeId: "tree-1", trees: [{ id: "tree-1", title: "Project", tasks: [
      { id: "task", parent: null, title: "Work", status, done: [status === "done" ? 1 : 0, 1] }
    ] }] } } };
  } } : originalGet(name);
  assert.equal((await service.status("session-1")).timeline.tasks[0].status, "pending");
  status = "done";
  assert.equal((await service.status("session-1")).timeline.tasks[0].status, "done");
});

test("Timeline group status follows the states of its active children", async (t) => {
  const { service } = host(t);
  const originalGet = service.ctx.get;
  let childStates = ["done", "pending"];
  service.ctx.get = (name) => name === "sessionProjections" ? { getProjections() {
    const tasks = [{ id: "group", parent: null, title: "Group", status: "pending", done: [0, 1] },
      ...childStates.map((status, index) => ({ id: String(index), parent: "group", title: String(index), status, done: [0, 1] }))];
    return { values: { timeline: { activeTreeId: "tree-1", trees: [{ id: "tree-1", title: "Project", tasks }] } } };
  } } : originalGet(name);
  for (const [states, expected] of [
    [["done", "done"], "done"], [["done", "pending"], "pending"], [["blocked", "active"], "active"],
    [["blocked", "paused"], "blocked"], [["paused", "pending"], "paused"], [["retired", "done"], "done"]
  ]) {
    childStates = states;
    assert.equal((await service.status("session-1")).timeline.tasks[0].status, expected);
  }
});

for (const creator of CREATOR_IDS) {
  test(`${creator} supports user start, evidence, and explicit completion`, async (t) => {
    const { service, decide, descriptor, tool } = host(t);
    assert.deepEqual(descriptor.parameters.map((parameter) => [parameter.wire, parameter.codec.typeSymbol]), [
      ["sessionId", "PathwaySessionId"], ["decision", "PathwayStageDecision"]
    ]);
    assert.equal(tool.parameters.properties.action.enum.includes("confirm-complete"), false);
    const selected = await service.select("session-1", [creator]);
    const stage = selected.progress.currentStage.key;
    await assert.rejects(decide(selected, "confirm-complete", { note: "Verified" }), /Start the active stage/);
    await assert.rejects(decide(selected, "start", { stage: selected.route.stages[1].key }), /active stage/);

    const running = await decide(selected, "start");
    assert.equal(running.progress.currentStage.state, "running");
    assert.equal(running.progress.currentStage.key, stage);
    assert.notEqual(running.updatedAt, selected.updatedAt);
    await assert.rejects(decide(selected, "start"), /Workflow changed/);
    await assert.rejects(decide(running, "start"), /pending, blocked, or stale/);
    assert.throws(() => decide(running, "save-evidence", { note: "   " }), /note is required/);
    assert.throws(() => decide(running, "confirm-complete", { note: 123 }), /note must be a string/);
    assert.throws(() => decide(running, "skip"), /unknown stage action/);
    assert.throws(() => decide(running, "start", { approved: true }), /decision must contain/);

    const [saved, replay] = await Promise.allSettled([
      decide(running, "save-evidence", { note: "  Browser check passed  " }),
      decide(running, "save-evidence", { note: "Duplicate click" })
    ]);
    assert.equal(saved.status, "fulfilled");
    assert.equal(replay.status, "rejected");
    assert.match(replay.reason.message, /Workflow changed/);
    assert.equal(saved.value.progress.currentStage.state, "running");
    assert.equal(saved.value.progress.currentStage.evidence, "  Browser check passed  ");
    const reloaded = await service.status("session-1");
    assert.equal(reloaded.progress.currentStage.evidence, "  Browser check passed  ");
    assert.equal(reloaded.history.at(-1).source, "user");
    assert.equal(reloaded.history.at(-1).type, "evidence");
    assert.equal(reloaded.history.at(-1).note, "  Browser check passed  ");

    const complete = await decide(reloaded, "confirm-complete", { note: "Agreed the criteria are met" });
    assert.equal(complete.progress.stages[0].state, "done");
    assert.equal(complete.progress.stages[0].evidence, "Agreed the criteria are met");
    assert.equal(complete.progress.currentStage.key, selected.route.stages[1].key);
    assert.equal(complete.history.at(-1).type, "done");
    assert.equal(complete.history.at(-1).source, "user");
    assert.equal(complete.history.at(-1).note, "Agreed the criteria are met");
    await assert.rejects(decide(reloaded, "confirm-complete", { note: "Duplicate click" }), /Workflow changed/);
    let progress = complete;
    for (const next of selected.route.stages.slice(1)) {
      assert.equal(progress.progress.currentStage.key, next.key);
      const started = await decide(progress, "start");
      const checked = await decide(started, "save-evidence", { note: `Checked ${next.key}` });
      progress = await decide(checked, "confirm-complete", { note: `Finished ${next.key}` });
      assert.equal(progress.progress.stages.find((item) => item.key === next.key).state, "done");
    }
    assert.equal(progress.progress.status, "complete");
    assert.equal(progress.progress.currentStage, null);
    assert.equal(progress.pendingApproval, null);
  });
}

test("preset-backed action initializes only the addressed session", async (t) => {
  const { service, decide } = host(t, "pathway-addy");
  const preset = await service.status("session-1");
  assert.equal(preset.source, "preset");
  assert.equal(preset.updatedAt, null);
  await assert.rejects(decide({ ...preset, sessionId: "session-2" }, "start"), /active stage/);
  const started = await decide(preset, "start");
  assert.equal(started.source, "session");
  assert.equal(started.progress.currentStage.key, "addy:define");
  assert.equal(started.progress.currentStage.state, "running");
  assert.deepEqual((await service.status("session-2")).selected, []);
});

test("user-written evidence is preserved when the Pathway language changes", async (t) => {
  const { service, decide } = host(t);
  const selected = await service.select("session-1", ["matt"]);
  const running = await decide(selected, "start");
  const note = "  Login works\n  on mobile  ";
  await decide(running, "save-evidence", { note });
  service.setLanguagePreferences({ systemLanguage: "id", deckLanguage: "auto" });
  assert.equal((await service.status("session-1")).history.at(-1).note, note);
});

test("existing evidence stays verbatim after later Pathway changes", async (t) => {
  const { service } = host(t);
  const note = "  Original\n  evidence  ";
  writeFileSync(service.stateFile, JSON.stringify({ version: 2, sessions: { "session-1": {
    active: "matt", updatedAt: "2026-01-01T00:00:00.000Z",
    events: [{ at: "2026-01-01T00:00:00.000Z", bundle: "matt", stage: "matt:grill", type: "evidence", note }]
  } } }));
  await service.select("session-1", ["pstack"]);
  assert.equal((await service.status("session-1")).history[0].note, note);
  assert.equal(JSON.parse(readFileSync(service.stateFile, "utf8")).sessions["session-1"].events[0].note, note);
});

test("new system-created history follows the Pathway language", async (t) => {
  const { service } = host(t);
  service.setLanguagePreferences({ systemLanguage: "id", deckLanguage: "auto" });
  const selected = await service.select("session-1", ["matt"]);
  assert.match(selected.history.at(-1).note, /^Memulai /);
  const switched = await service.select("session-1", ["pstack"]);
  assert.match(switched.history.at(-1).note, /^Beralih dari /);
});

test("skip approval asks in the selected Pathway language", async (t) => {
  const { service, pre } = host(t);
  service.setLanguagePreferences({ systemLanguage: "id", deckLanguage: "auto" });
  const selected = await service.select("session-1", ["matt"]);
  const decision = await pre(skip(selected.progress.currentStage.key, "call-id"));
  assert.equal(decision.kind, "ask");
  assert.match(decision.displayReason.en, /^Lewati /);
  assert.match(decision.displayReason.en, /persetujuan/i);
  assert.match(decision.displayReason.en, /Already covered in the project brief/);
});

test("blocked and stale active stages can restart with a new attempt and an unchanged clock", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-26T12:00:00.000Z") });
  const { service, decide } = host(t);
  const selected = await service.select("session-1", ["addy"]);
  const first = selected.progress.currentStage.key;
  const blocked = await service.checkpoint("session-1", first, "blocked", "Waiting on feedback");
  const running = await decide(blocked, "start");
  assert.equal(running.progress.currentStage.attempt, 2);
  const done = await decide(running, "confirm-complete", { note: "Feedback received" });
  const second = done.progress.currentStage.key;
  const next = await decide(done, "start");
  await decide(next, "confirm-complete", { note: "Plan reviewed" });
  await service.checkpoint("session-1", first, "running");
  const stale = await service.checkpoint("session-1", first, "done", "Revisited feedback");
  assert.equal(stale.progress.currentStage.key, second);
  assert.equal(stale.progress.currentStage.stale, true);
  const retried = await decide(stale, "start");
  assert.equal(retried.progress.currentStage.key, second);
  assert.equal(retried.progress.currentStage.attempt, 2);
  assert.equal(retried.progress.currentStage.stale, false);
  assert.ok(Date.parse(retried.updatedAt) > Date.parse(stale.updatedAt));
});

test("native skip settles only the approved or denied tool call", async (t) => {
  const { service, decide, pre, post, tool } = host(t);
  const selected = await service.select("session-1", ["emil"]);
  const stage = selected.progress.currentStage.key;
  const future = skip(selected.route.stages[1].key, "call-future");
  assert.equal((await pre(future)).kind, "deny");
  assert.equal((await pre(skip(stage, undefined))).kind, "deny");
  const denied = skip(stage, "call-denied");
  assert.equal((await pre(denied)).kind, "ask");
  const pending = await service.status("session-1");
  assert.equal(pending.pendingApproval.callId, denied.callId);
  await assert.rejects(decide(pending, "start"), /pending skip approval/);
  const unrelated = skip(stage, "call-other");
  assert.equal((await pre(unrelated)).kind, "deny");
  await assert.rejects(tool.execute(unrelated.arguments, unrelated), /approval for this tool call/);
  await post(unrelated, { isError: true });
  const reusedId = skip(stage, denied.callId);
  assert.equal((await pre(reusedId)).kind, "deny");
  await assert.rejects(tool.execute(reusedId.arguments, reusedId), /approval for this tool call/);
  await post(reusedId, { isError: true });
  const wrongStage = skip(future.arguments.stage, denied.callId);
  await post(wrongStage, { isError: true });
  const wrongSession = skip(stage, denied.callId, "session-2");
  await post(wrongSession, { isError: true });
  assert.equal((await service.status("session-1")).pendingApproval.callId, denied.callId);

  await post(denied, { isError: true });
  const afterDenial = await service.status("session-1");
  assert.equal(afterDenial.pendingApproval, null);
  assert.equal(afterDenial.history.at(-1).outcome, "denied");
  assert.equal(afterDenial.progress.currentStage.key, stage);
  const approved = skip(stage, "call-approved");
  assert.equal((await pre(approved)).kind, "ask");
  await post(denied, { isError: true });
  await tool.execute(approved.arguments, approved);
  const afterApproval = await service.status("session-1");
  assert.equal(afterApproval.pendingApproval, null);
  assert.equal(afterApproval.progress.stages[0].state, "skipped");
  assert.deepEqual(afterApproval.history.filter((event) => event.type === "approval").map((event) => event.outcome), [
    "requested", "denied", "requested", "approved"
  ]);
  assert.equal((await pre(skip(stage, "call-old-stage"))).kind, "deny");
  await assert.rejects(tool.execute(approved.arguments, approved), /approval for this tool call/);
});

test("a persisted skip request survives normalization but cannot settle after host restart", async (t) => {
  const { service, pre } = host(t);
  const selected = await service.select("session-1", ["addy"]);
  const exec = skip(selected.progress.currentStage.key, "call-before-restart");
  assert.equal((await pre(exec)).kind, "ask");

  const restarted = host(t);
  restarted.service.stateFile = service.stateFile;
  assert.equal(restarted.service.read().sessions["session-1"].pending.callId, exec.callId);
  await assert.rejects(restarted.tool.execute(exec.arguments, exec), /approval for this tool call/);
  const current = await restarted.service.status("session-1");
  assert.equal(current.pendingApproval, null);
  const running = await restarted.decide(current, "start");
  assert.equal(running.progress.currentStage.state, "running");
});

test("switching workflows invalidates pending approval and the old revision", async (t) => {
  const { service, decide, pre, post, tool } = host(t);
  const selected = await service.select("session-1", ["addy"]);
  const exec = skip(selected.progress.currentStage.key, "call-switch");
  assert.equal((await pre(exec)).kind, "ask");
  await service.select("session-1", ["pstack"]);
  await assert.rejects(decide(selected, "start"), /Workflow changed/);
  await assert.rejects(tool.execute(exec.arguments, exec), /approval for this tool call/);
  await post(exec, { isError: true });
  const switched = await service.status("session-1");
  assert.equal(switched.pendingApproval, null);
  assert.deepEqual(switched.history.filter((event) => event.type === "approval").map((event) => event.outcome), ["requested"]);
});

test("language settings persist without changing workflow history", async (t) => {
  const { service, invocations } = host(t);
  assert.equal(typeof service.getLanguageState, "function");
  assert.equal(typeof service.setLanguagePreferences, "function");
  assert.equal(typeof service.syncDshLocale, "function");
  const languageMethods = invocations
    .map(({ method }) => method)
    .filter((method) => ["getLanguageState", "setLanguagePreferences", "syncDshLocale"].includes(method));
  assert.deepEqual(languageMethods, [
    "getLanguageState",
    "setLanguagePreferences",
    "syncDshLocale"
  ]);
  await service.select("session-1", ["pstack"]);
  const status = await service.status("session-1");
  const history = status.history;
  assert.deepEqual(status.language, service.getLanguageState());

  assert.deepEqual(service.setLanguagePreferences({ systemLanguage: "id", deckLanguage: "fr" }), {
    preferences: { systemLanguage: "id", deckLanguage: "auto" },
    systemLanguage: "id",
    deckLanguage: "id"
  });
  assert.deepEqual(service.setLanguagePreferences({ systemLanguage: "auto", deckLanguage: "auto" }), {
    preferences: { systemLanguage: "auto", deckLanguage: "auto" },
    systemLanguage: "auto",
    deckLanguage: "auto"
  });
  const preferencesBeforeSync = readFileSync(service.languagePreferencesFile, "utf8");
  const synced = service.syncDshLocale("ja-JP");
  assert.equal(synced.systemLanguage, "jp");
  assert.equal(synced.deckLanguage, "jp");
  assert.equal(readFileSync(service.languagePreferencesFile, "utf8"), preferencesBeforeSync);
  assert.deepEqual((await service.status("session-1")).history, history);
  assert.throws(() => service.setLanguagePreferences({ systemLanguage: "de", deckLanguage: "auto" }), /unsupported/);
  assert.equal(readFileSync(service.languagePreferencesFile, "utf8"), preferencesBeforeSync);
});

test("a second host observes a language change without restarting", (t) => {
  const first = host(t).service;
  const second = host(t).service;
  second.languagePreferencesFile = first.languagePreferencesFile;
  first.setLanguagePreferences({ systemLanguage: "id", deckLanguage: "auto" });
  assert.equal(second.getLanguageState().preferences.systemLanguage, "id");
});

test("AUTO resolves the configured DSH locale before a client connects", (t) => {
  const service = host(t).service;
  const originalGet = service.ctx.get;
  service.ctx.get = (name) => name === "settings"
    ? { describe: () => [{ ns: "locale", value: { preference: "id-ID" } }] }
    : originalGet(name);
  assert.equal(service.getLanguageState().systemLanguage, "id");
});

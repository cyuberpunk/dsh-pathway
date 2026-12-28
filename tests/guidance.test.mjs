import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import {
  ACTIVE_CREATORS,
  CREATOR_IDS,
  buildPathway,
  buildPresetPersona,
  normalizeCreatorIds,
  renderPathwayPrompt
} from "../pathway-data.mjs";
import {
  SkipApprovalRequired,
  beginSkipRequest,
  checkpointStage,
  deriveBundle,
  emptySession,
  normalizeSession,
  readStore,
  recordBlockedAttempt,
  resolveSkip,
  selectBundle,
  switchNote,
  writeStore
} from "../pathway-guidance.mjs";

const root = new URL("..", import.meta.url).pathname;
const valid = new Set(CREATOR_IDS);
const at = (minute) => `2026-12-24T10:${String(minute).padStart(2, "0")}:00.000Z`;

function start(bundle = "addy", now = at(0)) {
  const session = selectBundle(emptySession(), bundle, { now, note: `Started ${bundle} at stage 1` });
  return { session, route: buildPathway([bundle]) };
}

test("one bundle per session: multi-select is rejected and every route belongs to one creator", () => {
  assert.deepEqual(normalizeCreatorIds(["matt"]), ["matt"]);
  assert.deepEqual(normalizeCreatorIds([]), []);
  assert.throws(() => normalizeCreatorIds(["matt", "emil"]), /one bundle at a time/);
  assert.throws(() => normalizeCreatorIds(["nobody"]), /unknown creator/);
  for (const creator of ACTIVE_CREATORS) {
    const route = buildPathway([creator.id]);
    assert.equal(route.id, creator.id);
    assert.equal(route.blend, false);
    assert.ok(route.stages.every((stage) => stage.owner === creator.id));
  }
  assert.match(buildPresetPersona("emil"), /one bundle at a time/);
  assert.doesNotMatch(buildPresetPersona("emil"), /blend/);
});

test("a stage starts, needs evidence to finish, then unlocks the next stage", () => {
  const { session, route } = start();
  assert.equal(deriveBundle(route, session.events).currentStage.key, "addy:define");
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  assert.equal(deriveBundle(route, running.events).currentStage.state, "running");
  assert.throws(() => checkpointStage(running, route, "addy:define", "done", "", { now: at(2) }), /requires a short note/);
  const done = checkpointStage(running, route, "addy:define", "done", "problem note + 3 user reports", { now: at(2) });
  const derived = deriveBundle(route, done.events);
  assert.equal(derived.stages[0].state, "done");
  assert.equal(derived.stages[0].note, "problem note + 3 user reports");
  assert.equal(derived.currentStage.key, "addy:plan");
  assert.equal(derived.currentStage.state, "pending");
  assert.equal(derived.counts.resolved, 1);
  assert.equal(derived.counts.total, route.stages.length);
  assert.equal(derived.status, "progress");
});

test("later stages cannot be recorded or started before the active stage is done", () => {
  const { session, route } = start();
  assert.throws(() => checkpointStage(session, route, "addy:build", "running", "", { now: at(1) }), /is locked until/);
  assert.throws(() => checkpointStage(session, route, "addy:build", "done", "skipped ahead", { now: at(1) }), /is locked until/);
  assert.throws(() => checkpointStage(session, route, "addy:define", "done", "never started", { now: at(1) }), /Start "Define the problem" first/);
});

test("switching bundles keeps each bundle's progress and resumes it when switched back", () => {
  const { session, route } = start("addy", at(0));
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  const done = checkpointStage(running, route, "addy:define", "done", "problem written", { now: at(2) });
  const emil = buildPathway(["emil"]);
  const switched = selectBundle(done, "emil", { now: at(3), note: "Switched Addy → Emil" });
  assert.equal(switched.active, "emil");
  assert.equal(deriveBundle(emil, switched.events).currentStage.key, "emil:research");
  const emilDone = checkpointStage(switched, emil, "emil:research", "running", "", { now: at(4) });
  const back = selectBundle(emilDone, "addy", { now: at(5), note: "Switched Emil → Addy" });
  const addyDerived = deriveBundle(route, back.events);
  assert.equal(addyDerived.currentStage.key, "addy:plan");
  assert.equal(addyDerived.stages[0].state, "done");
  assert.equal(deriveBundle(emil, back.events).currentStage.state, "running");
  assert.deepEqual(back.events.filter((event) => event.type === "switch").map((event) => [event.from, event.bundle]), [[null, "addy"], ["addy", "emil"], ["emil", "addy"]]);
  assert.match(switchNote("addy", "emil", addyDerived, deriveBundle(emil, emilDone.events), "Emil"), /resumed/);
});

test("skipping needs approval: requested, declined stays on stage, approved advances and is recorded", () => {
  const { session, route } = start("addy", at(0));
  assert.throws(() => checkpointStage(session, route, "addy:plan", "skipped", "quick fix", { now: at(1), approvedSkip: true }), /Only the active stage|is locked/);
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  assert.throws(() => checkpointStage(running, route, "addy:define", "skipped", "hotfix", { now: at(2) }), SkipApprovalRequired);
  const requested = beginSkipRequest(running, route, "addy:define", "one-line config fix", { now: at(3) });
  assert.equal(requested.pending.stage, "addy:define");
  assert.equal(requested.events.at(-1).type, "approval");
  assert.equal(requested.events.at(-1).outcome, "requested");
  const denied = resolveSkip(requested, route, "addy:define", false, { now: at(4) });
  assert.equal(denied.pending, null);
  assert.equal(denied.events.at(-1).outcome, "denied");
  assert.equal(deriveBundle(route, denied.events).currentStage.key, "addy:define");
  const again = beginSkipRequest(denied, route, "addy:define", "", { now: at(5) });
  assert.equal(again.pending.reason, "");
  const approved = resolveSkip(again, route, "addy:define", true, { now: at(6) });
  assert.equal(approved.pending, null);
  assert.deepEqual(approved.events.slice(-2).map((event) => [event.type, event.outcome ?? ""]), [["approval", "approved"], ["skip", ""]]);
  const derived = deriveBundle(route, approved.events);
  assert.equal(derived.stages[0].state, "skipped");
  assert.equal(derived.counts.resolved, 1);
  assert.equal(derived.currentStage.key, "addy:plan");
});

test("blocked attempts are linked to the active stage and do not advance it", () => {
  const { session, route } = start("addy", at(0));
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  const blocked = recordBlockedAttempt(running, route, "addy:define", { tool: "skill", targetStage: "addy:verify", targetTitle: "Prove it in a real browser", targetSkill: "addy-browser-testing-with-devtools" }, { now: at(2) });
  const event = blocked.events.at(-1);
  assert.equal(event.type, "blocked");
  assert.equal(event.stage, "addy:define");
  assert.equal(event.targetStage, "addy:verify");
  assert.match(event.note, /before "Define the problem" was finished/);
  const derived = deriveBundle(route, blocked.events);
  assert.equal(derived.currentStage.key, "addy:define");
  assert.equal(derived.stages.find((stage) => stage.key === "addy:define").blocked.targetSkill, "addy-browser-testing-with-devtools");
  const reloaded = normalizeSession(JSON.parse(JSON.stringify(blocked)), valid);
  assert.equal(deriveBundle(route, reloaded.events).stages[0].blocked.targetTitle, "Prove it in a real browser");
  assert.equal(reloaded.events.at(-1).tool, "skill");
});

test("repeated blocked attempts keep real evidence and the latest block in the prompt", () => {
  const { session, route } = start("addy", at(0));
  const running = checkpointStage(session, route, "addy:define", "running", "problem note + 3 user reports", { now: at(1) });
  const first = recordBlockedAttempt(running, route, "addy:define", { tool: "pathway", targetStage: "addy:plan", targetTitle: "Plan the work" }, { now: at(2) });
  const second = recordBlockedAttempt(first, route, "addy:define", { tool: "skill", targetStage: "addy:verify", targetTitle: "Prove it in a real browser", targetSkill: "addy-browser-testing-with-devtools" }, { now: at(3) });
  const derived = deriveBundle(route, second.events);
  assert.equal(derived.currentStage.key, "addy:define");
  assert.equal(derived.currentStage.state, "blocked");
  assert.equal(derived.currentStage.evidence, "problem note + 3 user reports");
  assert.equal(derived.currentStage.blocked.targetStage, "addy:verify");
  const prompt = renderPathwayPrompt({ route, history: second.events });
  assert.match(prompt, /Evidence so far: problem note \+ 3 user reports\./);
  assert.match(prompt, /Blocked attempt: Agent tried to start Prove it in a real browser/);
  assert.match(prompt, /before "Define the problem" was finished/);
});

test("prompt changes for active, pending approval, evidence, blocked and approved skip states", () => {
  const { session, route } = start("pstack", at(0));
  const active = renderPathwayPrompt({ route, history: session.events, pstack: { playbook: null } });
  assert.match(active, /Active stage: 1\. Figure it out \[pstack:figure\] \(ready\)\./);
  assert.match(active, /Evidence so far: none recorded\./);
  assert.doesNotMatch(active, /Pending approval:/);
  assert.match(active, /2\. Model and design \[pstack:design\] · .* · pending:/);
  const running = checkpointStage(session, route, "pstack:figure", "running", "repo trace shows native guard bypass", { now: at(1) });
  const evidencePrompt = renderPathwayPrompt({ route, history: running.events, pstack: { playbook: null } });
  assert.match(evidencePrompt, /Active stage: 1\. Figure it out \[pstack:figure\] \(in progress\)\./);
  assert.match(evidencePrompt, /Evidence so far: repo trace shows native guard bypass\./);
  const pending = beginSkipRequest(running, route, "pstack:figure", "skip to reproduce faster", { now: at(2) });
  const pendingPrompt = renderPathwayPrompt({ route, history: pending.events, pendingApproval: pending.pending, pstack: { playbook: null } });
  assert.match(pendingPrompt, /Pending approval: the user is deciding whether to skip 1\. Figure it out\. Wait for their decision; do not advance or start work on later stages\./);
  const denied = resolveSkip(pending, route, "pstack:figure", false, { now: at(3) });
  const deniedPrompt = renderPathwayPrompt({ route, history: denied.events, pendingApproval: denied.pending, pstack: { playbook: null } });
  assert.doesNotMatch(deniedPrompt, /Pending approval:/);
  assert.match(deniedPrompt, /Evidence so far: repo trace shows native guard bypass\./);
  const approved = resolveSkip(pending, route, "pstack:figure", true, { now: at(4) });
  const skipPrompt = renderPathwayPrompt({ route, history: approved.events, pendingApproval: approved.pending, pstack: { playbook: null } });
  assert.match(skipPrompt, /1\. Figure it out \[pstack:figure\] · Discover · skipped:/);
  assert.match(skipPrompt, /Active stage: 2\. Model and design \[pstack:design\] \(ready\)\./);
  assert.match(skipPrompt, /Evidence so far: none recorded\./);
  const blocked = recordBlockedAttempt(approved, route, "pstack:design", { tool: "skill", targetStage: "pstack:build", targetTitle: "Build with discipline", targetSkill: "pstack-principle-build-the-lever" }, { now: at(5) });
  const blockedPrompt = renderPathwayPrompt({ route, history: blocked.events, pstack: { playbook: null } });
  assert.match(blockedPrompt, /Active stage: 2\. Model and design \[pstack:design\] \(blocked\)\./);
  assert.match(blockedPrompt, /Blocked attempt: Agent tried to start Build with discipline \(pstack-principle-build-the-lever\) with skill/);
  assert.match(blockedPrompt, /3\. Plan verifiable units \[pstack:plan\] · Plan · pending:/);
});

test("reopening an upstream stage marks later done evidence stale until it is checked again", () => {
  const { session, route } = start("addy", at(0));
  const s1 = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  const d1 = checkpointStage(s1, route, "addy:define", "done", "problem note + 3 user reports", { now: at(2) });
  const s2 = checkpointStage(d1, route, "addy:plan", "running", "", { now: at(3) });
  const d2 = checkpointStage(s2, route, "addy:plan", "done", "spec.md approved · 4 slices planned", { now: at(4) });
  const reopened = checkpointStage(d2, route, "addy:define", "running", "", { now: at(5) });
  let derived = deriveBundle(route, reopened.events);
  assert.equal(derived.currentStage.key, "addy:define");
  assert.equal(derived.stages[1].stale, true);
  assert.equal(derived.status, "stale");
  const redone = checkpointStage(reopened, route, "addy:define", "done", "problem note revised after user interview", { now: at(6) });
  derived = deriveBundle(route, redone.events);
  assert.equal(derived.currentStage.key, "addy:plan");
  assert.equal(derived.currentStage.stale, true);
  assert.match(renderPathwayPrompt({ route, selected: ["addy"], history: redone.events }), /needs recheck/);
  const recheckStart = checkpointStage(redone, route, "addy:plan", "running", "", { now: at(7) });
  const recheckDone = checkpointStage(recheckStart, route, "addy:plan", "done", "spec.md re-approved against revised problem", { now: at(8) });
  derived = deriveBundle(route, recheckDone.events);
  assert.equal(derived.stages[1].stale, false);
  assert.equal(derived.counts.stale, 0);
  assert.equal(derived.stages[1].attempt, 2);
});

test("store keeps every bundle's history in one file and both bundles derive from it", () => {
  const dir = mkdtempSync(join(tmpdir(), "dsh-pathway-test-"));
  try {
    const file = join(dir, "state.json");
    const store = readStore(file, valid);
    const { session, route } = start("matt", at(0));
    const running = checkpointStage(session, route, "matt:grill", "running", "", { now: at(1) });
    const switched = selectBundle(running, "superpowers", { now: at(2), note: "Switched Matt → Superpowers" });
    store.sessions["session-1"] = switched;
    writeStore(file, store);
    const loaded = readStore(file, valid);
    const restored = normalizeSession(loaded.sessions["session-1"], valid);
    assert.equal(restored.active, "superpowers");
    assert.deepEqual(restored.events.map((event) => event.type), ["switch", "start", "switch"]);
    assert.equal(deriveBundle(buildPathway(["matt"]), restored.events).currentStage.state, "running");
    assert.equal(deriveBundle(buildPathway(["superpowers"]), restored.events).currentStage.key, "superpowers:brainstorm");
    const prompt = renderPathwayPrompt({ route: buildPathway(["superpowers"]), bundles: { superpowers: deriveBundle(buildPathway(["superpowers"]), restored.events) }, selected: ["superpowers"], source: "session" });
    assert.match(prompt, /Superpowers/);
    assert.match(prompt, /Brainstorm the design/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("language prompt keeps work prose selective and protocol identifiers intact", () => {
  const route = buildPathway(["pstack"]);
  const prompt = renderPathwayPrompt({ route, history: [], pstack: { playbook: null } }, {
    preferences: { systemLanguage: "id", deckLanguage: "jp" },
    systemLanguage: "id",
    deckLanguage: "jp"
  });
  assert.match(prompt, /System language: id/);
  assert.match(prompt, /Deck language: jp/);
  assert.match(prompt, /pstack:design/);
  assert.match(prompt, /pstack-principle-model-the-domain/);
  assert.match(prompt, /Preserve technical terms/);

  const automaticPrompt = renderPathwayPrompt({ route, history: [], pstack: { playbook: null } }, {
    preferences: { systemLanguage: "auto", deckLanguage: "auto" },
    systemLanguage: "auto",
    deckLanguage: "auto"
  });
  assert.match(automaticPrompt, /follow the user's language in the current work context/);
  assert.match(automaticPrompt, /use the resolved system language/);
});

test("built client mounts and carries the single-select guidance surfaces", () => {
  const source = readFileSync(join(root, "dist", "client.js"), "utf8");
  let definition;
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load(value) { definition = value; } } }, document: {} });
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(definition?.id, manifest.name);
  const react = { createElement() {}, Fragment: {} };
  const exports = definition.factory((id) => (id === "react" ? react : { createPortal() {} }));
  assert.equal(typeof exports.apply, "function");
  for (const text of ["Choose one workflow", "Approval needed", "Open signals", "Proof ledger", "Field guide", "OFF THE ROUTE", "All types"]) {
    assert.ok(source.includes(text), `client carries "${text}"`);
  }
  assert.ok(!source.includes("blend five creator workflows"));
});

test("blocked-stage handoff appends to the deck session and focuses only an applied draft", async () => {
  const source = readFileSync(join(root, "dist", "client.js"), "utf8");
  let definition;
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load(value) { definition = value; } } } });
  const client = definition.factory(() => ({}));
  const deckEntries = new Map();
  const binding = { sessionId: "deck-session" };
  let outcome = "applied";
  let draft = "Existing draft";
  let focused = 0;
  const input = {
    requestDraftInitialization(target, { prompt, whenDraftExists }) {
      assert.equal(target, binding);
      assert.equal(whenDraftExists, "append");
      if (outcome === "applied") draft += `\n\n${prompt}`;
      return outcome;
    },
    for(scope) {
      assert.equal(scope, sessionScope);
      return { focus() { focused++; } };
    }
  };
  const sessionScope = { get: (key) => key === "conversation" ? { input } : undefined };
  const sessions = {
    binding: (id) => id === binding.sessionId ? binding : undefined,
    scope: (id) => id === binding.sessionId ? sessionScope : undefined
  };
  await client.apply({
    remote: { $mount: async () => () => {} },
    slots: {
      inject(_name, register) { register(); },
      register(entry) { if (entry.name === "sidebar.right.pane.tab") deckEntries.set(entry.key, entry); }
    },
    inject(keys, register) { if (keys[0] === "sessions") register({ sessions }); },
    effect() {}
  });
  const deck = deckEntries.get("pathway-deck-emil");
  const { appendDraft } = deck.inject(binding.sessionId);
  const message = "Continue at Stress. Verify the narrow layout and record evidence.";
  assert.equal(appendDraft(message), "drafted");
  assert.equal(draft, `Existing draft\n\n${message}`);
  outcome = "blocked";
  assert.equal(appendDraft("Cannot be added"), "unavailable");
  assert.equal(deck.inject("missing-session").appendDraft(message), "unavailable");
  assert.equal(draft, `Existing draft\n\n${message}`);
  assert.equal(focused, 1);
});

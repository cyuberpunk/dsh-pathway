import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { MATT_FIELD_GUIDE } from "../pathway-data.mjs";

const root = new URL("..", import.meta.url).pathname;
const source = readFileSync(join(root, "dist", "client.js"), "utf8");

function loadClientModel() {
  let definition;
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { definition = value; } } },
    document: {}
  });
  const exports = definition.factory((id) => id === "react" ? {} : { createPortal() {} });
  return (snapshot) => JSON.parse(JSON.stringify(exports.__model.buildMattDeck(snapshot)));
}

const buildMattDeck = loadClientModel();
const view = (id, state, extra = {}) => ({ key: `matt:${id}`, id, state, note: "", attempt: 0, stale: false, ...extra });
const snapshot = (stages = [], selected = ["matt"]) => ({ selected, progress: { stages } });
const ids = ["grill", "spec", "tickets", "implement", "review", "retro"];

test("no Matt deck unless Matt is selected", () => {
  assert.equal(buildMattDeck(null), null);
  assert.equal(buildMattDeck(undefined), null);
  assert.equal(buildMattDeck({ selected: ["addy"], progress: { stages: [] } }), null);
  assert.equal(buildMattDeck({ selected: ["pstack"], progress: { stages: [] } }), null);
  assert.ok(buildMattDeck(snapshot()));
});

test("ready main flow names the six commands and highlights the first step", () => {
  const model = buildMattDeck(snapshot());

  assert.equal(model.creator.id, "matt");
  assert.equal(model.creator.name, "Matt Pocock");
  assert.equal(model.creator.initials, "MP");
  assert.equal(model.creator.kind, "Skill chain");
  assert.equal(model.creator.tagline, "Small, composable skills. Each output feeds the next.");
  assert.equal(model.state, "ready");
  assert.equal(model.kicker, "Main flow · Idea → Ship");
  assert.equal(model.badge, "Ready");
  assert.equal(model.heading, "Start with the rough idea.");
  assert.equal(model.detail, "Six small commands. Each hands the next a sharper artifact, from a recorded decision to a reviewed change.");
  assert.equal(model.signal, "Next · /grill-with-docs");
  assert.equal(model.signalKind, "ready");
  assert.equal(model.countLabel, "0 / 6 done");
  assert.equal(model.activeKey, "matt:grill");
  assert.equal(model.loop, null);

  assert.deepEqual(model.stages.map((stage) => stage.command), [
    "/grill-with-docs", "/to-spec", "/to-tickets", "/implement", "/code-review", "/retro"
  ]);
  assert.deepEqual(model.stages.map((stage) => stage.tone), ["plan", "plan", "plan", "build", "test", "maintain"]);
  assert.deepEqual(model.stages.map((stage) => stage.label), ["Plan", "Plan", "Plan", "Build", "Test", "Maintain"]);
  assert.deepEqual(model.stages.map((stage) => stage.index), [1, 2, 3, 4, 5, 6]);

  const first = model.stages[0];
  assert.equal(first.state, "ready");
  assert.equal(first.statusText, "Start here");
  assert.equal(first.isNext, true);
  assert.equal(first.title, "Idea → Decisions");
  assert.equal(first.summary, "Get interviewed. Record the decisions while they are fresh.");
  assert.ok(first.detail.length > 20);
  assert.ok(first.directive.length > 20);
  assert.equal(first.input, "A rough idea and the existing codebase");
  assert.equal(first.output, "Recorded decisions and explicit open questions");
  assert.equal(first.pairs, "/grill-me · interview without writing docs");
  assert.equal(first.doneWhen, "The real problem, constraints, and settled decisions are recorded in shared docs, and open questions are explicit.");

  for (const stage of model.stages.slice(1)) {
    assert.equal(stage.state, "upcoming");
    assert.equal(stage.statusText, "Pending");
    assert.equal(stage.isNext, false);
  }
  assert.deepEqual(model.progress, {
    total: 6,
    done: 0,
    percent: 0,
    segments: [
      { key: "matt:grill", id: "grill", tone: "plan", state: "next" },
      { key: "matt:spec", id: "spec", tone: "plan", state: "upcoming" },
      { key: "matt:tickets", id: "tickets", tone: "plan", state: "upcoming" },
      { key: "matt:implement", id: "implement", tone: "build", state: "upcoming" },
      { key: "matt:review", id: "review", tone: "test", state: "upcoming" },
      { key: "matt:retro", id: "retro", tone: "maintain", state: "upcoming" }
    ]
  });
});

test("running flow shows the active step, attempt count, and the next handoff", () => {
  const model = buildMattDeck(snapshot([
    view("grill", "done", { attempt: 1, note: "Decisions recorded." }),
    view("spec", "running", { attempt:2, note: "Drafting acceptance criteria." })
  ]));

  assert.equal(model.state, "running");
  assert.equal(model.kicker, "Main flow · In progress");
  assert.equal(model.badge, "In progress");
  assert.equal(model.heading, "Writing the spec from the decisions.");
  assert.equal(model.detail, "Step 2 of 6 · /to-spec is turning the agreed decisions into a written spec with acceptance criteria.");
  assert.equal(model.signal, "Running · /to-spec");
  assert.equal(model.signalKind, "run");
  assert.equal(model.countLabel, "1 / 6 done");
  assert.equal(model.activeKey, "matt:spec");
  assert.equal(model.progress.percent, 17);
  assert.deepEqual(model.progress.segments.map((segment) => segment.state), ["done", "active", "next", "upcoming", "upcoming", "upcoming"]);

  assert.deepEqual(model.stages.map((stage) => stage.state), ["done", "active", "upcoming", "upcoming", "upcoming", "upcoming"]);
  assert.deepEqual(model.stages.map((stage) => stage.statusText), ["Done", "Running", "Up next", "Pending", "Pending", "Pending"]);
  const active = model.stages[1];
  assert.equal(active.meta, "Drafting acceptance criteria.");
  assert.equal(active.attempt, 2);
  assert.equal(active.attemptLabel, "ATTEMPT 2");
  assert.equal(active.retrying, true);
  assert.ok(active.detail.length > 20);
  assert.ok(active.directive.length > 20);
  assert.equal(model.stages[2].isNext, true);
});

test("running copy covers every main flow step", () => {
  for (let index = 0; index < ids.length; index += 1) {
    const stages = ids.map((id, position) => view(
      id,
      position < index ? "done" : position === index ? "running" : "pending",
      { attempt: position <= index ? 1 : 0 }
    ));
    const model = buildMattDeck(snapshot(stages));
    assert.equal(model.state, "running");
    assert.equal(model.signal, `Running · ${model.stages[index].command}`);
    assert.match(model.detail, new RegExp(`^Step ${index + 1} of 6 · `));
    assert.notEqual(model.heading, "Working through the chain.");
  }
});

test("blocked flow reports the blocker on the active step", () => {
  const model = buildMattDeck(snapshot([
    view("grill", "done", { attempt: 1 }),
    view("spec", "blocked", { attempt: 1, note: "Needs a decision on storage." })
  ]));

  assert.equal(model.state, "blocked");
  assert.equal(model.kicker, "Main flow · Blocked");
  assert.equal(model.badge, "Blocked");
  assert.equal(model.heading, "Blocked at /to-spec.");
  assert.equal(model.detail, "Step 2 of 6 · /to-spec reported a blocker. Clear it, then retry the step.");
  assert.equal(model.signal, "Blocked · /to-spec");
  assert.equal(model.signalKind, "blocked");
  assert.equal(model.activeKey, "matt:spec");
  assert.equal(model.stages[1].state, "blocked");
  assert.equal(model.stages[1].statusText, "Blocked");
  assert.equal(model.stages[1].meta, "Needs a decision on storage.");
  assert.equal(model.progress.done, 1);
  assert.deepEqual(model.progress.segments.map((segment) => segment.state), ["done", "blocked", "upcoming", "upcoming", "upcoming", "upcoming"]);
});

test("stale flow asks for a recheck and does not count stale work as done", () => {
  const model = buildMattDeck(snapshot([
    view("grill", "done", { attempt: 1, stale: true, note: "Decisions changed after review." }),
    view("spec", "done", { attempt: 1 })
  ]));

  assert.equal(model.state, "stale");
  assert.equal(model.kicker, "Main flow · Needs recheck");
  assert.equal(model.badge, "Recheck needed");
  assert.equal(model.heading, "One step needs a recheck.");
  assert.equal(model.detail, "Step 1 of 6 · /grill-with-docs was marked stale. Rerun it before the chain moves on.");
  assert.equal(model.signal, "Recheck · /grill-with-docs");
  assert.equal(model.signalKind, "stale");
  assert.equal(model.activeKey, "matt:grill");
  assert.equal(model.stages[0].state, "stale");
  assert.equal(model.stages[0].statusText, "Recheck");
  assert.equal(model.stages[0].stale, true);
  assert.equal(model.stages[1].state, "done");
  assert.equal(model.countLabel, "1 / 6 done");
  assert.equal(model.progress.done, 1);
  assert.equal(model.progress.percent, 17);
  assert.deepEqual(model.progress.segments.map((segment) => segment.state), ["stale", "done", "upcoming", "upcoming", "upcoming", "upcoming"]);
});

test("completed flow closes the loop with the retro aside", () => {
  const stages = ids.map((id, index) => view(id, "done", { attempt: 1, note: `Done ${index + 1}.` }));
  const model = buildMattDeck(snapshot(stages));

  assert.equal(model.state, "complete");
  assert.equal(model.kicker, "Main flow · Complete");
  assert.equal(model.badge, "Complete");
  assert.equal(model.heading, "Reviewed, then sharpened.");
  assert.equal(model.detail, "All six handoffs are reported done. Review the notes below for the standards check and the retro improvements.");
  assert.equal(model.signal, "Loop closed");
  assert.equal(model.signalKind, "done");
  assert.equal(model.countLabel, "6 / 6 done");
  assert.equal(model.progress.done, 6);
  assert.equal(model.progress.percent, 100);
  assert.equal(model.activeKey, null);
  assert.ok(model.progress.segments.every((segment) => segment.state === "done"));
  assert.ok(model.stages.every((stage) => stage.state === "done" && stage.statusText === "Done"));
  assert.deepEqual(model.loop, {
    kicker: "Retro · The loop closes",
    title: "The next session starts sharper.",
    body: "Retro closes the loop: it turns what slowed this run into concrete repo improvements for the next session.",
    tags: ["6 / 6 reported", "agent-reported notes"]
  });
});

test("field guide groups branches by flow and keeps the anytime commands", () => {
  const model = buildMattDeck(snapshot());
  const guide = model.fieldGuide;

  assert.equal(guide.kicker, "Field guide · Branch in");
  assert.equal(guide.badge, "Optional");
  assert.equal(guide.heading, "Off the spine, on purpose.");
  assert.equal(guide.signal, "Branch in · Rejoin");
  assert.equal(guide.signalKind, "guide");
  assert.equal(guide.countLabel, "6 branches");
  assert.equal(guide.footer, "Composable, not ceremonial. Branch in when the situation calls for it; the main flow stays intact.");
  assert.deepEqual(guide.groups.map((group) => group.flow), ["shaping", "engineering"]);
  assert.deepEqual(guide.groups.map((group) => group.name), ["Shaping", "Engineering"]);
  assert.deepEqual(guide.groups.map((group) => group.note), ["Explore an open question", "Keep the codebase healthy"]);
  assert.deepEqual(guide.groups.map((group) => group.branches.length), [3, 3]);
  assert.deepEqual(guide.groups[0].branches.map((branch) => branch.command), ["/wayfinder", "/prototype", "/research"]);
  assert.deepEqual(guide.groups[1].branches.map((branch) => branch.command), ["/diagnosing-bugs", "/improve-codebase-architecture", "/triage"]);
  assert.deepEqual(guide.anytime, ["/ask-matt", "/handoff", "/grill-me", "/wait-what"]);

  for (const group of guide.groups) {
    for (const branch of group.branches) {
      const raw = MATT_FIELD_GUIDE.branches.find((item) => item.command === branch.command);
      assert.ok(raw, `host fixture has ${branch.command}`);
      assert.equal(branch.flow, raw.flow);
      assert.equal(branch.kind, raw.flow);
      assert.equal(branch.when, raw.when);
      assert.equal(branch.returns, `→ ${raw.returns}`);
      assert.equal(branch.back, raw.back);
    }
  }
});

test("main flow model carries the same field guide used by the guide tab", () => {
  const model = buildMattDeck(snapshot());
  const guide = model.fieldGuide;
  assert.equal(model.stages.length, 6);
  assert.equal(guide.groups.length, 2);
  assert.deepEqual(guide.anytime, [...MATT_FIELD_GUIDE.anytime]);
});

test("built client serializes new Matt stage fields and the field guide", () => {
  assert.ok(source.includes('"mattFieldGuide"'));
  assert.ok(source.includes('"flow":"shaping"'));
  assert.ok(source.includes('"flow":"engineering"'));
  assert.ok(source.includes('"tone":"maintain"'));
  assert.ok(source.includes('"label":"Maintain"'));
  assert.ok(source.includes('"summary":"Get interviewed. Record the decisions while they are fresh."'));
  assert.ok(source.includes('"input":"A rough idea and the existing codebase"'));
  assert.ok(source.includes('"output":"Recorded decisions and explicit open questions"'));
  assert.ok(source.includes('"pairs":"/grill-me · interview without writing docs"'));
  assert.ok(source.includes("dsh-pathway-matt"));
  assert.ok(source.includes("Matt deck"));
  assert.ok(source.includes("Matt Pocock skill chain deck"));
  assert.ok(!source.includes("__PATHWAY_CLIENT_DATA__"));
});

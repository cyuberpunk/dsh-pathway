import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const root = new URL("..", import.meta.url).pathname;
const source = readFileSync(join(root, "dist", "client.js"), "utf8");

function loadClientModel() {
  let definition;
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { definition = value; } } },
    document: {}
  });
  const exports = definition.factory((id) => id === "react" ? {} : { createPortal() {} });
  return (snapshot) => JSON.parse(JSON.stringify(exports.__model.buildSuperpowersDeck(snapshot)));
}

const buildSuperpowersDeck = loadClientModel();

const ids = ["brainstorm", "plan", "worktree", "execute", "verify", "review", "finish"];
const phases = ["discover", "plan", "plan", "build", "verify", "review", "ship"];
const statusTexts = ["Done", "Running", "Blocked", "Recheck", "Skipped", "Start here", "Up next", "Pending"];
const segmentStates = ["done", "active", "blocked", "stale", "next", "upcoming"];

const view = (id, state, extra = {}) => ({ key: `superpowers:${id}`, id, state, note: "", attempt: 0, stale: false, ...extra });
const event = (seq, stage, state, note, extra = {}) => ({ seq, stage: `superpowers:${stage}`, state, note, at: "2026-12-24T01:00:00.000Z", attempt: 1, ...extra });
const snapshot = ({ stages = [], events = [], selected = ["superpowers"] } = {}) => ({
  selected,
  progress: { stages },
  run: { version: 2, events }
});

test("no Superpowers deck unless Superpowers is selected", () => {
  assert.equal(buildSuperpowersDeck(null), null);
  assert.equal(buildSuperpowersDeck(undefined), null);
  assert.equal(buildSuperpowersDeck({ selected: ["addy"], progress: { stages: [] } }), null);
  assert.equal(buildSuperpowersDeck({ selected: ["matt"], progress: { stages: [] } }), null);
  assert.equal(buildSuperpowersDeck({ selected: ["pstack"], progress: { stages: [] } }), null);
  assert.equal(buildSuperpowersDeck({ selected: [], progress: { stages: [] } }), null);
  assert.ok(buildSuperpowersDeck(snapshot()));
});

test("fresh snapshot starts ready on the seven-stage route", () => {
  const model = buildSuperpowersDeck(snapshot());

  assert.equal(model.creator.id, "superpowers");
  assert.equal(model.creator.name, "Superpowers");
  assert.equal(model.creator.initials, "SP");
  assert.equal(model.creator.kind, "Disciplined delivery");
  assert.equal(model.creator.tagline, "Brainstorm, plan, isolate, test-drive, review, finish.");
  assert.equal(model.status, "ready");
  assert.equal(model.kicker, "Route · Idea → Branch");
  assert.equal(model.badge, "Ready");
  assert.equal(model.heading, "Start with a rough idea.");
  assert.equal(model.signal, "Next · Brainstorm the design");
  assert.equal(model.countLabel, "0 / 7 done");
  assert.equal(typeof model.detail, "string");
  assert.notEqual(model.detail, "");
  assert.equal(typeof model.signalKind, "string");
  assert.equal(typeof model.footer, "string");
  assert.notEqual(model.footer, "");

  assert.deepEqual(model.stages.map((stage) => stage.id), ids);
  assert.deepEqual(model.stages.map((stage) => stage.phase), phases);
  assert.deepEqual(model.stages.map((stage) => stage.key), ids.map((id) => `superpowers:${id}`));
  assert.deepEqual(model.stages.map((stage) => stage.index), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(model.stages.map((stage) => stage.label), ["DISCOVER", "PLAN", "PLAN", "BUILD", "VERIFY", "REVIEW", "SHIP"]);

  assert.deepEqual(model.stages.map((stage) => stage.state), ["upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);
  assert.deepEqual(model.stages.map((stage) => stage.isNext), [true, false, false, false, false, false, false]);
  assert.equal(model.stages[0].statusText, "Start here");
  for (const stage of model.stages) {
    assert.ok(statusTexts.includes(stage.statusText), `documented statusText, got ${stage.statusText}`);
  }
  assert.deepEqual(model.stages.slice(1).map((stage) => stage.statusText), ["Pending", "Pending", "Pending", "Pending", "Pending", "Pending"]);

  assert.equal(model.segments.length, 7);
  assert.deepEqual(model.segments.map((segment) => segment.key), ids.map((id) => `superpowers:${id}`));
  assert.deepEqual(model.segments.map((segment) => segment.id), ids);
  assert.deepEqual(model.segments.map((segment) => segment.state), ["next", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);
});

test("recorded stage states follow the run, with attempt labels", () => {
  const model = buildSuperpowersDeck(snapshot({
    stages: [
      view("brainstorm", "done", { attempt: 1 }),
      view("plan", "done", { attempt: 1 }),
      view("worktree", "done", { attempt: 1 }),
      view("execute", "running", { attempt: 2 }),
      view("verify", "blocked", { attempt: 1, note: "Waiting on a failing test." })
    ]
  }));

  assert.deepEqual(model.stages.map((stage) => stage.state), ["done", "done", "done", "active", "blocked", "upcoming", "upcoming"]);
  assert.equal(model.stages[0].statusText, "Done");
  assert.equal(model.stages[3].statusText, "Running");
  assert.equal(model.stages[4].statusText, "Blocked");
  assert.equal(model.stages[3].attempt, 2);
  assert.equal(model.stages[3].attemptLabel, "ATTEMPT 2");
  assert.equal(model.stages[0].attemptLabel, "");
  assert.equal(model.countLabel, "3 / 7 done");
  assert.equal(model.status, "running");
  assert.equal(model.signal, "Running · Execute with TDD");
  assert.deepEqual(model.segments.map((segment) => segment.state), ["done", "done", "done", "active", "blocked", "next", "upcoming"]);
});

test("skipped and stale stages stay distinguishable", () => {
  const skipped = buildSuperpowersDeck(snapshot({
    stages: [view("brainstorm", "done", { attempt: 1 }), view("plan", "skipped", { attempt: 1 })]
  }));
  assert.equal(skipped.stages[1].state, "skipped");
  assert.equal(skipped.stages[1].statusText, "Skipped");

  const stale = buildSuperpowersDeck(snapshot({
    stages: [
      view("brainstorm", "done", { attempt: 1, stale: true }),
      view("plan", "done", { attempt: 1 })
    ]
  }));
  assert.equal(stale.stages[0].state, "stale");
  assert.equal(stale.stages[0].statusText, "Recheck");
  assert.equal(stale.stages[0].stale, true);
  assert.equal(stale.stages[1].state, "done");
  assert.equal(stale.status, "stale");
  assert.deepEqual(stale.segments.map((segment) => segment.state), ["stale", "done", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);

  for (const model of [skipped, stale]) {
    for (const segment of model.segments) {
      assert.ok(segmentStates.includes(segment.state), `collapsed segment state, got ${segment.state}`);
    }
  }
});

test("skills keep the fifteen-skill inventory with thirteen routed", () => {
  const model = buildSuperpowersDeck(snapshot());

  assert.equal(model.skills.total, 15);
  assert.deepEqual(model.skills.counts, { route: 13, reserve: 2 });
  assert.deepEqual(model.skills.groups.map((group) => group.id), ["collaboration", "testing", "debugging", "meta"]);
  assert.deepEqual(model.skills.groups.map((group) => group.name), ["Collaboration", "Testing", "Debugging", "Meta"]);

  const skills = model.skills.groups.flatMap((group) => group.skills);
  assert.equal(skills.length, 15);
  assert.equal(new Set(skills.map((skill) => skill.id)).size, 15, "skill ids are unique");
  for (const skill of skills) {
    assert.equal(typeof skill.name, "string");
    assert.notEqual(skill.name, "");
    assert.equal(typeof skill.role, "string");
    assert.ok(["ROUTE", "RESERVE"].includes(skill.tag), `documented tag, got ${skill.tag}`);
    assert.ok(skill.id.startsWith("superpowers-"), `namespaced id, got ${skill.id}`);
  }
  assert.deepEqual(
    skills.filter((skill) => skill.tag === "RESERVE").map((skill) => skill.id).sort(),
    ["superpowers-diagnosing-superpowers", "superpowers-writing-skills"]
  );
  assert.equal(skills.filter((skill) => skill.tag === "ROUTE").length, 13);

  const routed = [...new Set(model.stages.flatMap((stage) => stage.skills ?? []))].sort();
  assert.deepEqual(routed, skills.filter((skill) => skill.tag === "ROUTE").map((skill) => skill.id).sort());
});

test("receipts stay empty without events and newest-first with them", () => {
  const empty = buildSuperpowersDeck(snapshot());
  assert.deepEqual(empty.receipts, []);

  const events = [
    event(1, "brainstorm", "done", "Design agreed."),
    event(2, "plan", "done", "Plan written."),
    event(3, "worktree", "running", "Creating the worktree."),
    { seq: 4, stage: "addy:define", state: "done", note: "Not ours.", at: "2026-12-24T01:00:00.000Z", attempt: 1 }
  ];
  const model = buildSuperpowersDeck(snapshot({
    events,
    stages: [view("brainstorm", "done", { attempt: 1 }), view("plan", "done", { attempt: 1 }), view("worktree", "running", { attempt: 1 })]
  }));

  assert.equal(model.receipts.length, 3, "only superpowers-owned stages appear");
  assert.deepEqual(model.receipts.map((receipt) => receipt.seq), [3, 2, 1]);
  assert.deepEqual(model.receipts.map((receipt) => receipt.key), ["3", "2", "1"]);
  assert.deepEqual(model.receipts.map((receipt) => receipt.phase), ["plan", "plan", "discover"]);
  assert.deepEqual(model.receipts.map((receipt) => receipt.label), ["PLAN", "PLAN", "DISCOVER"]);
  assert.deepEqual(model.receipts.map((receipt) => receipt.state), ["running", "done", "done"]);
  assert.deepEqual(model.receipts.map((receipt) => receipt.note), ["Creating the worktree.", "Plan written.", "Design agreed."]);
  for (const receipt of model.receipts) {
    assert.equal(typeof receipt.title, "string");
    assert.notEqual(receipt.title, "");
    assert.equal(typeof receipt.displayTime, "string");
    assert.notEqual(receipt.displayTime, "", "each receipt carries a formatted time");
    assert.equal(receipt.attempt, 1);
    assert.equal(typeof receipt.stale, "boolean");
  }
  assert.ok(!model.receipts.some((receipt) => String(receipt.key) === "4"));
});

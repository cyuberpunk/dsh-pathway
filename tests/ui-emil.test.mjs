import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const root = new URL("..", import.meta.url).pathname;
const source = readFileSync(join(root, "dist", "client.js"), "utf8");

function loadEmil() {
  let definition;
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { definition = value; } } },
    document: {}
  });
  const exports = definition.factory((id) => id === "react" ? {} : { createPortal() {} });
  return (snapshot) => JSON.parse(JSON.stringify(exports.__model.buildEmilDeck(snapshot)));
}

const buildEmilDeck = loadEmil();

const ids = ["research", "direction", "build", "motion", "stress", "polish"];
const phases = ["discover", "shape", "build", "motion", "verify", "review"];
const statusTexts = ["Done", "Running", "Blocked", "Recheck", "Skipped", "Start here", "Up next", "Pending"];
const segmentStates = ["done", "active", "blocked", "stale", "next", "upcoming"];

const view = (id, state, extra = {}) => ({ key: `emil:${id}`, id, state, note: "", attempt: 0, stale: false, ...extra });
const event = (seq, stage, state, note) => ({ seq, stage: `emil:${stage}`, state, note, at: "2026-12-24T01:00:00.000Z", attempt: 1 });
const snapshot = ({ stages = [], events = [] } = {}) => ({ selected: ["emil"], progress: { stages }, run: { version: 2, events } });

test("no Emil deck unless Emil is selected", () => {
  assert.equal(buildEmilDeck(null), null);
  assert.equal(buildEmilDeck({ selected: ["addy"] }), null);
  assert.equal(buildEmilDeck({ selected: ["superpowers"] }), null);
  assert.equal(buildEmilDeck({ selected: [] }), null);
  assert.ok(buildEmilDeck(snapshot()));
});

test("a fresh Emil snapshot reads ready on the six-stage route", () => {
  const model = buildEmilDeck(snapshot());

  assert.equal(model.creator.id, "emil");
  assert.equal(model.creator.name, "Emil Kowalski");
  assert.equal(model.creator.initials, "EK");
  assert.equal(model.status, "ready");
  assert.equal(model.badge, "Ready");
  assert.equal(model.heading, "Start from a reference.");
  assert.equal(model.countLabel, "0 / 6 done");
  assert.notEqual(model.detail, "");

  assert.deepEqual(model.stages.map((stage) => stage.id), ids);
  assert.deepEqual(model.stages.map((stage) => stage.phase), phases);
  assert.deepEqual(model.stages.map((stage) => stage.key), ids.map((id) => `emil:${id}`));
  assert.deepEqual(model.stages.map((stage) => stage.index), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(model.stages.map((stage) => stage.label), ["DISCOVER", "SHAPE", "BUILD", "MOTION", "VERIFY", "REVIEW"]);
  assert.deepEqual(model.stages.map((stage) => stage.state), ["upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);
  assert.deepEqual(model.stages.map((stage) => stage.isNext), [true, false, false, false, false, false]);
  assert.equal(model.stages[0].statusText, "Start here");
  for (const stage of model.stages) assert.ok(statusTexts.includes(stage.statusText), stage.statusText);
  assert.equal(model.segments.length, 6);
  assert.deepEqual(model.segments.map((segment) => segment.state), ["next", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);
});

test("recorded Emil stages follow the run and keep the next stage marked", () => {
  const model = buildEmilDeck(snapshot({
    stages: [view("research", "done", { attempt: 1 }), view("direction", "running", { attempt: 2 })]
  }));

  assert.deepEqual(model.stages.map((stage) => stage.state), ["done", "active", "upcoming", "upcoming", "upcoming", "upcoming"]);
  assert.equal(model.stages[0].statusText, "Done");
  assert.equal(model.stages[1].statusText, "Running");
  assert.equal(model.stages[1].attemptLabel, "ATTEMPT 2");
  assert.equal(model.status, "running");
  assert.equal(model.countLabel, "1 / 6 done");
  assert.equal(model.signal, "Running · Set direction");
  assert.deepEqual(model.segments.map((segment) => segment.state), ["done", "active", "next", "upcoming", "upcoming", "upcoming"]);
  for (const segment of model.segments) assert.ok(segmentStates.includes(segment.state), segment.state);
});

test("Emil skills keep the twenty-three-skill inventory", () => {
  const model = buildEmilDeck(snapshot());

  assert.equal(model.skills.total, 23);
  assert.deepEqual(model.skills.counts, { route: 21, reserve: 2 });
  assert.deepEqual(model.skills.groups.map((group) => group.id), ["research", "craft", "motion", "review"]);
  assert.deepEqual(model.skills.groups.map((group) => group.name), ["Before you build", "Building the interface", "Motion", "Refine and review"]);

  const skills = model.skills.groups.flatMap((group) => group.skills);
  assert.equal(skills.length, 23);
  assert.equal(new Set(skills.map((skill) => skill.id)).size, 23);
  for (const skill of skills) {
    assert.ok(skill.id.startsWith("emil-"), skill.id);
    assert.ok(["ROUTE", "RESERVE"].includes(skill.tag), skill.tag);
  }
  assert.deepEqual(
    skills.filter((skill) => skill.tag === "RESERVE").map((skill) => skill.id).sort(),
    ["emil-ask-sonner", "emil-learn-taste"]
  );
  const routed = [...new Set(model.stages.flatMap((stage) => stage.skills))].sort();
  assert.deepEqual(routed, skills.filter((skill) => skill.tag === "ROUTE").map((skill) => skill.id).sort(), "every route skill carries a stage");
});

test("Emil receipts stay newest-first and ignore other creators", () => {
  assert.deepEqual(buildEmilDeck(snapshot()).receipts, []);

  const model = buildEmilDeck(snapshot({
    events: [
      event(1, "research", "done", "Three references compared."),
      event(2, "direction", "done", "Calm, fast, precise."),
      { seq: 3, stage: "addy:define", state: "done", note: "Not ours.", at: "2026-12-24T01:00:00.000Z", attempt: 1 }
    ],
    stages: [view("research", "done", { attempt: 1 }), view("direction", "done", { attempt: 1 })]
  }));

  assert.equal(model.receipts.length, 2);
  assert.deepEqual(model.receipts.map((receipt) => receipt.seq), [2, 1]);
  assert.deepEqual(model.receipts.map((receipt) => receipt.label), ["SHAPE", "DISCOVER"]);
  assert.deepEqual(model.receipts.map((receipt) => receipt.note), ["Calm, fast, precise.", "Three references compared."]);
  for (const receipt of model.receipts) assert.notEqual(receipt.displayTime, "");
});

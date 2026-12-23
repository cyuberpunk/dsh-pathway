import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { buildPathway } from "../pathway-data.mjs";

const root = new URL("..", import.meta.url).pathname;

function loadClientModel() {
  const source = readFileSync(join(root, "dist", "client.js"), "utf8");
  let definition;
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { definition = value; } } },
    document: {}
  });
  const react = {};
  const exports = definition.factory((id) => id === "react" ? react : { createPortal() {} });
  const plain = (value) => JSON.parse(JSON.stringify(value));
  return {
    __model: {
      buildAddyDeck: (snapshot) => plain(exports.__model.buildAddyDeck(snapshot)),
      getProgress: (snapshot) => plain(exports.__model.getProgress(snapshot)),
      parseAddyNote: (note) => plain(exports.__model.parseAddyNote(note))
    }
  };
}

const { __model } = loadClientModel();
const { buildAddyDeck, getProgress, parseAddyNote } = __model;

const DEFINE = "addy:define";
const PLAN = "addy:plan";
const BUILD = "addy:build";
const VERIFY = "addy:verify";
const REVIEW = "addy:review";
const SHIP = "addy:ship";

const at = (minute) => new Date(Date.UTC(2026, 11, 23, 10, minute)).toISOString();

function ev(seq, stage, state, note, attempt) {
  return { seq, at: at(seq), stage, state, note, attempt };
}

// Mirrors the host contract: latest event per stage, stale only for invalidated terminal stages.
function makeSnapshot(route, events, staleKeys = []) {
  const stale = new Set(staleKeys);
  const stages = route.stages.map((stage) => {
    const mine = events.filter((event) => event.stage === stage.key);
    const last = mine[mine.length - 1];
    const state = last?.state ?? "pending";
    return {
      key: stage.key,
      title: stage.title,
      state,
      note: last?.note ?? "",
      attempt: last ? last.attempt : 0,
      stale: stale.has(stage.key) && (state === "done" || state === "skipped"),
      updatedAt: last?.at ?? ""
    };
  });
  const counts = { pending: 0, running: 0, done: 0, skipped: 0, blocked: 0, stale: 0 };
  for (const view of stages) counts[view.stale ? "stale" : view.state] += 1;
  const total = stages.length;
  const resolved = counts.done + counts.skipped;
  const anyReported = total - counts.pending > 0;
  const status = counts.running > 0 ? "running"
    : counts.blocked > 0 ? "blocked"
      : counts.stale > 0 ? "stale"
        : total > 0 && resolved === total ? "complete"
          : anyReported ? "progress" : "guidance";
  return {
    selected: route.creators,
    route,
    run: { version: 2, events },
    progress: { total, resolved, counts, status, stages }
  };
}

const addy = buildPathway(["addy"]);

test("plan attempts 1-3 and build attempts 1-5 appear on cards and every event is a receipt", () => {
  const events = [
    ev(1, DEFINE, "done", "Scope agreed", 1),
    ev(2, PLAN, "blocked", "bug: Plan missed the migration", 1),
    ev(3, PLAN, "blocked", "question: Which database version?", 2),
    ev(4, PLAN, "done", "Plan approved after two reworks", 3),
    ev(5, BUILD, "running", "Starting the deck", 1),
    ev(6, BUILD, "blocked", "bug: Sidebar clips the percent", 2),
    ev(7, BUILD, "running", "Fixing the clip", 3),
    ev(8, BUILD, "blocked", "blocker: Waiting on review asset", 4),
    ev(9, BUILD, "running", "Rebuilding the sidebar", 5)
  ];
  const snapshot = makeSnapshot(addy, events);
  const deck = buildAddyDeck(snapshot);

  const plan = deck.stages.find((stage) => stage.id === "plan");
  const build = deck.stages.find((stage) => stage.id === "build");
  assert.equal(plan.state, "done");
  assert.equal(plan.attempt, 3);
  assert.equal(plan.stale, false);
  assert.equal(build.state, "active");
  assert.equal(build.attempt, 5);
  assert.equal(build.stale, false);
  assert.equal(build.note, "Rebuilding the sidebar");

  assert.equal(deck.receipts.length, events.length, "one receipt per event, nothing collapsed");
  assert.deepEqual(deck.receipts.map((receipt) => receipt.seq), [...events].map((event) => event.seq).reverse());
  for (const receipt of deck.receipts) {
    const source = events.find((event) => event.seq === receipt.seq);
    assert.equal(receipt.key, String(receipt.seq));
    assert.equal(receipt.attempt, source.attempt);
    assert.equal(receipt.updatedAt, source.at);
    assert.equal(typeof receipt.displayTime, "string");
    assert.notEqual(receipt.displayTime, "", "each receipt carries a formatted time");
  }
  assert.deepEqual(deck.receipts.filter((receipt) => receipt.phase === "plan").map((receipt) => receipt.attempt), [3, 2, 1]);
  assert.deepEqual(deck.receipts.filter((receipt) => receipt.phase === "build").map((receipt) => receipt.attempt), [5, 4, 3, 2, 1]);
  assert.equal(new Set(deck.receipts.map((receipt) => receipt.key)).size, events.length, "receipt keys are unique per event");

  const progress = getProgress(snapshot);
  assert.equal(progress.status, "running");
  assert.equal(progress.label, "Running · Build incrementally");
  assert.equal(progress.counts.done, 2);
  assert.equal(progress.counts.running, 1);
  assert.equal(progress.counts.pending, 3);
  assert.equal(progress.resolved, 2);
  assert.equal(progress.states[DEFINE], "done");
  assert.equal(progress.states[BUILD], "running");
});

test("reopening build marks finished verify, review, and ship stale; fresh re-reports clear it", () => {
  let events = [
    ev(1, DEFINE, "done", "Scope agreed", 1),
    ev(2, PLAN, "done", "Plan approved", 1),
    ev(3, BUILD, "done", "Deck built", 1),
    ev(4, VERIFY, "blocked", "bug: Focus ring disappears\nAfter the deck opens.", 1),
    ev(5, VERIFY, "done", "Verified in browser", 2),
    ev(6, REVIEW, "done", "No open findings", 1),
    ev(7, SHIP, "done", "Shipped at 10:07", 1)
  ];
  let snapshot = makeSnapshot(addy, events);
  assert.equal(buildAddyDeck(snapshot).summary.status, "complete");

  events = [...events, ev(8, BUILD, "running", "Reopening build for the focus ring", 2)];
  snapshot = makeSnapshot(addy, events, [VERIFY, REVIEW, SHIP]);
  let deck = buildAddyDeck(snapshot);
  let verify = deck.stages.find((stage) => stage.id === "verify");
  assert.equal(deck.summary.status, "active");
  assert.equal(deck.summary.heading, "Build incrementally");
  assert.equal(deck.summary.percent, 33, "only fresh done stages count");
  assert.equal(verify.state, "stale");
  assert.equal(verify.stale, true);
  assert.equal(verify.attempt, 2);
  assert.equal(deck.stages.find((stage) => stage.id === "review").state, "stale");
  assert.equal(deck.stages.find((stage) => stage.id === "ship").state, "stale");
  assert.deepEqual(deck.signals, [], "an old bug receipt is not a current signal");
  const oldBug = deck.receipts.find((receipt) => receipt.seq === 4);
  assert.equal(oldBug.state, "blocked");
  assert.equal(oldBug.stale, false, "a superseded blocked receipt is historical, not stale");
  const staleVerify = deck.receipts.find((receipt) => receipt.seq === 5);
  assert.equal(staleVerify.stale, true, "latest event of a stale stage is marked");
  assert.equal(deck.receipts.filter((receipt) => receipt.stale).length, 3);

  let progress = getProgress(snapshot);
  assert.equal(progress.status, "running");
  assert.equal(progress.states[VERIFY], "stale");
  assert.equal(progress.counts.stale, 3);
  assert.equal(progress.counts.done, 2);
  assert.equal(progress.counts.running, 1);
  assert.equal(progress.resolved, 2);
  assert.ok(progress.staleStage !== null);

  events = [...events, ev(9, BUILD, "done", "Focus ring fixed", 3)];
  snapshot = makeSnapshot(addy, events, [VERIFY, REVIEW, SHIP]);
  deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "stale");
  assert.equal(deck.summary.heading, "Recheck needed");
  assert.equal(deck.summary.detail, "3 phases need recheck");
  assert.equal(deck.summary.percent, 50);
  assert.equal(deck.summary.done, 3);
  assert.equal(deck.summary.resolved, 3);
  progress = getProgress(snapshot);
  assert.equal(progress.status, "stale");
  assert.equal(progress.label, "Recheck needed · 3 phases");
  assert.notEqual(progress.status, "complete");

  events = [
    ...events,
    ev(10, VERIFY, "done", "Verified again", 3),
    ev(11, REVIEW, "done", "Reviewed again", 2),
    ev(12, SHIP, "done", "Shipped again", 2)
  ];
  snapshot = makeSnapshot(addy, events);
  deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "complete");
  assert.equal(deck.summary.heading, "Release complete");
  assert.equal(deck.summary.detail, "6 of 6 phases done");
  assert.equal(deck.summary.percent, 100);
  assert.equal(deck.summary.done, 6);
  assert.equal(deck.stages.every((stage) => stage.stale === false), true);
  assert.equal(deck.receipts.length, events.length, "old done receipts stay in history");
  assert.deepEqual(deck.receipts.slice(0, 3).map((receipt) => receipt.seq), [12, 11, 10]);
  const earliest = deck.receipts.find((receipt) => receipt.seq === 3);
  assert.equal(earliest.state, "done");
  assert.equal(earliest.stale, false);
  assert.equal(getProgress(snapshot).status, "complete");
});

test("reopening define makes downstream done stale; only all-fresh reports restore complete", () => {
  let events = [
    ev(1, DEFINE, "done", "Scope agreed", 1),
    ev(2, PLAN, "done", "Plan approved", 1),
    ev(3, BUILD, "done", "Deck built", 1),
    ev(4, VERIFY, "done", "Verified in browser", 1),
    ev(5, REVIEW, "done", "No open findings", 1),
    ev(6, SHIP, "skipped", "Not needed for this change", 1)
  ];
  let snapshot = makeSnapshot(addy, events);
  let deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "complete");
  assert.equal(deck.summary.percent, 100);
  assert.equal(deck.summary.done, 5);
  assert.equal(deck.summary.skipped, 1);

  events = [...events, ev(7, DEFINE, "running", "Scope changed", 2)];
  snapshot = makeSnapshot(addy, events, [PLAN, BUILD, VERIFY, REVIEW, SHIP]);
  deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "active");
  assert.equal(deck.summary.percent, 0);
  assert.equal(deck.stages.find((stage) => stage.id === "define").state, "active");
  for (const id of ["plan", "build", "verify", "review", "ship"]) {
    const stage = deck.stages.find((item) => item.id === id);
    assert.equal(stage.state, "stale", `${id} is stale`);
    assert.equal(stage.stale, true);
  }
  assert.equal(deck.stages.find((stage) => stage.id === "ship").attempt, 1);

  events = [...events, ev(8, DEFINE, "done", "Scope signed off", 3)];
  snapshot = makeSnapshot(addy, events, [PLAN, BUILD, VERIFY, REVIEW, SHIP]);
  deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "stale");
  assert.equal(deck.summary.heading, "Recheck needed");
  assert.equal(deck.summary.detail, "5 phases need recheck");
  assert.equal(deck.summary.percent, 17);
  assert.notEqual(deck.summary.status, "complete");
  assert.equal(getProgress(snapshot).status, "stale");
  assert.equal(getProgress(snapshot).resolved, 1);

  events = [...events, ev(9, PLAN, "done", "Plan refreshed", 2)];
  snapshot = makeSnapshot(addy, events, [BUILD, VERIFY, REVIEW, SHIP]);
  deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "stale");
  assert.equal(deck.summary.detail, "4 phases need recheck");
  assert.equal(deck.summary.percent, 33);

  events = [
    ...events,
    ev(10, BUILD, "done", "Build refreshed", 2),
    ev(11, VERIFY, "done", "Verify refreshed", 2),
    ev(12, REVIEW, "done", "Review refreshed", 2),
    ev(13, SHIP, "skipped", "Still not needed", 2)
  ];
  snapshot = makeSnapshot(addy, events);
  deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "complete");
  assert.equal(deck.summary.heading, "Release complete");
  assert.equal(deck.summary.percent, 100);
  assert.equal(deck.summary.done, 5);
  assert.equal(deck.summary.skipped, 1);
  assert.equal(getProgress(snapshot).status, "complete");
  assert.equal(deck.stages.every((stage) => stage.stale === false), true);
  assert.equal(deck.receipts.length, events.length, "superseded receipts stay visible");
  assert.equal(deck.receipts.some((receipt) => receipt.seq === 1 && receipt.state === "done"), true);
  assert.equal(deck.receipts.some((receipt) => receipt.seq === 12 && receipt.attempt === 2), true);
  assert.equal(deck.receipts.every((receipt) => receipt.stale === false), true);
});

test("Addy deck and signals ignore non-Addy stages", () => {
  const blended = buildPathway(["addy", "pstack"]);
  const pstackStage = blended.stages.find((stage) => stage.owner === "pstack");
  const events = [
    ev(1, DEFINE, "done", "Scope agreed", 1),
    ev(2, pstackStage.key, "blocked", "Waiting on scope", 1)
  ];
  const snapshot = makeSnapshot(blended, events);
  const deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.total, 6);
  assert.equal(deck.summary.status, "progress");
  assert.equal(deck.summary.percent, 17);
  assert.deepEqual(deck.signals, [], "a pstack blocker is not an Addy signal");
  assert.equal(deck.stages.every((stage) => stage.state !== "blocked"), true);
  assert.equal(deck.receipts.length, 1);
  assert.equal(deck.receipts[0].phase, "define");

  const progress = getProgress(snapshot);
  assert.equal(progress.status, "blocked");
  assert.equal(progress.blockedStage.key, pstackStage.key);
  assert.equal(progress.label, `Blocked · ${pstackStage.title}`);
  assert.equal(progress.counts.blocked, 1);
  assert.equal(buildAddyDeck(makeSnapshot(buildPathway(["pstack"]), [ev(3, pstackStage.key, "blocked", "Waiting", 1)])), null);
});

test("latest blocked notes drive signals and approval keeps its existing behavior", () => {
  const events = [
    ev(1, DEFINE, "done", "Scope agreed", 1),
    ev(2, PLAN, "blocked", "bug: Plan missed the migration\nThe backfill has no rollback.", 1)
  ];
  let snapshot = makeSnapshot(addy, events);
  let deck = buildAddyDeck(snapshot);
  assert.deepEqual(deck.signals, [{ kind: "bug", count: 1 }]);
  let plan = deck.stages.find((stage) => stage.id === "plan");
  assert.equal(plan.state, "blocked");
  assert.equal(plan.signal.kind, "bug");
  assert.equal(plan.signal.title, "Plan missed the migration");
  assert.equal(plan.signal.detail, "The backfill has no rollback.");

  events.push(ev(3, PLAN, "blocked", "question: Which database version?", 2));
  snapshot = makeSnapshot(addy, events);
  deck = buildAddyDeck(snapshot);
  assert.deepEqual(deck.signals, [{ kind: "question", count: 1 }], "only the latest blocked note counts");
  plan = deck.stages.find((stage) => stage.id === "plan");
  assert.equal(plan.signal.kind, "question");
  const oldBug = deck.receipts.find((receipt) => receipt.seq === 2);
  assert.equal(oldBug.state, "blocked");
  assert.equal(oldBug.note, "bug: Plan missed the migration\nThe backfill has no rollback.");

  events.push(ev(4, PLAN, "done", "Plan updated", 3));
  snapshot = makeSnapshot(addy, events);
  deck = buildAddyDeck(snapshot);
  assert.deepEqual(deck.signals, [], "an old bug receipt is not a live signal");
  assert.equal(deck.receipts.some((receipt) => receipt.seq === 2), true);

  const approvalEvents = [
    ev(5, DEFINE, "done", "Scope agreed", 1),
    ev(6, PLAN, "done", "Plan approved", 1),
    ev(7, BUILD, "done", "Deck built", 1),
    ev(8, VERIFY, "done", "Verified in browser", 1),
    ev(9, REVIEW, "done", "No open findings", 1),
    ev(10, SHIP, "blocked", "approval: Ready to launch", 1)
  ];
  snapshot = makeSnapshot(addy, approvalEvents);
  deck = buildAddyDeck(snapshot);
  assert.equal(deck.summary.status, "approval");
  assert.equal(deck.summary.heading, "Release candidate ready");
  assert.equal(deck.summary.detail, "5 of 6 phases done · waiting for approval");
  assert.equal(deck.summary.percent, 83);
  assert.deepEqual(deck.signals, [{ kind: "approval", count: 1 }]);
  assert.equal(deck.stages.find((stage) => stage.id === "ship").state, "approval");
  assert.equal(deck.receipts[0].state, "approval");
  assert.equal(deck.receipts[0].attempt, 1);

  assert.equal(parseAddyNote("question: Why?").kind, "question");
  assert.equal(parseAddyNote("approval: Ship it").kind, "approval");
  assert.equal(parseAddyNote("Waiting on CI").kind, "blocker");
});

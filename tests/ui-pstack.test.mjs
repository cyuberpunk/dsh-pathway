import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import {
  emptyPstackState,
  recordPstackEvidence,
  recordPstackStep,
  setPstackLanes,
  setPstackPlaybook
} from "../pathway-pstack.mjs";
import { PSTACK_PLAYBOOK_BY_ID } from "../pathway-pstack-data.mjs";

const root = new URL("..", import.meta.url).pathname;
const source = readFileSync(join(root, "dist", "client.js"), "utf8");

function loadClientModel() {
  let definition;
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { definition = value; } } },
    document: {}
  });
  const exports = definition.factory((id) => id === "react" ? {} : { createPortal() {} });
  return (snapshot) => JSON.parse(JSON.stringify(exports.__model.buildPstackDeck(snapshot)));
}

const buildPstackDeck = loadClientModel();
const bugFix = PSTACK_PLAYBOOK_BY_ID.get("bug-fix");
const stackBook = PSTACK_PLAYBOOK_BY_ID.get("autopilot-stack");
const GREEN_FOOTER = "Green is not safe. Every PR gets an independent verdict before anything is armed; only the contiguous verified run from the root lands.";
const EVIDENCE_DETAIL = "The panel attacked the patch. Only claims with a failing proof stay on the board.";
const EVIDENCE_FOOTER = "pstack treats a finding as noise until a run proves it. Adversaries challenge the work through /interrogate; the evidence decides what stays open.";
const at = (minute) => new Date(Date.UTC(2026, 11, 23, 10, minute));

const snapshot = (pstack, selected = ["pstack"]) => ({ selected, pstack });
const step = (state, id, stepState, note, minute = 1) =>
  recordPstackStep(state, id, stepState, note, at(minute));

function workedFix() {
  let state = setPstackPlaybook(emptyPstackState(), "bug-fix");
  state = step(state, "reproduce", "done", "Reproduced the crash on the real surface\nWith the recorded inputs.", 1);
  state = step(state, "investigate", "done", "Traced the first wrong step\nA listener survives unmount.", 2);
  state = step(state, "fix", "running", "Removing the leaked listener\nGuarding unmount and rerun.", 3);
  state = step(state, "fix", "done", "Fixed the leaked listener\nGuard added; root cause removed.", 4);
  state = recordPstackEvidence(state, {
    runId: "07",
    adversaries: 3,
    reruns: 1,
    findings: [
      { verdict: "kept", proof: "rerun on remount", title: "Listener survives remount", detail: "A second mount still leaks a listener." },
      { verdict: "dismissed", proof: "no repro on cold start", title: "Cold start race", detail: "No failing rerun was produced." }
    ]
  });
  return step(state, "fix", "running", "Reopening after a kept finding\nAdversary showed the listener still leaks on remount.", 5);
}

function completedFix() {
  let state = workedFix();
  state = step(state, "fix", "done", "Removed the listener at the root\nStronger repro passes on remount.", 6);
  state = step(state, "verify", "done", "Original and stronger repros pass", 7);
  return step(state, "ship", "done", "Committed and opened PR", 8);
}

function stackState(doneWhen = "") {
  return setPstackPlaybook(emptyPstackState(), "autopilot-stack", { doneWhen });
}

const lanes = [
  { pr: "#148", state: "verified", title: "Add the proof ledger", detail: "Its own checks pass from the root.", meta: "3 checks · green" },
  { pr: "#149", state: "verified", title: "Show the held lane", detail: "Its own checks pass from the root.", meta: "2 checks · green" },
  { pr: "#151", state: "held", title: "Tighten the queue copy", detail: "One check still fails.", meta: "1 check · red" }
];

test("no deck when pstack is not selected", () => {
  assert.equal(buildPstackDeck(null), null);
  assert.equal(buildPstackDeck(undefined), null);
  assert.equal(buildPstackDeck({ selected: ["addy"], pstack: workedFix() }), null);
  assert.equal(buildPstackDeck({ selected: [], pstack: workedFix() }), null);
  assert.ok(buildPstackDeck(snapshot(workedFix())));
});

test("guidance asks for a playbook and empty active playbook is ready", () => {
  for (const state of [undefined, emptyPstackState()]) {
    const model = buildPstackDeck(snapshot(state));
    assert.equal(model.playbook, null);
    assert.equal(model.state, "guidance");
    assert.equal(model.kicker, "PSTACK PLAYBOOK");
    assert.equal(model.badge, "CHOOSE A PLAYBOOK");
    assert.equal(model.tone, "idle");
    assert.equal(model.heading, "Pick the playbook that fits the task.");
    assert.match(model.detail, /bug-fix/);
    assert.match(model.detail, /autopilot-stack/);
    assert.equal(model.doneWhen, "");
    assert.deepEqual(model.progress, { total: 0, resolved: 0, percent: 0, segments: [] });
    assert.deepEqual(model.signals, []);
    assert.deepEqual(model.steps, []);
    assert.equal(model.receipt, null);
    assert.equal(model.stack, null);
    assert.equal(model.footer, "A playbook, not a production line.");
    assert.equal(model.evidence.heading, "No proof ledger yet.");
    assert.equal(model.evidence.ledgerLabel, "pstack · run —");
    assert.doesNotMatch(JSON.stringify(model), /null · run/);
  }

  const ready = buildPstackDeck(snapshot(setPstackPlaybook(emptyPstackState(), "bug-fix")));
  assert.equal(ready.state, "guidance");
  assert.equal(ready.badge, "READY");
  assert.equal(ready.tone, "idle");
  assert.equal(ready.heading, "The playbook is ready.");
  assert.equal(ready.detail, "Report progress as each step actually happens.");
  assert.equal(ready.kicker, "PLAYBOOK · BUG FIX");
  assert.equal(ready.doneWhen, bugFix.doneWhen);
  assert.equal(ready.steps.length, 5);
  assert.equal(ready.steps[0].state, "upcoming");
  assert.equal(ready.steps[0].statusText, "Up next");
  assert.equal(ready.steps[4].state, "pending");
  assert.equal(ready.steps[4].statusText, "Pending");
  assert.equal(ready.countLabel, "0 / 5 done");
});

test("bug-fix attempt 1 runs in progress with active detail and an upcoming next step", () => {
  let state = setPstackPlaybook(emptyPstackState(), "bug-fix");
  state = step(state, "reproduce", "done", "Reproduced the crash on the real surface\nWith the recorded inputs.", 1);
  state = step(state, "investigate", "done", "Traced the first wrong step", 2);
  state = step(state, "fix", "running", "Removing the leaked listener\nGuarding unmount and rerun.", 3);
  const model = buildPstackDeck(snapshot(state));

  assert.deepEqual(model.playbook, { id: "bug-fix", label: "BUG FIX", name: "Bug fix", view: "runbook" });
  assert.equal(model.kicker, "PLAYBOOK · BUG FIX");
  assert.equal(model.state, "running");
  assert.equal(model.badge, "IN PROGRESS");
  assert.equal(model.tone, "running");
  assert.equal(model.heading, "Working through Fix.");
  assert.equal(model.detail, "2 of 5 steps done · Attempt 1");
  assert.equal(model.doneWhen, bugFix.doneWhen);
  assert.deepEqual(model.progress, {
    total: 5,
    resolved: 2,
    percent: 40,
    segments: ["done", "done", "running", "pending", "pending"].map((segment, index) => ({ key: bugFix.steps[index].id, state: segment }))
  });
  assert.deepEqual(model.signals, [{ label: "IN PROGRESS", tone: "running" }]);
  assert.equal(model.countLabel, "2 / 5 done");
  assert.equal(model.receipt, null);
  assert.equal(model.stack, null);
  assert.equal(model.footer, "A playbook, not a production line.");

  assert.equal(model.steps[0].state, "done");
  assert.equal(model.steps[0].statusText, "Done");
  assert.equal(model.steps[0].summary, "Reproduced the crash on the real surface");
  assert.equal(model.steps[0].paragraph, "");
  assert.deepEqual(model.steps[0].skills, [...bugFix.steps[0].skills]);

  assert.equal(model.steps[1].state, "done");
  assert.equal(model.steps[1].summary, "Traced the first wrong step");

  assert.equal(model.steps[2].state, "running");
  assert.equal(model.steps[2].statusText, "In progress");
  assert.equal(model.steps[2].attempt, 1);
  assert.equal(model.steps[2].attemptLabel, "");
  assert.equal(model.steps[2].summary, "Removing the leaked listener");
  assert.equal(model.steps[2].paragraph, "Guarding unmount and rerun.");
  assert.deepEqual(model.steps[2].skills, [...bugFix.steps[2].skills]);

  assert.equal(model.steps[3].state, "upcoming");
  assert.equal(model.steps[3].statusText, "Up next");
  assert.equal(model.steps[3].summary, bugFix.steps[3].doneWhen);
  assert.equal(model.steps[3].attempt, 0);
  assert.equal(model.steps[4].state, "pending");
  assert.equal(model.steps[4].statusText, "Pending");
});

test("bug-fix reopened attempt 2 splits the note and names proof in the footer", () => {
  const model = buildPstackDeck(snapshot(workedFix()));

  assert.equal(model.state, "reopened");
  assert.equal(model.badge, "REOPENED BY PROOF");
  assert.equal(model.tone, "reopened");
  assert.equal(model.heading, "Evidence reopened Fix.");
  assert.equal(model.detail, "Attempt 2 · Reopening after a kept finding");
  assert.deepEqual(model.progress.segments, [
    { key: "reproduce", state: "done" },
    { key: "investigate", state: "done" },
    { key: "fix", state: "reopened" },
    { key: "verify", state: "pending" },
    { key: "ship", state: "pending" }
  ]);
  assert.equal(model.progress.resolved, 2);
  assert.equal(model.countLabel, "2 / 5 done");
  assert.deepEqual(model.signals, [{ label: "REOPENED", tone: "reopened" }]);
  assert.equal(model.receipt, null);
  assert.equal(model.footer, "A playbook, not a production line. Fix was reopened by a failing proof from /interrogate. Close it on evidence.");

  const fix = model.steps[2];
  assert.equal(fix.state, "reopened");
  assert.equal(fix.statusText, "Reopened by proof");
  assert.equal(fix.attempt, 2);
  assert.equal(fix.attemptLabel, "ATTEMPT 2");
  assert.equal(fix.summary, "Reopening after a kept finding");
  assert.equal(fix.paragraph, "Adversary showed the listener still leaks on remount.");
  assert.deepEqual(fix.skills, [...bugFix.steps[2].skills]);
  assert.equal(model.steps[3].statusText, "Up next");
  assert.equal(model.steps[4].statusText, "Pending");
});

test("completed bug-fix shows the release receipt and the reopened step closed on evidence", () => {
  const model = buildPstackDeck(snapshot(completedFix()));

  assert.equal(model.state, "complete");
  assert.equal(model.badge, "COMPLETE");
  assert.equal(model.tone, "complete");
  assert.equal(model.heading, "Shipped on evidence.");
  assert.equal(
    model.detail,
    "5 of 5 steps done · A kept proof reopened Fix once. The stronger repro closes it."
  );
  assert.equal(model.progress.total, 5);
  assert.equal(model.progress.resolved, 5);
  assert.equal(model.progress.percent, 100);
  assert.ok(model.progress.segments.every((segment) => segment.state === "done"));
  assert.equal(model.countLabel, "5 / 5 done");
  assert.deepEqual(model.signals, [{ label: "ALL CLEAR", tone: "complete" }]);
  assert.ok(model.steps.every((entry) => entry.state === "done"));
  assert.equal(model.steps[2].attempt, 2);
  assert.equal(model.steps[2].attemptLabel, "ATTEMPT 2");
  assert.equal(model.steps[2].statusText, "Done after reopen");
  assert.equal(
    model.footer,
    "A playbook, not a production line. Fix was reopened by a failing proof from /interrogate, then closed on evidence."
  );
  assert.deepEqual(model.receipt, {
    title: "The proof trail ships with the fix.",
    detail: "Interrogate kept one finding and dismissed one finding. The kept finding reopened Fix once; the proof now passes on every recorded run.",
    stats: ["5 steps done", "1 proven", "1 dismissed", "reopen closed"]
  });
  assert.equal(model.evidence.keptCount, 1);
  assert.equal(model.evidence.dismissedCount, 1);
});

test("evidence is empty until recorded, then counts and labels match each verdict", () => {
  const empty = buildPstackDeck(snapshot(setPstackPlaybook(emptyPstackState(), "bug-fix"))).evidence;
  assert.equal(empty.badge, "NO PROOF");
  assert.equal(empty.heading, "No proof ledger yet.");
  assert.match(empty.detail, /evidence action/);
  assert.equal(empty.keptCount, 0);
  assert.equal(empty.dismissedCount, 0);
  assert.equal(empty.adversaries, 0);
  assert.equal(empty.reruns, 0);
  assert.deepEqual(empty.counters, [{ label: "PROVEN", count: 0 }, { label: "DISMISSED", count: 0 }]);
  assert.equal(empty.metaLabel, "0 adversaries · 0 reruns");
  assert.equal(empty.ledgerLabel, "bug-fix · run —");
  assert.deepEqual(empty.findings, []);
  assert.equal(empty.aside, null);
  assert.equal(empty.footer, EVIDENCE_FOOTER);

  let state = setPstackPlaybook(emptyPstackState(), "bug-fix");
  state = recordPstackEvidence(state, {
    runId: "07",
    adversaries: 3,
    reruns: 1,
    findings: [
      { verdict: "kept", proof: "rerun on remount", title: "Listener survives remount", detail: "Still leaks a listener after remount." },
      { verdict: "dismissed", proof: "no repro on cold start", title: "Cold start race", detail: "No failing rerun was produced." }
    ]
  });
  let evidence = buildPstackDeck(snapshot(state)).evidence;
  assert.equal(evidence.badge, "FIX NEEDED");
  assert.equal(evidence.heading, "One finding survives a rerun.");
  assert.equal(evidence.detail, EVIDENCE_DETAIL);
  assert.equal(evidence.keptCount, 1);
  assert.equal(evidence.dismissedCount, 1);
  assert.equal(evidence.adversaries, 3);
  assert.equal(evidence.reruns, 1);
  assert.deepEqual(evidence.counters, [{ label: "PROVEN", count: 1 }, { label: "DISMISSED", count: 1 }]);
  assert.equal(evidence.metaLabel, "3 adversaries · 1 rerun");
  assert.equal(evidence.ledgerLabel, "bug-fix · run 07");
  assert.deepEqual(evidence.findings, [
    { verdict: "kept", label: "PROVEN · KEPT", proof: "rerun on remount", title: "Listener survives remount", detail: "Still leaks a listener after remount." },
    { verdict: "dismissed", label: "DISMISSED · NO REPRO", proof: "no repro on cold start", title: "Cold start race", detail: "No failing rerun was produced." }
  ]);
  assert.deepEqual(evidence.aside, {
    heading: "Back to Fix with the stronger repro.",
    detail: "The kept finding reopens the runbook. Dismissed claims leave no work behind."
  });
  assert.equal(evidence.footer, EVIDENCE_FOOTER);

  state = recordPstackEvidence(state, {
    runId: "08",
    adversaries: 2,
    reruns: 1,
    findings: [{ verdict: "dismissed", proof: "no repro", title: "Cold start race" }]
  });
  evidence = buildPstackDeck(snapshot(state)).evidence;
  assert.equal(evidence.badge, "NO PROOF");
  assert.equal(evidence.heading, "No finding survives a rerun.");
  assert.equal(evidence.keptCount, 0);
  assert.equal(evidence.dismissedCount, 1);
  assert.equal(evidence.findings[0].label, "DISMISSED · NO REPRO");
  assert.deepEqual(evidence.aside, {
    heading: "No reopening needed.",
    detail: "Every dismissed claim leaves no work behind."
  });

  state = recordPstackEvidence(state, {
    runId: "09",
    adversaries: 4,
    reruns: 2,
    findings: [
      { verdict: "kept", title: "First kept finding" },
      { verdict: "kept", title: "Second kept finding" }
    ]
  });
  evidence = buildPstackDeck(snapshot(state)).evidence;
  assert.equal(evidence.heading, "Two findings survive a rerun.");
  assert.equal(evidence.badge, "FIX NEEDED");
  assert.equal(evidence.metaLabel, "4 adversaries · 2 reruns");
});

test("held autopilot stack carries the exact verdict copy, progress, and lanes", () => {
  const state = setPstackLanes(stackState(), lanes);
  const model = buildPstackDeck(snapshot(state));

  assert.deepEqual(model.playbook, { id: "autopilot-stack", label: "AUTOPILOT STACK", name: "Autopilot stack", view: "stack" });
  assert.equal(model.kicker, "PLAYBOOK · AUTOPILOT STACK");
  assert.equal(model.state, "stack-held");
  assert.equal(model.badge, "HELD ON #151");
  assert.equal(model.tone, "held");
  assert.equal(model.heading, "Two PRs cleared. The stack holds on #151.");
  assert.equal(
    model.detail,
    "Independent verification is green for #148 and #149. #151 failed its own check, so nothing lands yet."
  );
  assert.equal(model.doneWhen, stackBook.doneWhen);
  assert.deepEqual(model.progress, {
    total: 3,
    resolved: 2,
    percent: 67,
    segments: [
      { key: "#148", state: "verified" },
      { key: "#149", state: "verified" },
      { key: "#151", state: "held" }
    ]
  });
  assert.deepEqual(model.signals, [{ label: "1 HELD", tone: "held" }]);
  assert.equal(model.countLabel, "2 / 3 verified");
  assert.deepEqual(model.steps, []);
  assert.equal(model.receipt, null);
  assert.equal(model.stack.heading, "STACK · LAND FROM ROOT");
  assert.equal(model.stack.countLabel, "2 / 3 VERIFIED");
  assert.deepEqual(model.stack.lanes, [
    { pr: "#148", state: "verified", stateLabel: "VERIFIED", title: "Add the proof ledger", detail: "Its own checks pass from the root.", meta: "3 checks · green" },
    { pr: "#149", state: "verified", stateLabel: "VERIFIED", title: "Show the held lane", detail: "Its own checks pass from the root.", meta: "2 checks · green" },
    { pr: "#151", state: "held", stateLabel: "HELD", title: "Tighten the queue copy", detail: "One check still fails.", meta: "1 check · red" }
  ]);
  assert.equal(model.footer, GREEN_FOOTER);
});

test("partly verified stack with queued lanes counts pending work and keeps the lane order", () => {
  const state = setPstackLanes(stackState("All three lanes pass from the root."), [
    { pr: "#148", state: "verified", title: "Add the proof ledger" },
    { pr: "#151", state: "queued", title: "Tighten the queue copy" }
  ]);
  const model = buildPstackDeck(snapshot(state));
  assert.equal(model.state, "in-progress");
  assert.equal(model.badge, "STACK IN PROGRESS");
  assert.equal(model.tone, "running");
  assert.equal(model.heading, "One PR cleared. Waiting on 1 lane.");
  assert.match(model.detail, /#148/);
  assert.equal(model.doneWhen, "All three lanes pass from the root.");
  assert.deepEqual(model.signals, [{ label: "1 PENDING", tone: "pending" }]);
  assert.equal(model.countLabel, "1 / 2 verified");
  assert.deepEqual(model.progress.segments, [
    { key: "#148", state: "verified" },
    { key: "#151", state: "queued" }
  ]);
  assert.deepEqual(model.stack.lanes.map((lane) => lane.stateLabel), ["VERIFIED", "QUEUED"]);
});

test("empty autopilot stack waits for lanes", () => {
  const state = setPstackPlaybook(emptyPstackState(), "autopilot-stack");
  const model = buildPstackDeck(snapshot(state));
  assert.equal(model.state, "stack-waiting");
  assert.equal(model.badge, "STACK WAITING");
  assert.equal(model.tone, "pending");
  assert.equal(model.heading, "No PRs in the stack yet.");
  assert.equal(model.detail, "Report each PR lane with its independent verdict.");
  assert.equal(model.doneWhen, stackBook.doneWhen);
  assert.deepEqual(model.progress, { total: 0, resolved: 0, percent: 0, segments: [] });
  assert.deepEqual(model.signals, []);
  assert.equal(model.countLabel, "0 / 0 verified");
  assert.equal(model.stack.heading, "STACK · LAND FROM ROOT");
  assert.equal(model.stack.countLabel, "0 / 0 VERIFIED");
  assert.deepEqual(model.stack.lanes, []);
  assert.equal(model.footer, GREEN_FOOTER);
});

test("all verified autopilot stack is complete with all lanes green", () => {
  const state = setPstackLanes(stackState(), lanes.map((lane) => ({ ...lane, state: "verified", detail: "Its own checks pass from the root.", meta: "2 checks · green" })));
  const model = buildPstackDeck(snapshot(state));
  assert.equal(model.state, "stack-verified");
  assert.equal(model.badge, "STACK VERIFIED");
  assert.equal(model.tone, "complete");
  assert.equal(model.heading, "Every PR carries its own verdict.");
  assert.equal(
    model.detail,
    "Independent verification is green for #148, #149, and #151; the full run passes from the root."
  );
  assert.equal(model.progress.total, 3);
  assert.equal(model.progress.resolved, 3);
  assert.equal(model.progress.percent, 100);
  assert.ok(model.progress.segments.every((segment) => segment.state === "verified"));
  assert.deepEqual(model.signals, [{ label: "ALL CLEAR", tone: "complete" }]);
  assert.equal(model.countLabel, "3 / 3 verified");
  assert.equal(model.stack.countLabel, "3 / 3 VERIFIED");
  assert.ok(model.stack.lanes.every((lane) => lane.stateLabel === "VERIFIED"));
  assert.equal(model.footer, GREEN_FOOTER);
});

test("malformed pstack data stays serializable with no undefined text", () => {
  const odd = {
    version: 1,
    playbook: "bug-fix",
    doneWhen: 17,
    run: {
      version: 2,
      events: [
        { seq: "x", stage: "fix", state: "running", note: 42, attempt: "2" },
        { seq: 1, stage: "not-a-step", state: "done", note: "ignored" },
        null
      ]
    },
    evidence: {
      runId: 3,
      adversaries: -1,
      reruns: "many",
      findings: [
        null,
        { verdict: "kept", proof: 7, title: 42, detail: {} },
        { verdict: "lost", title: "ignored" }
      ]
    }
  };
  const model = buildPstackDeck(snapshot(odd));
  assert.equal(model.state, "running");
  assert.equal(model.heading, "Working through Fix.");
  assert.equal(model.detail, "0 of 5 steps done · Attempt 1");
  assert.equal(model.steps[2].summary, "");
  assert.equal(model.steps[2].paragraph, bugFix.steps[2].doneWhen);
  assert.equal(model.evidence.heading, "One finding survives a rerun.");
  assert.equal(model.evidence.findings.length, 1);
  assert.deepEqual(model.evidence.findings[0], {
    verdict: "kept", label: "PROVEN · KEPT", proof: "", title: "", detail: ""
  });
  assert.doesNotMatch(JSON.stringify(model), /undefined/);

  const badBook = buildPstackDeck(snapshot({ playbook: "not-a-playbook", evidence: null, lanes: "bad" }));
  assert.equal(badBook.playbook, null);
  assert.equal(badBook.badge, "CHOOSE A PLAYBOOK");
  assert.equal(badBook.evidence.heading, "No proof ledger yet.");
  assert.doesNotMatch(JSON.stringify(badBook), /undefined/);

  assert.equal(buildPstackDeck({ selected: ["pstack"], pstack: "garbage" }).badge, "CHOOSE A PLAYBOOK");
});

test("built client registers the PStack tab, slot, guide, and local logo", () => {
  assert.match(source, /const PSTACK_KIND = "dsh-pathway-pstack";/);
  assert.match(source, /id: "open-pstack",\s+order: 61,\s+title: \(\) => "PStack playbook deck"/);
  assert.match(source, /title: \(\) => "PStack deck"/);
  assert.match(source, /name: "sidebar\.right\.pane\.tab",\s+key: PSTACK_KIND,/);
  assert.match(source, /pstack: "#79a9e6"/);
  assert.match(source, /"pstackLogo":"data:image\/png;base64,/);
  assert.match(source, /alt: "PStack blue mascot eating fries"/);
  assert.doesNotMatch(source, /__PATHWAY_CLIENT_DATA__/);
  for (const title of ["Runbook", "Evidence"]) assert.ok(source.includes(title), title);
  assert.ok(source.includes("A playbook that fits the work. Evidence that proves it."));
  assert.ok(source.includes("POTETO METHOD · PLAYBOOK DECK"));
  assert.ok(source.includes("pstack is not on this pathway"));
});

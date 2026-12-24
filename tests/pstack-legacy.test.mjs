import test from "node:test";
import assert from "node:assert/strict";
import { buildPathway, renderPathwayPrompt } from "../pathway-data.mjs";
import { deriveBundle, emptySession, selectBundle } from "../pathway-guidance.mjs";
import {
  emptyPstackState,
  pstackSnapshot,
  recordPstackEvidence,
  recordPstackStep,
  setPstackLanes,
  setPstackPlaybook
} from "../pathway-pstack.mjs";

test("legacy pstack playbook, proof ledger, and queue APIs keep working alongside guidance", () => {
  const at = new Date("2026-12-24T10:00:00.000Z");
  let pstack = setPstackPlaybook(emptyPstackState(), "bug-fix", { doneWhen: "Repro fails before fix and passes after" });
  assert.equal(pstack.playbook, "bug-fix");
  assert.equal(pstack.doneWhen, "Repro fails before fix and passes after");
  pstack = recordPstackStep(pstack, "reproduce", "running", "Captured failing path", at);
  pstack = recordPstackStep(pstack, "reproduce", "done", "Failing repro fails before fix", new Date("2026-12-24T10:01:00.000Z"));
  pstack = recordPstackEvidence(pstack, {
    runId: "run-42",
    adversaries: 2,
    reruns: 1,
    findings: [{ verdict: "kept", proof: "rerun", title: "Race on cancel", detail: "Repro failed twice" }]
  });
  assert.equal(pstack.evidence.findings.length, 1);
  assert.equal(pstack.evidence.findings[0].title, "Race on cancel");
  const snapshot = pstackSnapshot(JSON.parse(JSON.stringify(pstack)));
  assert.equal(snapshot.playbook, "bug-fix");
  assert.equal(snapshot.evidence.runId, "run-42");
  assert.equal(snapshot.evidence.adversaries, 2);

  let stack = setPstackPlaybook(emptyPstackState(), "autopilot-stack");
  stack = setPstackLanes(stack, [{ pr: "#12", state: "verified", title: "Gate tool", detail: "Live guard passed", meta: "risk low" }]);
  assert.equal(stack.playbook, "autopilot-stack");
  assert.equal(stack.lanes[0].state, "verified");

  const route = buildPathway(["pstack"]);
  const session = selectBundle(emptySession(), "pstack", { now: at.toISOString(), note: "Started pstack at stage 1 of 7" });
  const derived = deriveBundle(route, session.events);
  assert.equal(derived.currentStage.key, "pstack:figure");
  const prompt = renderPathwayPrompt({ route, selected: ["pstack"], history: session.events, pstack: snapshot });
  assert.match(prompt, /Active playbook: bug-fix/);
  assert.match(prompt, /run-42/);
});

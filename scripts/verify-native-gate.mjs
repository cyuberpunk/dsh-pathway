import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { buildPathway, renderPathwayPrompt } from "../pathway-data.mjs";
import { deriveBundle } from "../pathway-guidance.mjs";

const file = process.argv[2] ?? join(homedir(), ".dsh", "pathway", "state.json");
const store = JSON.parse(readFileSync(file, "utf8"));
const session = Object.values(store.sessions ?? {}).find((candidate) =>
  candidate?.events?.some((event) => event.bundle === "pstack" && event.type === "blocked" && event.targetStage === "pstack:prove")
);
assert.ok(session, "live store has a pstack session with a blocked native prove-stage attempt");
const events = session.events.filter((event) => event.bundle === "pstack");
assert.equal(session.pending, null, "no pending approval remains after resolution");
const approvals = events.filter((event) => event.type === "approval");
assert.ok(approvals.some((event) => event.outcome === "requested"), "native approval was requested");
assert.ok(approvals.some((event) => event.outcome === "denied"), "native reject recorded denied");
assert.ok(events.some((event) => event.type === "skip" && event.stage === "pstack:plan"), "native approve recorded skip");
for (const skip of events.filter((event) => event.type === "skip")) {
  const index = events.indexOf(skip);
  const previous = events[index - 1];
  assert.equal(previous?.type, "approval", `skip on ${skip.stage} follows approval`);
  assert.equal(previous.outcome, "approved", `skip on ${skip.stage} follows approved`);
  assert.equal(previous.stage, skip.stage, `approval and skip share stage ${skip.stage}`);
}
const blocked = events.filter((event) => event.type === "blocked");
const routeBlocked = blocked.find((event) => event.tool === "pathway" && event.targetStage === "pstack:prove");
const skillBlocked = blocked.find((event) => event.tool === "skill" && event.targetSkill === "pstack-principle-prove-it-works");
assert.ok(routeBlocked, "pathway checkpoint on next stage was blocked");
assert.ok(skillBlocked, "skill for next stage was blocked");
assert.equal(routeBlocked.stage, "pstack:build", "pathway block is attached to active build stage");
assert.equal(skillBlocked.stage, "pstack:build", "skill block is attached to active build stage");
assert.ok(events.some((event) => event.type === "start" && event.stage === "pstack:build" && /native Reject/.test(event.note)), "active stage records the agent evidence note");

const route = buildPathway(["pstack"]);
const derived = deriveBundle(route, session.events, "pstack");
assert.equal(derived.currentStage.key, "pstack:build", "active stage stays build after rejects and approved earlier skips");
assert.equal(derived.currentStage.state, "running", "active stage is running with evidence");
assert.deepEqual(derived.stages.slice(0, 3).map((stage) => stage.state), ["skipped", "skipped", "skipped"], "only approved skips resolved earlier stages");
assert.ok(derived.stages.slice(4).every((stage) => stage.state === "pending"), "later stages remain pending and locked");
const prompt = renderPathwayPrompt({ route, history: session.events, pendingApproval: session.pending, pstack: session.pstack ?? { playbook: null } });
assert.match(prompt, /Active stage: 4\. Build with discipline \[pstack:build\] \(in progress\)\./);
assert.match(prompt, /Evidence so far: Bukti: guard pathway\/skill/);
assert.match(prompt, /5\. Prove it works \[pstack:prove\] · Verify · pending:/);
assert.doesNotMatch(prompt, /Pending approval:/);
console.log(`native gate snapshot OK: ${events.length} pstack events, ${approvals.length} approvals, ${blocked.length} blocked attempts, active ${derived.currentStage.key} (${derived.currentStage.state})`);

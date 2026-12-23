// Playbooks are the working routes pstack picks per task, not a second production line.
export const PSTACK_PLAYBOOKS = Object.freeze([
  Object.freeze({
    id: "bug-fix",
    label: "BUG FIX",
    name: "Bug fix",
    view: "runbook",
    description: "A bug is reported, or a runtime symptom needs a root cause and a proven fix.",
    doneWhen: "The original repro passes on the same surface, and neighboring behavior stays green.",
    steps: Object.freeze([
      Object.freeze({
        id: "reproduce",
        label: "REPRODUCE",
        title: "Reproduce on the real surface",
        doneWhen: "The failure reproduces on the real surface, with the inputs and conditions recorded.",
        skills: Object.freeze(["pstack-how", "pstack-principle-prove-it-works"])
      }),
      Object.freeze({
        id: "investigate",
        label: "INVESTIGATE",
        title: "Trace to the first wrong step",
        doneWhen: "The first wrong step is shown with runtime evidence, not guessed from the code.",
        skills: Object.freeze(["pstack-why", "pstack-principle-fix-root-causes"])
      }),
      Object.freeze({
        id: "fix",
        label: "FIX",
        title: "Fix the cause, not the symptom",
        doneWhen: "One place changes, the root cause is removed, and a guard keeps it from returning.",
        skills: Object.freeze(["pstack-interrogate", "pstack-principle-fix-root-causes"])
      }),
      Object.freeze({
        id: "verify",
        label: "VERIFY",
        title: "Prove it on the same surface",
        doneWhen: "The original repro passes on the same surface, and neighboring behavior stays green.",
        skills: Object.freeze(["pstack-principle-prove-it-works", "pstack-tdd"])
      }),
      Object.freeze({
        id: "ship",
        label: "SHIP",
        title: "Stage commits and open the PR",
        doneWhen: "Small commits and a reviewable PR carry the evidence for the change.",
        skills: Object.freeze(["pstack-show-me-your-work", "pstack-technical-writing"])
      })
    ])
  }),
  Object.freeze({
    id: "autopilot-stack",
    label: "AUTOPILOT STACK",
    name: "Autopilot stack",
    view: "stack",
    description: "A queue of stacked PRs needing independent verdicts; nothing merges without the operator.",
    doneWhen: "Every PR has an independent verdict, and the full stack passes together from the root.",
    steps: Object.freeze([])
  })
]);

export const PSTACK_PLAYBOOK_IDS = Object.freeze(PSTACK_PLAYBOOKS.map((playbook) => playbook.id));
export const PSTACK_PLAYBOOK_BY_ID = new Map(PSTACK_PLAYBOOKS.map((playbook) => [playbook.id, playbook]));

export function pstackStepRoute(playbookId) {
  const playbook = PSTACK_PLAYBOOK_BY_ID.get(playbookId);
  if (!playbook || playbook.steps.length === 0) return null;
  return {
    id: `pstack:${playbook.id}`,
    name: `pstack · ${playbook.name}`,
    stages: playbook.steps.map((step) => ({ key: step.id, title: step.title }))
  };
}

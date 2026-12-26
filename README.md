<div align="center">

# dsh-pathway

**Guided, evidence-gated workflows for DeepSeek Harness. Pick one creator workflow per session, and Pathway keeps the agent on the current stage, locks what comes next, asks you before any skip, and records every decision in one history.**

[![Version](https://img.shields.io/badge/version-0.6.0-8fb4ff?style=flat-square)](package.json)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-local%20bundle-7dd3fc?style=flat-square)](https://github.com/cyuberpunk/dsh-pathway)
[![Runtime dependencies](https://img.shields.io/badge/runtime%20npm%20deps-none-6fd6a5?style=flat-square)](package.json)
[![License](https://img.shields.io/badge/license-MIT-f5c56b?style=flat-square)](LICENSE)

[Goal](#goal) · [Bundles](#bundles) · [How it works](#how-it-works) · [How to use it](#how-to-use-it) · [Agent tool](#agent-tool) · [Install](#install) · [State](#state-and-privacy) · [Development](#development) · [Limits](#known-limits)

<img src="docs/shots/pathway-demo.gif" alt="Pathway demo: pick a workflow, skipping asks you first, later stages stay locked, and one shared history records every decision" width="860"/>

_Guidance is not progress. Evidence moves the markers._

</div>

---

## Goal

Pathway exists to make an agent work through a task the way a careful engineer would, not the way a shortcut-seeking autocomplete would.

A session picks one creator workflow, such as Addy Osmani's ship-with-evidence pipeline or pstack's rigor-and-design route. The goal is that the agent:

1. **Works in the right stage at the right time.** The active stage, its done criteria, and its skills reach the agent through the system prompt every turn.
2. **Cannot jump ahead.** Later stages and their exclusive skills are locked by the harness gate, not by suggestion. A premature `pathway checkpoint` or `skill` call is denied and recorded.
3. **Finishes stages with evidence, not claims.** `done` requires a short evidence note from the agent, and the next stage unlocks only after the active one is resolved.
4. **Cannot skip you.** Skipping the active stage raises DSH's native approval dialog. Reject keeps the stage open; approve records the reason and marks it `Skipped - approved`.
5. **Leaves a trail.** Starts, evidence, blocks, skips, approvals, and bundle switches all land in one per-session timeline shown in History.

Progress is still agent-reported: Pathway enforces the workflow and records what the agent claims, it does not independently verify the truth of an evidence note.

## Bundles

All five bundles are available in v0.6. Each session follows one bundle at a time; switching keeps the previous bundle's progress.

| Bundle | Kind | Route | Stages | Skills | Preset |
| --- | --- | --- | --- | --- | --- |
| **Addy Osmani** | Engineering | Define, spec, build incrementally, verify in a browser, review, ship | 6 | 25 | `pathway-addy` |
| **Superpowers** | Disciplined delivery | Brainstorm, plan, isolate, execute with TDD, verify, review, finish the branch | 7 | 13 | `pathway-superpowers` |
| **Matt Pocock** | Skill chain | Grill, spec, tickets, implement, review, retro | 6 | 27 | `pathway-matt` |
| **pstack** | Rigor and design | Figure it out, model the domain, plan verifiable units, build, prove, review, ship | 7 | 30 | `pathway-pstack` |
| **Emil Kowalski** | Design engineering | Research, direction, build with craft, motion, stress, polish | 6 | 21 | `pathway-emil` |

## How it works

### One bundle drives four surfaces

| Surface | What it does | Who reads it |
| --- | --- | --- |
| System prompt section | Names the active bundle, active stage, done criteria, locked later stages, and pending/blocked state. Rebuilt on every state change. | The agent |
| Tool gate | Guards `pathway checkpoint` and `skill` calls before they run, and settles skipped or denied skip requests. | DSH runtime |
| Composer capsule | Shows bundle, stage position, progress segments, and an attention badge above the message box. | You |
| Sidebar deck | Route tab, bundle lens, Skills, and History for the running session. | You |

### Stage lifecycle

Each bundle is a fixed ordered list of stages. A session stores an append-only `events` list, and every displayed state is derived from it.

| State | How it is reached | What it means |
| --- | --- | --- |
| `pending` | No event yet | Not started. Locked while an earlier stage is unresolved. |
| `running` | Agent calls `pathway checkpoint` with `state: "running"` | The active stage. Its skills and earlier stages' skills are allowed. |
| `done` | Agent calls `checkpoint` with `state: "done"` and an evidence note | Resolved. The next stage unlocks. |
| `skipped` | You approve the agent's `state: "skipped"` request in the native dialog | Resolved with approval. The decision and reason stay in History. |
| `blocked` | Agent calls `checkpoint` with `state: "blocked"` and a reason, or a blocked tool attempt is recorded | The agent reports it cannot proceed. Tools and skills still stay gated. |
| stale (`Needs recheck`) | A completed upstream stage is reopened | Earlier evidence stops counting until the stage is reported done again. |

### The gate

While an active stage is unfinished:

- `pathway checkpoint` for a later stage is denied before it runs, the active stage does not move, and a `blocked` event is recorded against the active stage.
- `skill` for a skill that belongs only to a later stage is denied and recorded the same way.
- `skill` for the active stage or an earlier stage stays allowed.
- Prompt instructions alone never enforce this. The denial comes from DSH's `tools/pre-execute` hook.

### Skip approval

`pathway checkpoint` with `state: "skipped"` never skips on its own. It raises an `ask` decision in DSH:

1. Pathway records `approval requested` with the agent's reason and stores a pending approval.
2. DSH shows its native approval dialog; the capsule and deck show `Approval needed`.
3. **Reject** records `approval denied`, clears the pending state, and keeps the stage active.
4. **Allow once (approve)** records `approval approved` followed by `skip`, clears the pending state, and makes the next stage available.

### One history

Every bundle writes to the same per-session `events` list. Event types are `switch`, `start`, `done`, `skip`, `blocked`, `approval`, and `evidence`. The History tab reads that single timeline and offers filters by bundle and event type.

### Interactive controls

The Route tab lets you act on the active stage without calling the tool yourself. **Start stage** moves a ready stage to `running`. **Review evidence** opens a note editor while the stage is running. **Save evidence** stores your note without completing the stage. Tick the confirmation checkbox, then choose **Confirm complete** to record the done event. If the stage changes while you edit, Pathway keeps your draft and asks you to review the latest state.

**Ask agent** adds a stage-specific message to the active chat draft. Review it and send it yourself. When the draft API is unavailable, Pathway shows the message for manual copying instead. **Resume stage** starts a blocked stage again, and **Reopen for recheck** starts a stale stage again.

When a native skip approval is pending, the Route tab offers **Approve skip** and **Keep stage required**. These buttons answer the matching Harness approval request. If no inline approval is available, review the prompt in chat.

## How to use it

### 1. Pick a workflow

Open **Pathway** beside the message box and choose one of the five bundles. The picker shows each bundle's kind, purpose, stage flow, and counts. To clear it, open the picker again and choose **Remove from session**. Switching bundles records a `switch` event and keeps both bundles' progress.

You can also start a session from a Pathway preset (`Pathway · Addy`, `Pathway · Superpowers`, `Pathway · Matt`, `Pathway · pstack`, `Pathway · Emil`). The preset loads that creator's skills and asks the agent to call `pathway status` on session start.

### 2. Send your task

Write the task in your own words. The agent receives the workflow section in its prompt and is expected to:

1. Call `pathway` with `action: "status"`.
2. Start the active stage with `action: "checkpoint"`, `state: "running"`.
3. Load the stage's listed skills and do the work.
4. Finish with `action: "checkpoint"`, `state: "done"`, and a short evidence note once the work is actually verified.
5. Continue to the next stage.

You do not have to call the tool yourself. You watch the capsule and deck while the agent reports progress.

### 3. Read the capsule and deck

The capsule above the composer shows the bundle, stage position, stage name, and progress segments. An attention badge appears only when it matters:

| Badge | Meaning | What to do |
| --- | --- | --- |
| `Approval needed` | The agent asked to skip the active stage and is waiting for your decision. | Approve or reject the native DSH dialog. |
| `Blocked` | The agent reported a blocker or a blocked attempt was recorded. | Open the deck to read what is missing; the stage has not moved. |
| `Needs recheck` | An upstream stage was reopened after later stages were marked done. | Let the agent re-verify the affected stage. |
| `Complete` | Every stage is resolved (done or approved skip). | Nothing; History holds the record. |

The sidebar deck has four tabs:

- **Route tab:** the bundle's stages, done criteria, evidence notes, and locked or resolved state. Its label varies by bundle.
- **Bundle lens:** Addy `Signals`, Superpowers `Guide`, Matt `Field guide`, pstack `Evidence`, Emil `Guide`.
- **Skills:** the skills available to the bundle. Expand a skill to read its one-line description and example request, or use **Expand all**.
- **History:** the unified timeline, the newest events at the bottom, with filters for each bundle and each event type.

### 4. Handle a skip request

When the agent decides a stage is not needed, it calls `pathway checkpoint` on the active stage with `state: "skipped"` and a reason. DSH shows a native approval dialog. The capsule shows `Approval needed`, and the deck marks the stage as waiting for your decision.

- Choose **Reject** to keep the stage active. History records the declined request; the agent is told later stages stay locked.
- Choose **Allow once** to approve. The stage is marked `Skipped - approved`, the approval and reason are written to History, and the next stage unlocks.

### 5. Review History

Open the deck's **History** tab to see every event in order. Use the bundle chips and type chips to narrow the view. Blocked attempts, approvals, and skips stay visible after they are resolved so you can see what the agent tried and what you decided.

## Agent tool

The `pathway` tool exposes six actions.

| Action | Arguments | Result |
| --- | --- | --- |
| `status` | None | Returns the active route, progress, and rendered prompt text. |
| `select` | `creators`: array of at most one bundle id | Stores or clears the session's bundle. |
| `checkpoint` | `stage`; `state`: `running`, `done`, `skipped`, or `blocked`; `note` | Records progress on the active stage. `done` requires a prior `running` and an evidence note; `skipped` asks for native approval; `blocked` requires a reason. |
| `playbook` | `playbook`: `bug-fix` or `autopilot-stack`; optional `doneWhen` | Starts a pstack playbook while pstack is active. |
| `evidence` | `runId`, `adversaries`, `reruns`, `findings` | Replaces the pstack bug-fix proof ledger. |
| `queue` | `lanes`: `{ pr, state, title, detail?, meta? }[]` | Replaces the pstack autopilot-stack PR lanes. |

Bundle ids are `addy`, `superpowers`, `matt`, `pstack`, and `emil`. Unknown ids, duplicates, and more than one id are rejected.

Example of a valid progression for a pstack session:

```json
{ "action": "status" }
{ "action": "checkpoint", "stage": "pstack:figure", "state": "running" }
{ "action": "checkpoint", "stage": "pstack:figure", "state": "done", "note": "Task classified as a bug fix; repro command listed." }
{ "action": "checkpoint", "stage": "pstack:design", "state": "running" }
```

Calling `checkpoint` on `pstack:prove` while `pstack:design` is still active is denied and recorded in History as a blocked attempt.

## Install

Pathway ships as one package with all five bundles, 151 skills, five agent presets, and the prebuilt web client. No creator bundle needs a separate install.

```sh
dsh plugin --profile web add @cyuberpunk/dsh-pathway
# or, for the desktop app profile
dsh plugin --profile desktop add @cyuberpunk/dsh-pathway
```

Restart DSH, or reload a desktop window that already runs the bundle, then open the Pathway picker beside the message box. The plugin adds five presets named `Pathway · Addy`, `Pathway · Superpowers`, `Pathway · Matt`, `Pathway · pstack`, and `Pathway · Emil`.

To update or remove it:

```sh
dsh plugin --profile web update @cyuberpunk/dsh-pathway
dsh plugin --profile web remove @cyuberpunk/dsh-pathway
```

The package requires DSH `^0.3.0-rc.5` and declares that range in `engines.dsh`.

For local development, link the checkout instead of installing from the registry:

```sh
dsh plugin --profile desktop add @cyuberpunk/dsh-pathway@link:$PWD
```

Requirements:

- A DeepSeek Harness build that supports bundle plugins, right-sidebar tabs, and the `dsh-skill-filesystem` and Cordis service APIs used here.
- Node.js with the built-in `node:test` runner for development.
- macOS is the verified environment for v0.5.

After pulling or rebuilding:

- Client changes need a rebuilt `dist/client.js` and a window reload.
- Host service changes need DSH to reload the bundle, or an app restart.

## State and privacy

State lives in `~/.dsh/pathway/state.json` (or `$DSH_HOME/pathway/state.json`). Each session holds `active`, `updatedAt`, `events`, `pending`, and `pstack`, and the file is written atomically and capped at 2000 events per session.

- Notes are capped at 400 characters and stored as plain text. Do not put secrets or credentials in checkpoint notes or evidence.
- State is local to the OS user account. Pathway makes no network calls, sends no telemetry, and has no runtime npm dependencies.
- Progress is agent-reported. The deck reports what the agent recorded and never advances a stage on its own.

## Development

GitHub Actions runs the client build check, tests with Node's coverage report, and an npm package dry run on pull requests and pushes to `main`. Coverage covers `pathway-*.mjs`; it does not measure the DSH host integration or browser UI.

To release, update the version in `package.json` on `main` and configure the repository secret `NPM_TOKEN` with permission to publish `@cyuberpunk/dsh-pathway`. In GitHub Actions, select **Release**, choose `main`, and run the workflow manually. It runs CI first, publishes to npm, and creates a GitHub release and tag from the selected commit. Merging to `main` never starts a release. If npm publishing succeeds but GitHub release creation fails, create the matching GitHub release and tag for that commit manually; npm package versions cannot be republished.

```sh
npm run build:client      # rebuild dist/client.js from client/index.js
npm test                  # node --test tests/*.test.mjs
node scripts/verify-native-gate.mjs [state.json]   # check a live store for native gate evidence
DSH_STANDARD_PRESET_PATCH=/path/to/standard.patch.yml node scripts/build.mjs   # regenerate bundled skills, presets, and cordis.patch.yml
```

The test suite covers route shapes, guidance progression, evidence and stale marking, skip approval states, blocked attempt metadata, prompt rendering, shared-history persistence, the pstack proof ledger, the built client mounting, and the npm package manifest resolving its own scoped name.

The v0.5 native gate was verified against a running DSH session with real `pathway` and `skill` calls, native Approve and Reject dialogs, and a reload, with screenshots and store snapshots kept in the verification worktree.

## Project layout

| Path | Role |
| --- | --- |
| `index.mjs` | DSH service, remote methods, `pathway` tool registration, pre/post-execute guards, system prompt section. |
| `pathway-guidance.mjs` | Session store, event derivation, stage transitions, skip approval, blocked attempts. |
| `pathway-data.mjs` | Creator routes, stages, skills, presets, prompts, summaries. |
| `pathway-pstack.mjs`, `pathway-pstack-data.mjs`, `pathway-run.mjs` | Legacy pstack playbooks, proof ledger, and PR lanes. |
| `client/index.js` | Picker, capsule, shared deck views, tabs, slots. Built into `dist/client.js`. |
| `dist/client.js` | Generated browser bundle. Do not edit by hand. |
| `scripts/` | Client build, bundle data build, and the native gate verifier. |
| `skills/`, `vendor/` | Bundled skill sources and upstream snapshots with attribution. |
| `tests/` | Behavior tests for guidance, prompts, pstack legacy APIs, and the built client. |
| `cordis.patch.yml` | Generated bundle patch with service, skill providers, and agent presets. |
| `docs/shots/` | README demo GIF and overview image. |
| `NOTES.md`, `NOTICE.md`, `ROADMAP.md`, `TODO.md` | Release notes, attribution, and open work. |

## Known limits

- Progress is agent-reported. The gate checks tool and skill calls, not the truth of an evidence note.
- The guard blocks tools and skills that belong only to later stages. A stage with no dedicated tool is enforced through the `pathway` tool.
- The README GIF is built from the v0.5 Doop design frames, not a live screen recording.
- pstack playbook actions keep the earlier proof-ledger behavior.

## License and attribution

MIT for this plugin's original code. Creator workflow content comes from the bundled, attributed sources in `skills/` and `vendor/`. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).

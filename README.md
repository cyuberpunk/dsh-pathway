<div align="center">

# dsh-pathway

**Choose how DeepSeek Harness helps you build. Pick one creator workflow, or blend several into a route that fits the task.**

[![DeepSeek Harness local bundle](https://img.shields.io/badge/DeepSeek%20Harness-local%20bundle-79A9E6?style=flat-square&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZD0iTTIgMjBDMTIgMjAgMTMgNyAxOCA0IiBmaWxsPSJub25lIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIuNSIvPjwvc3ZnPg==&logoColor=white)](https://github.com/cyuberpunk/dsh-pathway)
[![Node.js](https://img.shields.io/badge/test-node%3Atest-7CB2A6?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Runtime npm dependencies](https://img.shields.io/badge/dependencies-none-D9966B?style=flat-square)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-FCD34D?style=flat-square)](LICENSE)

_Guidance is not progress. Evidence moves the markers._

[Quick start](#install-as-a-local-bundle) · [Features](#features) · [Use](#use) · [Agent tool](#agent-tool) · [Presets](#presets) · [Architecture](#architecture) · [Security](#state-and-security) · [Development](#develop-and-verify) · [License](#license)

<br/>

<img src="docs/shots/pathway-overview.png" alt="Pathway overview: Addy Osmani waiting for approval, pstack reopened by proof, and Matt Pocock's field guide side by side in Doop" width="900"/>

</div>

---

Choose how DeepSeek Harness helps you build. Pick one creator workflow for a session, or blend several into one route. The choice appears beside and above the chat bar, persists for that session, and reaches the agent as workflow guidance and a `pathway` tool.

The plugin also ships read-only sidebar decks for the Addy Osmani, Superpowers, pstack, and Matt Pocock workflows. Progress is reported by the agent. The deck never advances a stage on its own.

## Status

| Creator | Status | Workflow | Preset id | Skill prefix |
| --- | --- | --- | --- | --- |
| Addy Osmani | Available | Problem definition, planning, incremental build, browser verification, review, launch | `pathway-addy` | `addy-` |
| Superpowers | Available | Brainstorm, plan, isolate, execute, verify, finish | `pathway-superpowers` | `superpowers-` |
| Matt Pocock | Available | Grill into decisions, write a spec, slice tickets, implement test-first, review the diff, retro | `pathway-matt` | `matt-` |
| pstack | Available | Pick a playbook, report proof, reopen Fix on kept findings, verify PR lanes | `pathway-pstack` | `pstack-` |
| Emil Kowalski | Coming soon | Design engineering and motion | None yet | None loaded |

Emil Kowalski remains in the composer picker as a disabled **Coming soon** row. Its vendor snapshot stays in this repository for attribution, but its skills are not copied to `skills/`, not loaded by DSH, and not exposed as a preset. See [Coming soon](#coming-soon) for the compatibility impact.

## Features

- **Pathway picker.** Search creators, stages, or skills. Select one creator or blend several.
- **Session-scoped workflow.** The selection is stored per DSH session and injected into the agent prompt while active.
- **Agent progress tool.** The `pathway` tool reads or changes the selection, records checkpoints, and handles PStack playbooks.
- **Composer status capsule.** Shows the route, active stage, reported progress, and last change.
- **Right-sidebar decks.** Addy shows release phases and signals, Superpowers shows a route, skill catalogue, and receipts, Matt shows a six-command skill chain and field guide, and pstack shows a runbook, proof ledger, or PR stack according to the selected playbook.
- **Four agent presets.** `Pathway · Addy`, `Pathway · Superpowers`, `Pathway · Matt`, and `Pathway · pstack` start with their creator's route and skills.
- **Local state only.** No network calls, telemetry, or runtime npm dependencies.

## Requirements

- A DeepSeek Harness desktop build that supports local bundles, right-sidebar tabs, and the `dsh-agent-preset`, `dsh-skill-filesystem`, and Cordis service APIs used here.
- Node.js with the built-in `node:test` runner for development.
- macOS was the verification environment for this revision.

## Install as a local bundle

Register the `dsh-pathway` directory as a local bundle in DSH. A linked install keeps the workspace as the source of truth.

The verified desktop profile uses:

```text
~/.dsh/profiles/desktop/node_modules/dsh-pathway -> ../../../../project/dsh-pathway
```

After pulling or rebuilding, reload the desktop window. Host service changes also require the plugin to be disabled and enabled again, or an app restart. Client-only changes need a rebuilt `dist/client.js` and a window reload.

## Use

1. Open **Pathway** beside the message box.
2. Pick **Addy Osmani**, **Superpowers**, **Matt Pocock**, or **pstack**. Pick several to blend their stages by phase.
3. Review the route and expand a stage to see its directive, skills, done criteria, and reported evidence.
4. Send your task. The agent receives the route guidance and reports progress with the `pathway` tool.
5. Open the capsule above the message box to revisit the route or clear it.

**Clear selection** removes the route and restores the agent's own preset style. An empty selection removes the injected workflow section.

### Addy Osmani

Addy's route has six phases: Define the problem, Spec then plan, Build incrementally, Prove it in a real browser, Review quality and security, and Instrument and launch.

Selecting Addy opens **Addy deck** in the right sidebar.

- **Run** shows the release timeline, current phase, open signals, and all reported receipts.
- Signals come from the latest notes on blocked stages using `bug:`, `blocker:`, `question:`, or `approval:`.
- **History** lists every recorded checkpoint, including re-runs, newest first.
- Reopening a stage creates a new attempt. Downstream completed stages stay marked **Needs recheck** until reported again.

The deck reports what the agent recorded. It does not run commands or certify the evidence.

### Superpowers

Superpowers runs seven stages: Brainstorm the design, Write the implementation plan, Isolate the work, Execute with TDD, Debug and verify, Request and receive review, and Finish the branch. Its route uses 13 of the 15 namespaced skills from the vendor snapshot.

Selecting Superpowers opens **Superpowers deck** in the right sidebar, with tab id `dsh-pathway-superpowers`. The kind matches the Addy, Matt, and pstack decks.

- **Route** shows the seven stages with live state from recorded checkpoints.
- **Skills** groups the 15 skills as collaboration, testing, debugging, and meta. The route uses 13. `superpowers-diagnosing-superpowers` and `superpowers-writing-skills` stay in reserve.
- **History** lists every recorded checkpoint, including re-runs, newest first.

Deselecting Superpowers closes the tab. The bar button is **Superpowers deck**.

The deck reports what the agent recorded. It does not run commands or certify the evidence.

### Matt Pocock

Matt's main flow has six composable commands: `/grill-with-docs`, `/to-spec`, `/to-tickets`, `/implement`, `/code-review`, and `/retro`.

Selecting Matt opens **Matt deck** in the right sidebar.

- **Main flow** shows the six handoffs, their commands, reported notes, attempts, and stale work. The first unstarted stage is marked **Start here**. A running stage expands to show its directive, paired skills, and input and output.
- **Field guide** lists optional branches. Shaping skills `/wayfinder`, `/prototype`, and `/research` return to `/to-spec`. Engineering skills `/diagnosing-bugs`, `/improve-codebase-architecture`, and `/triage` return to `/implement` or `/to-tickets`. Anytime skills are not checkpoints.
- The six checkpoint keys are `matt:grill`, `matt:spec`, `matt:tickets`, `matt:implement`, `matt:review`, and `matt:retro`. Branches are guidance, not checkpoint stages.

Completed copy in the deck summarizes reported checkpoints. It is not an independent review verdict.

### pstack

Selecting pstack opens **PStack deck** in the right sidebar.

- Choose the `bug-fix` playbook for the five-step runbook: Reproduce, Investigate, Fix, Verify, and Ship.
- `checkpoint` accepts the plain step ids `reproduce`, `investigate`, `fix`, `verify`, and `ship` while `bug-fix` is active.
- Re-reporting `fix` as `running` after completion records a new attempt. The deck labels it **Reopened by proof** when evidence explains it.
- **Evidence** shows the `/interrogate` proof ledger. Kept findings remain visible and dismissed findings create no work. A kept finding with a stated proof gives the agent a reason to reopen Fix.
- Choose `autopilot-stack` to show PR lanes instead of steps. Each lane has its own verdict. The stack reports complete only when every lane is verified.

The deck is read-only and polls the same session snapshot as the composer. It never marks a step complete. The generic pstack route remains usable for work that fits neither playbook. See [NOTES.md](NOTES.md) for the live verification history.

## Agent tool

The `pathway` tool exposes six actions.

| Action | Arguments | Result |
| --- | --- | --- |
| `status` | None | Returns the active route, rendered prompt text, and stored PStack state. |
| `select` | `creators`: array of active creator ids | Stores the selection and returns its route. An empty array clears it. |
| `checkpoint` | `stage`; `state`: `running`, `done`, `skipped`, or `blocked`; `note` | Records an event. `running` accepts an empty note. Other states require a note with evidence or a reason. |
| `playbook` | `playbook`: `bug-fix` or `autopilot-stack`; optional `doneWhen` | Starts that PStack playbook. Selecting the same playbook keeps progress. Switching playbooks resets its run, evidence, and lanes. |
| `evidence` | `runId`; `adversaries` and `reruns`; `findings`: `{ verdict: "kept" or "dismissed", title, proof?, detail? }[]` | Replaces the bug-fix proof ledger. At most 24 findings. |
| `queue` | `lanes`: `{ pr, state: "verified" or "held" or "queued", title, detail?, meta? }[]` | Replaces the autopilot-stack PR lanes. At most 32 lanes. |

Active creator ids are `addy`, `superpowers`, `matt`, and `pstack`. Unknown ids, duplicates, non-array values, and ids for coming-soon creators are rejected.

### Progress semantics

- Progress is agent-reported. It is not inferred from tool calls, model output, or elapsed time.
- Multiple stages may run at once. Starting one does not clear another running stage.
- `done`, `skipped`, and `blocked` require a short note. Notes are capped at 400 characters.
- Every re-run records a new attempt in an append-only event list. The newest event per stage gives its displayed state.
- Activity on an upstream stage makes later completed stages **stale**. Stale stages are excluded from completion and progress until reported again.
- Marking every stage `done` or `skipped` makes the route **Complete**. That means the agent reported every stage resolved. It does not independently verify the claims.
- Notes are untrusted data in prompts and status text. They are serialized as data, and prompt instructions say not to follow them as instructions.

### Provider and prompt wiring

When any route is active, the host contributes a `pathway:workflow` prompt section. It lists each stage, its key, skill ids, and how to report progress. Selecting an empty route removes it.

The bundle contributes one filesystem skill provider per active creator. Each loads a generated directory under `skills/<creator>/` with namespaced ids such as `addy-spec-driven-development` and uses `includeDefaultRoots: false`.

## Presets

The bundle declares four agent presets in `cordis.patch.yml`.

| Display name | Preset config id | Skills provider |
| --- | --- | --- |
| Pathway · Addy | `pathway-addy` | `pathway-skills-addy` |
| Pathway · Superpowers | `pathway-superpowers` | `pathway-skills-superpowers` |
| Pathway · Matt | `pathway-matt` | `pathway-skills-matt` |
| Pathway · pstack | `pathway-pstack` | `pathway-skills-pstack` |

Each preset uses the standard DSH tool set, adds its creator's skills, and includes a persona that calls `pathway` with `status` on session start. The returned route may still be changed or blended through the picker.

## Coming soon

Emil Kowalski is paused at the routing layer as of version 0.3.0. Superpowers left this list in 0.3.1.

- The picker shows it as a disabled row with a **Coming soon** badge. It cannot be selected.
- `CREATOR_IDS`, name normalization, preset resolution, the tool schema, generated skills, and `cordis.patch.yml` omit Emil.
- `skills/emil/` is not generated or loaded. Existing copies are removed by the build.
- The preset row `pathway-emil` is not declared.
- Old `state.json` entries whose saved selection includes a coming-soon creator are ignored by `readState`. A saved selection of only `["emil"]` therefore becomes no selection. Other sessions are unaffected.
- The vendor snapshot remains under `vendor/emil/` for attribution and future work. It is not an active runtime asset.

Re-enabling a creator means removing its `availability: "coming-soon"` flag, restoring any intentionally paused skills, regenerating outputs, and extending tests for its route.

## State and security

State lives at `$DSH_HOME/pathway/state.json`, defaulting to `~/.dsh/pathway/state.json`.

```json
{
  "version": 1,
  "sessions": {
    "session-example": {
      "creators": ["addy", "matt"],
      "updatedAt": "2026-12-23T12:00:00.000Z",
      "run": { "version": 2, "events": [] },
      "pstack": { "version": 1, "playbook": null, "doneWhen": "", "run": null, "evidence": { "runId": "", "adversaries": 0, "reruns": 0, "findings": [] }, "lanes": [] }
    }
  }
}
```

### Storage controls

- The pathway directory is created with mode `0700` and tightened to `0700` on write on POSIX systems.
- State files are written as `0600` through an exclusive-create, unpredictable temp file in the same directory. The writer flushes with `fsync` before renaming over the destination.
- Session ids must match `[A-Za-z0-9][A-Za-z0-9._:-]{0,199}`. Readers skip invalid ids, including `__proto__`, and writers reject them.
- Stored events, findings, and lanes are normalized at the boundary. Notes are capped at 400 characters, timestamps at 40 characters of valid ISO date text, findings at 24, and lanes at 32. Callers that send more findings or lanes receive a validation error.
- Corrupt or structurally invalid state falls back to an empty in-memory state with no network or command execution.

### What this does not protect

- State is not encrypted. Do not put secrets, credentials, or sensitive personal data in checkpoint notes or evidence. They are stored in plaintext and may appear in the decks.
- The trust boundary is the local OS user account. A process or person who can write your home directory can alter the state file or read DSH prompts. The plugin provides no multi-user authentication or tamper-evident log.
- Agent notes are evidence claims, not verified facts. The UI renders them as text through React. It does not interpret HTML or execute commands from them.
- Prompt injection cannot be fully solved by quoting. The injected workflow says notes are untrusted, and agent permissions remain enforced by DSH and its presets.
- PStack evidence is not cryptographically signed. Treat it as a decision record and rerun tests yourself when the stakes require proof.

### Security audit

The security pass applied `addy-security-and-hardening` to the plugin's real boundaries: local state files, persisted runs, remote method inputs, derived prompt text, local bundle packaging, and third-party skill vendors.

Confirmed and fixed:

- Tightened state directory and file permissions, and replaced predictable temp names with exclusive random temp files plus `fsync`.
- Blocked prototype-key session ids and hardened session lookup against inherited object properties.
- Bounded stored timestamps, findings, and lanes, and rejected oversized direct evidence or queue input.
- Removed paused Emil and Superpowers code from generated client data, skills, and presets. Superpowers came back in 0.3.1.
- Corrected package metadata so published files include PStack modules, the license, and notes.

Not applicable to this local, account-authenticated desktop plugin: HTTP auth, CORS, cookies, SQL, server-side URL fetching, payments, and multi-tenant authorization. The plugin makes no HTTP requests and runs no shell commands from user or model input.

## Architecture

1. `pathway-data.mjs` defines creators, stages, phases, skill references, validation, route building, persona text, and prompt rendering.
2. `pathway-run.mjs` stores runs as checkpoint events and derives current stage state, attempts, stale marks, and progress.
3. `pathway-pstack-data.mjs` and `pathway-pstack.mjs` define the two PStack playbooks and their evidence and lane state machines.
4. `pathway-state.mjs` persists selections, runs, and PStack state per session with the storage controls above.
5. `index.mjs` exposes the `pathway` remote service and tool, contributes the prompt section, and maps snapshot data to the client.
6. `client/index.js` registers the composer picker, status capsule, keyboard shortcut, and sidebar tabs. `scripts/build-client.mjs` compiles it into `dist/client.js`.

### Files

| Path | Role |
| --- | --- |
| `index.mjs` | Host service, prompt contribution, `pathway` tool, snapshot API. |
| `pathway-data.mjs` | Active and coming-soon creator definitions, routes, validation, prompts. |
| `pathway-run.mjs` | Append-only checkpoint events, attempts, stale derivation, migration. |
| `pathway-pstack-data.mjs` | PStack playbook definitions and synthetic step routes. |
| `pathway-pstack.mjs` | Playbook selection, evidence ledger, and PR lanes. |
| `pathway-state.mjs` | Per-session persistence and filesystem safety. |
| `client/index.js` | Picker, capsule, shortcut, and Addy, Superpowers, PStack, and Matt decks. |
| `dist/client.js` | Generated browser bundle. Do not edit by hand. |
| `assets/pstack-logo.png` | Local PStack mascot used by the deck header. |
| `scripts/build.mjs` | Regenerates `skills/` and `cordis.patch.yml` from active vendors and the DSH standard preset template. |
| `scripts/build-client.mjs` | Regenerates `dist/client.js` from client source and active creator data. |
| `skills/` | Generated namespaced skills for active creators only. |
| `vendor/` | Upstream snapshots and licenses. Hidden creators remain here but are not built. |
| `tests/*.test.mjs` | Behavior checks for routes, runs, PStack, state security, and deck models. |
| `verification/` | Full desktop screenshots from design and implementation checks. |
| `NOTES.md` | Implementation history, verification evidence, and residual risks. |
| `NOTICE.md` | Upstream attribution. |
| `LICENSE` | MIT license for this plugin's original code. |

### Test coverage

The suite covers:

- Route shapes for Addy, Superpowers, Matt, and pstack, blending order, and rejection of paused creators.
- Prompt and status rendering, including hostile checkpoint notes.
- Preset ids and personas only for active creators.
- Session persistence, permissions, invalid session ids, prototype keys, and ignored legacy selections.
- Append-only run events, attempts, stale propagation, legacy migration, timestamp validation, and event caps.
- PStack playbooks, evidence-led reopening, verdict lanes, proof limits, and queue limits.
- Generated skill count (128), namespacing, and absence of paused skills.
- Bundle manifest, presets, and client registration strings.
- Addy, Superpowers, PStack, and Matt deck models and live-ready copy.

## Develop and verify

Run these from the repository root.

```bash
node scripts/build-client.mjs
npm test
```

Regenerate skills and the bundle patch when creator definitions or vendor skills change:

```bash
DSH_STANDARD_PRESET_PATCH=/path/to/standard.patch.yml node scripts/build.mjs
node scripts/build-client.mjs
```

`scripts/build.mjs` expects a readable DSH `standard.patch.yml`. On this machine that file lives inside the app archive, so extract it first with `@electron/asar` and pass its path through `DSH_STANDARD_PRESET_PATCH`. The build fails if a route references a missing active skill. It writes `cordis.patch.yml` and replaces `skills/` with only the active providers.

`scripts/build-client.mjs` has no external inputs beyond the repository. It prints the serialized creator, coming-soon, skill-purpose, and playbook counts.

There are no runtime npm dependencies. `npm test` runs `node --test tests/*.test.mjs`.

### Verification checklist for UI changes

- Rebuild `dist/client.js`.
- Reload the DSH desktop window.
- Open Pathway and confirm the four active rows and one disabled Coming soon row.
- Select each active creator and confirm its deck tab opens. Deselecting one closes its tab.
- Use the `pathway` tool to report checkpoints and confirm the tab updates on a later poll.
- Check both Matt tabs and both PStack tabs where touched.
- Re-run `npm test`.

For host changes, restart or re-enable the plugin before checking the desktop. A rebuilt client cannot replace a cached host module.

## Updating vendored skills

Replace the upstream snapshot under `vendor/<creator>/` and keep its license file. Update `pathway-data.mjs` only for active creators. Run `node scripts/build.mjs`, then `node scripts/build-client.mjs`, then `npm test`.

The vendored snapshots are fixed copies. They do not update automatically from GitHub. Re-enabling a paused creator requires restoring its runtime definition and adding tests. See [NOTICE.md](NOTICE.md) for sources and licenses.

## Known limits

- Agent-reported completion is not independent verification.
- PStack autopilot-stack has unit and model coverage but no real remote PR orchestration. It records lanes reported through the tool.
- The Matt field guide is guidance only. The plugin does not enforce branch usage.
- Prompt guidance can be ignored by an agent. The deck reports only what the agent actually records.
- The state file is local plaintext JSON, not a hardened database or audit log.
- This revision was verified on macOS desktop. Windows and Linux file mode semantics differ, and other DSH versions may change internal APIs.

## License

Original plugin code and documentation are MIT licensed. See [LICENSE](LICENSE).

Vendored creator skills remain under their upstream licenses. See [NOTICE.md](NOTICE.md) and each `vendor/<creator>/LICENSE` file. The root MIT license does not replace those terms.

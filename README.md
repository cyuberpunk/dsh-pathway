<div align="center">

# dsh-pathway

**Guided workflows for DeepSeek Harness. Pick one creator workflow per session, and let Pathway keep the agent on the current stage, gate what comes next, and record every decision.**

[![Version](https://img.shields.io/badge/version-0.5.0-8fb4ff?style=flat-square)](package.json)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-local%20bundle-7dd3fc?style=flat-square)](https://github.com/cyuberpunk/dsh-pathway)
[![Runtime dependencies](https://img.shields.io/badge/runtime%20npm%20deps-none-6fd6a5?style=flat-square)](package.json)
[![License](https://img.shields.io/badge/license-MIT-f5c56b?style=flat-square)](LICENSE)

[Bundles](#bundles) · [How it works](#how-it-works) · [Surfaces](#surfaces) · [Agent tool](#agent-tool) · [Install](#install) · [State](#state-and-privacy) · [Development](#development) · [Limits](#known-limits)

<img src="docs/shots/pathway-demo.gif" alt="Pathway demo: pick a workflow, skipping asks you first, later stages stay locked, and one shared history records every decision" width="860"/>

_Guidance is not progress. Evidence moves the markers._

</div>

---

Pathway is a local DeepSeek Harness (DSH) bundle that turns five creator workflows into guided stages. The selected bundle drives four things at once: the agent's system prompt, the tool gate, the composer capsule, and the sidebar deck. Progress is reported by the agent through the `pathway` tool, and the gate enforces the active stage on real tool and skill calls.

## Bundles

All five bundles are available in v0.5. Each session follows one bundle at a time; switching keeps the previous bundle's progress.

| Bundle | Kind | Route | Stages | Skills | Preset |
| --- | --- | --- | --- | --- | --- |
| **Addy Osmani** | Engineering | Define, spec, build incrementally, verify in a browser, review, ship | 6 | 25 | `pathway-addy` |
| **Superpowers** | Disciplined delivery | Brainstorm, plan, isolate, execute with TDD, verify, review, finish the branch | 7 | 13 | `pathway-superpowers` |
| **Matt Pocock** | Skill chain | Grill, spec, tickets, implement, review, retro | 6 | 27 | `pathway-matt` |
| **pstack** | Rigor and design | Figure it out, model the domain, plan verifiable units, build, prove, review, ship | 7 | 30 | `pathway-pstack` |
| **Emil Kowalski** | Design engineering | Research, direction, build with craft, motion, stress, polish | 6 | 21 | `pathway-emil` |

## How it works

- **One bundle per session.** The picker is single-select. Picking another bundle records a `switch` event and starts that bundle while the previous one keeps its saved progress.
- **Stages carry evidence.** A stage is started with `state: "running"` and finished with `state: "done"` plus a short evidence note. Reopening an upstream stage marks later completed stages stale until they are reported again.
- **The gate is enforced.** While the active stage is open, a `pathway checkpoint` for a later stage, or a `skill` call whose skill belongs only to a later stage, is denied before it runs. The blocked attempt is recorded against the active stage and shown in the deck and History. Skills of the active or earlier stages stay allowed.
- **Skipping asks the user.** Calling `pathway checkpoint` with `state: "skipped"` for the active stage does not skip anything by itself. It raises DSH's native approval dialog and records an `approval requested` event. Approving records `approval approved` followed by `skip`, with the agent's reason. Rejecting records `approval denied` and keeps the stage active.
- **The prompt follows the state.** The workflow section injected into the agent prompt changes for the active stage, a pending approval, blocked attempts, attached evidence, approved skips, and the rule that later stages are locked.
- **One history.** Switch, start, done, skip, blocked, approval, and evidence events for every bundle live in one append-only per-session timeline. The History tab reads from that same timeline.

## Surfaces

| Surface | What it shows |
| --- | --- |
| Composer picker | Five bundles with kind, purpose, stage flow, and stage/skill/gate counts. Single select, remove action. |
| Composer capsule | Bundle, stage position, stage name, progress segments, and an attention badge only when approval is needed, a stage is blocked or stale, or the route is complete. |
| Sidebar deck | Shared shell with four tabs: the route, the bundle's second lens (Signals, Guide, Field guide, Evidence, or Guide), Skills, and History. |
| Approval dialog | Native DSH ask raised by a skip request, with the agent's reason and what approving does. |
| `pathway` tool | Reads and updates the active route, plus the legacy pstack proof-ledger actions. |

## Use

1. Open **Pathway** beside the message box and choose a bundle.
2. Review the route, the current stage's done criteria, and its skills in the sidebar deck.
3. Send your task. The agent receives the workflow section and reports progress with the `pathway` tool.
4. When the agent asks to skip a stage, DSH shows an approval dialog. Approve to mark the stage `Skipped - approved` and unlock the next stage, or reject to keep the stage active.
5. Watch the capsule for state changes and open **History** in the deck to review every event.

## Agent tool

The `pathway` tool exposes six actions.

| Action | Arguments | Result |
| --- | --- | --- |
| `status` | None | Returns the active route, progress, and rendered prompt text. |
| `select` | `creators`: array of at most one bundle id | Stores or clears the session's bundle. |
| `checkpoint` | `stage`; `state`: `running`, `done`, `skipped`, or `blocked`; `note` | Records progress on the active stage. `done` requires evidence; `skipped` asks for native approval; `blocked` requires a reason. |
| `playbook` | `playbook`: `bug-fix` or `autopilot-stack`; optional `doneWhen` | Starts a pstack playbook while pstack is active. |
| `evidence` | `runId`, `adversaries`, `reruns`, `findings` | Replaces the pstack bug-fix proof ledger. |
| `queue` | `lanes`: `{ pr, state, title, detail?, meta? }[]` | Replaces the pstack autopilot-stack PR lanes. |

Bundle ids are `addy`, `superpowers`, `matt`, `pstack`, and `emil`. Unknown ids, duplicates, and more than one id are rejected.

## Install

Pathway is installed as a local DSH bundle linked to this checkout, so the workspace stays the source of truth. In the verified desktop profile the link is:

```text
~/.dsh/profiles/desktop/node_modules/dsh-pathway -> <path to this checkout>
```

Requirements:

- A DeepSeek Harness desktop build with local bundle support, right-sidebar tabs, and the `dsh-skill-filesystem` / Cordis service APIs used here.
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

```sh
npm run build:client      # rebuild dist/client.js from client/index.js
npm test                  # node --test tests/*.test.mjs
node scripts/verify-native-gate.mjs [state.json]   # check a live store for native gate evidence
node scripts/build.mjs    # regenerate bundled skills and cordis.patch.yml
```

The test suite covers route shapes, guidance progression, evidence and stale marking, skip approval states, blocked attempt metadata, prompt rendering, shared-history persistence, the pstack proof ledger, and that the built client mounts.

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

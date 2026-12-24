# dsh-pathway

Pathway turns five creator workflows (Addy Osmani, Superpowers, Matt Pocock, pstack, Emil Kowalski) into guided stages for DeepSeek Harness. The selected bundle drives the agent prompt, the tool gate, the composer capsule, and the sidebar deck.

Version 0.5.0 replaces the v0.4 picker-and-decks UI with one guidance surface.

![Pathway demo — pick a workflow, skip asks you first, later stages stay locked, one shared history](docs/shots/pathway-demo.gif)

## What it does

- **One bundle at a time.** The Pathway picker is single-select. Picking another bundle starts its flow at stage 1 while the previous bundle keeps its progress. Picking an old bundle resumes its current stage.
- **Stages carry evidence.** A stage starts as `running`, ends as `done` with a short evidence note, and unlocks the next stage. A later stage cannot be reported early.
- **The gate is enforced.** While a stage is open, a `skill` call that belongs only to a later stage is blocked, and the blocked attempt is recorded against the active stage. The agent can keep working on the current stage.
- **Skipping asks the user.** A `skipped` checkpoint raises DSH's native approval dialog. Approval records `Skipped - approved` plus the reason and resolves the stage. Declining keeps the stage open and records the denial.
- **One history.** Every switch, start, done, blocked attempt, approval, and evidence event lands in the same append-only per-session history. The sidebar History tab shows a unified timeline with bundle and event-type filters and reads a bundle's progress from that timeline.

## Surfaces

| Surface | What it shows |
|---|---|
| Composer picker | Five options, each with kind, one-line purpose, its stage flow, and stage/skill/gate counts. Single select, remove action, switching keeps history. |
| Composer capsule | Bundle, stage x/y, stage name, progress segments, and an attention badge only for approval needed, blocked, needs recheck, or complete. |
| Sidebar deck | Shared shell and four tabs: Flow, a second lens per bundle (Signals, Guide, Field guide, Evidence, Guide), Skills, History. |
| Approval dialog | Native DSH ask raised by a skip request. |
| `pathway` agent tool | `status`, `select`, `checkpoint`, plus the pstack proof-ledger actions. |

## State

State lives in `~/.dsh/pathway/state.json` (or `$DSH_HOME/pathway/state.json`). Each session holds `active`, `updatedAt`, `events`, `pending`, and `pstack`. The file is rewritten atomically and capped at 2000 events per session. All bundles derive from the same event list; there is no second history.

## Install and develop

The package is installed as a local DSH bundle from this checkout.

```sh
node scripts/build-client.mjs
npm test
```

`npm test` covers progression, evidence, locked stages, switching and resuming, skip approval states, blocked-attempt metadata after reload, shared-history persistence, and that the built client mounts. Restart the DSH desktop app after changing server code so the new module and client bundle load.

## Files

| File | Role |
|---|---|
| `index.mjs` | DSH service, remote methods, tool registration, guard, system prompt section. |
| `pathway-guidance.mjs` | Session store, event derivation, stage transitions, skip approval, blocked attempts. |
| `pathway-data.mjs` | Creator routes, presets, prompts, summaries. |
| `pathway-pstack.mjs`, `pathway-pstack-data.mjs` | pstack proof ledger and playbooks. |
| `client/index.js` | Picker, capsule, shared deck views, tabs, slots. |
| `scripts/build-client.mjs` | Builds `dist/client.js`. |
| `skills/`, `vendor/` | Bundled skill sources. |

## Known limits

- Progress is agent-reported. The gate checks tool and skill calls, not the truth of an evidence note.
- The guard blocks tools and skills that belong to later stages. A stage with no dedicated tool is enforced through the `pathway` tool.
- pstack playbook actions keep the earlier proof-ledger behavior.

## License

MIT. See `LICENSE` and `NOTICE.md`. Creator workflow content comes from the bundled, attributed sources in `skills/` and `vendor/`.

(() => {
  let registeredStylesheets;
  window.__ModuleLoader__.load({
    id: "dsh-pathway",
    meta: () => ({ stylesheets: registeredStylesheets }),
    factory: (require) => {
      var module = { exports: {} };
      var exports = module.exports;
      const React = require("react");
      const { createPortal } = require("react-dom");
      const { useState, useEffect, useRef, useCallback } = React;
      const h = React.createElement;

      const DATA = __PATHWAY_CLIENT_DATA__;
      const CREATORS = DATA.creators;
      const CREATOR_BY_ID = new Map(CREATORS.map((creator) => [creator.id, creator]));
      const CREATOR_IDS = CREATORS.map((creator) => creator.id);
      const PHASE_COLOR = {
        discover: "var(--color-define)",
        shape: "var(--color-plan)",
        plan: "var(--color-plan)",
        build: "var(--color-build)",
        motion: "var(--color-build)",
        verify: "var(--color-verify)",
        review: "var(--color-review)",
        ship: "var(--color-ship)"
      };
      const ACCENTS = {
        addy: "var(--color-define)",
        superpowers: "var(--color-superpowers)",
        matt: "var(--color-matt)",
        pstack: "var(--color-pstack)",
        emil: "var(--color-emil)"
      };
      const KICKER = {
        addy: "Engineering · Release pipeline",
        superpowers: "Disciplined delivery · Route",
        matt: "Skill chain · Main flow",
        pstack: "Rigor and design · Runbook",
        emil: "Design engineering · Route"
      };
      const LENS_LABEL = { addy: "Signals", superpowers: "Guide", matt: "Field guide", pstack: "Evidence", emil: "Guide" };
      const REMOTE_PACKAGE = "dsh-pathway";
      const PATHWAY_SERVICE = "pathway";
      const DECK_KINDS = { addy: "pathway-deck-addy", superpowers: "pathway-deck-superpowers", matt: "pathway-deck-matt", pstack: "pathway-deck-pstack", emil: "pathway-deck-emil" };

      function codec(typeSymbol, parse) {
        return { mode: "strict", typeSymbol, create: () => ({ parse }), decode: parse };
      }
      function parameter(name, typeSymbol, parse) {
        return { name, wire: name, source: "json", codec: codec(typeSymbol, parse) };
      }
      function directMethods(service) {
        return function method(methodName, result, parameters = []) {
          return {
            id: `${REMOTE_PACKAGE}#${service}/${methodName}`,
            service,
            namespace: service,
            method: methodName,
            invocation: { kind: "direct" },
            parameters,
            result,
            input() {
              return {
                create: () => ({
                  parse(value) {
                    if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("the method input must be an object");
                    const parsed = {};
                    for (const item of parameters) parsed[item.wire] = item.codec.create().parse(value[item.wire]);
                    return parsed;
                  }
                })
              };
            },
            invoke(remote, input) {
              const namespace = Reflect.get(remote, service);
              return namespace[methodName](...parameters.map((item) => input[item.wire]));
            }
          };
        };
      }
      function remoteInfo(descriptors) {
        return {
          package: REMOTE_PACKAGE,
          descriptors,
          methods: Object.fromEntries(descriptors.map((descriptor) => [`${descriptor.namespace}/${descriptor.method}`, descriptor]))
        };
      }
      function parseSessionId(value) {
        if (typeof value !== "string" || value.trim() === "") throw new TypeError("sessionId must be a non-empty string");
        return value;
      }
      function parseCreators(value) {
        if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) throw new TypeError("creators must be an array of creator ids");
        const seen = new Set();
        for (const item of value) {
          if (!CREATOR_BY_ID.has(item)) throw new TypeError(`unknown creator: ${item}`);
          if (seen.has(item)) throw new TypeError(`duplicate creator: ${item}`);
          seen.add(item);
        }
        if (seen.size > 1) throw new TypeError("Pathway follows one bundle at a time; select a single creator.");
        return CREATOR_IDS.filter((id) => seen.has(id));
      }
      function parseSnapshot(value) {
        if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("pathway result must be an object");
        if (typeof value.sessionId !== "string" || !Array.isArray(value.selected) || !Array.isArray(value.creators)) throw new TypeError("pathway result is missing sessionId, selected, or creators");
        if (value.route !== null && (typeof value.route !== "object" || !Array.isArray(value.route.stages))) throw new TypeError("pathway result route must be null or an object with stages");
        return value;
      }
      const method = directMethods(PATHWAY_SERVICE);
      const pathwayClientRemote = remoteInfo([
        method("status", codec("PathwaySnapshot", parseSnapshot), [parameter("sessionId", "PathwaySessionId", parseSessionId)]),
        method("select", codec("PathwaySnapshot", parseSnapshot), [
          parameter("sessionId", "PathwaySessionId", parseSessionId),
          parameter("creators", "PathwayCreators", parseCreators)
        ])
      ]);

      const pad = (number) => String(number).padStart(2, "0");
      const errorText = (error) => (error && typeof error.message === "string" ? error.message : String(error));
      function formatClock(value) {
        if (typeof value !== "string" || value === "") return "";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }
      function formatDay(value) {
        const date = new Date(value);
        const today = new Date();
        if (date.toDateString() === today.toDateString()) return "Today";
        return date.toLocaleDateString([], { day: "numeric", month: "short" });
      }
      function stageTitle(bundleId, key) {
        if (typeof key !== "string" || key === "") return "";
        const creator = CREATOR_BY_ID.get(bundleId);
        const stageId = key.includes(":") ? key.split(":")[1] : key;
        return creator?.stages.find((stage) => stage.id === stageId)?.title ?? (key === "pstack:prove" ? "Prove it works" : key);
      }
      function classNames(...names) {
        return names.filter(Boolean).join(" ");
      }

      function useSnapshot(sessionId, readPathway) {
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState(null);
        const alive = useRef(true);
        const requests = useRef(0);
        const readRef = useRef(readPathway);
        readRef.current = readPathway;
        const fetchSnapshot = useCallback(async ({ silent = false } = {}) => {
          const ticket = ++requests.current;
          if (!silent) setLoading(true);
          try {
            const next = await readRef.current();
            if (!alive.current || ticket !== requests.current) return;
            setSnapshot(next);
            setError(null);
          } catch (cause) {
            if (!alive.current || ticket !== requests.current) return;
            setError(errorText(cause));
          } finally {
            if (alive.current && ticket === requests.current && !silent) setLoading(false);
          }
        }, []);
        useEffect(() => {
          alive.current = true;
          fetchSnapshot();
          const tick = () => {
            if (document.visibilityState === "visible") fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          return () => {
            alive.current = false;
            clearInterval(timer);
            window.removeEventListener("focus", tick);
          };
        }, [fetchSnapshot, sessionId]);
        return { snapshot, setSnapshot, loading, error, refresh: fetchSnapshot };
      }

      function SwirlIcon({ size = 14 }) {
        return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", "aria-hidden": true },
          h("path", { d: "M12 3a9 9 0 1 0 9 9c0-3.6-2.7-5.8-5.6-5.8-2.6 0-4.4 1.8-4.4 4.3 0 2 1.5 3.4 3.3 3.4 1.5 0 2.6-1 2.6-2.4 0-1.1-.8-1.9-1.9-1.9" })
        );
      }

      function Avatar({ creatorId, initials, size = 30 }) {
        const accent = ACCENTS[creatorId] ?? "var(--color-ink-muted)";
        return h("span", { className: "pw-avatar", style: { "--accent": accent, width: size, height: size, fontSize: size <= 30 ? 10 : 11 } }, initials);
      }

      function Segments({ stages, total }) {
        const list = stages ?? [];
        return h("span", { className: "pw-segments", "aria-hidden": true },
          list.map((stage) => {
            const state = stage.state === "done" || stage.state === "skipped" ? "resolved" : stage.state === "blocked" || stage.blocked ? "blocked" : stage.state === "running" ? "running" : stage.stale ? "stale" : "pending";
            return h("span", { key: stage.key ?? stage.id, className: "pw-seg", "data-state": state });
          }),
          total > list.length ? Array.from({ length: total - list.length }, (_, index) => h("span", { key: `t${index}`, className: "pw-seg", "data-state": "pending" })) : null
        );
      }

      function stageDisplayState(stage, currentStage, status) {
        if (stage.state === "done" && stage.stale) return { label: "Needs recheck", tone: "amber" };
        if (stage.state === "skipped") return { label: "Skipped · approved", tone: "muted" };
        if (stage.state === "done") return { label: "Done", tone: "green" };
        if (stage.state === "blocked" || stage.blocked) return { label: "Blocked", tone: "red" };
        if (stage.state === "running") return { label: "In progress", tone: "running" };
        if (stage.state === "pending" && currentStage?.key === stage.key) return { label: status === "idle" ? "Start here" : "Up next", tone: "muted" };
        return { label: "Locked", tone: "muted" };
      }

      function PickerRow({ creator, active, busy, onPick }) {
        const accent = ACCENTS[creator.id];
        const lib = DATA.skillLibrary?.[creator.id];
        return h("button", {
          type: "button",
          className: "pw-pick-row",
          role: "option",
          "aria-selected": active,
          "data-accent": creator.id,
          disabled: busy,
          onClick: () => onPick(creator.id)
        },
          h(Avatar, { creatorId: creator.id, initials: creator.initials, size: 30 }),
          h("span", { className: "pw-pick-main" },
            h("span", { className: "pw-pick-top" },
              h("span", { className: "pw-pick-name" }, creator.name),
              h("span", { className: "pw-pick-kind" }, creator.kind)
            ),
            h("span", { className: "pw-pick-desc" }, creator.tagline),
            h("span", { className: "pw-pick-flow" },
              creator.stages.map((stage) => h("span", { key: stage.id, className: "pw-pick-node" },
                h("i", { className: "pw-pick-dot", style: { background: PHASE_COLOR[stage.phase] ?? "var(--color-ink-faint)" } }),
                stage.title
              ))
            ),
            h("span", { className: "pw-pick-stats" },
              h("span", null, `${creator.stages.length} stages`),
              h("span", null, `${lib?.routeCount ?? creator.stages.flatMap((stage) => stage.skills).length} skills`),
              h("span", { className: "pw-pick-gate" }, "1 approval gate")
            )
          ),
          h("span", { className: "pw-radio", "data-on": active, "aria-hidden": true }, active ? h("i", null) : null)
        );
      }

      function PathwayPickerButton({ sessionId, readPathway, selectPathway }) {
        const { snapshot, setSnapshot, refresh } = useSnapshot(sessionId, readPathway);
        const [open, setOpen] = useState(false);
        const [busy, setBusy] = useState(null);
        const [error, setError] = useState(null);
        const [pos, setPos] = useState(null);
        const buttonRef = useRef(null);
        const popRef = useRef(null);
        const activeId = snapshot?.route?.id ?? null;
        const active = activeId ? CREATOR_BY_ID.get(activeId) : null;
        const place = useCallback(() => {
          const rect = buttonRef.current?.getBoundingClientRect();
          if (!rect) return;
          const width = Math.min(468, window.innerWidth - 24);
          const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
          const below = window.innerHeight - rect.bottom;
          const above = rect.top;
          if (below >= 360 || below >= above) setPos({ left, width, top: rect.bottom + 8, maxHeight: Math.max(220, below - 16) });
          else setPos({ left, width, bottom: window.innerHeight - rect.top + 8, maxHeight: Math.max(220, above - 16) });
        }, []);
        useEffect(() => {
          if (!open) return undefined;
          place();
          refresh({ silent: true });
          const onDown = (event) => {
            if (popRef.current?.contains(event.target) || buttonRef.current?.contains(event.target)) return;
            setOpen(false);
          };
          const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
          document.addEventListener("mousedown", onDown, true);
          document.addEventListener("keydown", onKey);
          window.addEventListener("resize", place);
          window.addEventListener("scroll", place, true);
          return () => {
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
          };
        }, [open, place, refresh]);
        const choose = async (creatorId) => {
          if (busy) return;
          setBusy(creatorId);
          setError(null);
          try {
            const next = await selectPathway([creatorId]);
            setSnapshot(next);
            setOpen(false);
          } catch (cause) {
            setError(errorText(cause));
          } finally {
            setBusy(null);
          }
        };
        const clear = async () => {
          if (busy) return;
          setBusy("clear");
          setError(null);
          try {
            const next = await selectPathway([]);
            setSnapshot(next);
          } catch (cause) {
            setError(errorText(cause));
          } finally {
            setBusy(null);
          }
        };
        return h(React.Fragment, null,
          h("button", {
            ref: buttonRef,
            type: "button",
            className: "pw-trigger",
            "data-open": open,
            "aria-haspopup": "dialog",
            "aria-expanded": open,
            title: active ? `Pathway: ${active.name}. Click to switch workflow.` : "Pathway: pick one workflow to guide this session",
            onClick: () => setOpen((value) => !value)
          },
            h(SwirlIcon),
            h("span", null, "Pathway"),
            active ? h("span", { className: "pw-trigger-active" }, h("i", { style: { background: ACCENTS[active.id] } }), active.shortName) : null
          ),
          open && pos ? createPortal(
            h("div", {
              ref: popRef,
              className: "pw-pop",
              role: "dialog",
              "aria-label": "Pick a workflow",
              style: { left: `${pos.left}px`, width: `${pos.width}px`, ...(pos.top !== undefined ? { top: `${pos.top}px` } : { bottom: `${pos.bottom}px` }), maxHeight: `${pos.maxHeight}px` }
            },
              h("div", { className: "pw-pop-head" },
                h("div", { className: "pw-pop-title" }, "Pick a workflow"),
                h("div", { className: "pw-pop-sub" }, "One at a time. Switching keeps progress; History stays unified.")
              ),
              h("div", { className: "pw-pop-list", role: "listbox", "aria-label": "Workflows" },
                CREATORS.map((creator) => h(PickerRow, { key: creator.id, creator, active: activeId === creator.id, busy: busy !== null, onPick: choose }))
              ),
              error ? h("div", { className: "pw-error" }, error) : null,
              h("div", { className: "pw-pop-foot" },
                active ? h("button", { type: "button", className: "pw-link", disabled: busy !== null, onClick: clear }, busy === "clear" ? "Removing…" : "Remove from session") : h("span", { className: "pw-foot-muted" }, "Nothing selected yet"),
                h("span", { className: "pw-foot-muted" }, "Switching opens the deck in the sidebar")
              )
            ),
            document.body
          ) : null
        );
      }

      function PathwayDock({ sessionId, readPathway, syncDeck }) {
        const { snapshot, error } = useSnapshot(sessionId, readPathway);
        const [expanded, setExpanded] = useState(false);
        const routeId = snapshot?.route?.id ?? null;
        useEffect(() => {
          syncDeck(routeId !== null, routeId);
        }, [routeId, syncDeck]);
        if (snapshot === null || snapshot.route === null) return null;
        const route = snapshot.route;
        const bundle = snapshot.bundles?.[route.id];
        const derived = bundle ?? { stages: route.stages.map((stage) => ({ ...stage, state: "pending", stale: false })), counts: { total: route.stages.length, resolved: 0, running: 0, blocked: 0, stale: 0 }, status: "idle", percent: 0, currentStage: null };
        const accent = ACCENTS[route.id];
        const current = derived.currentStage;
        const pending = snapshot.pendingApproval;
        const total = route.stages.length;
        const resolved = derived.counts.resolved ?? 0;
        let badge = null;
        if (pending) badge = { label: "Approval needed", tone: "amber" };
        else if (derived.counts.blocked > 0 || current?.state === "blocked") badge = { label: "Blocked", tone: "red" };
        else if (derived.counts.stale > 0 || current?.stale) badge = { label: "Needs recheck", tone: "amber" };
        else if (derived.status === "complete") badge = { label: "Complete", tone: "green" };
        const stageText = current ? `${current.number}/${total} · ${current.title}` : `${total}/${total} · All stages resolved`;
        const creator = CREATOR_BY_ID.get(route.id);
        return h("div", { className: "pw-capsule-wrap", style: { "--accent": accent } },
          h("button", {
            type: "button",
            className: "pw-capsule",
            "aria-expanded": expanded,
            onClick: () => setExpanded((value) => !value)
          },
            h("span", { className: "pw-capsule-icon" }, h(SwirlIcon, { size: 15 })),
            h("span", { className: "pw-capsule-name" }, creator?.shortName ?? route.name),
            h("span", { className: "pw-capsule-stage" }, stageText),
            h(Segments, { stages: derived.stages, total }),
            badge ? h("span", { className: "pw-badge", "data-tone": badge.tone }, badge.label) : null,
            h("span", { className: "pw-chevron", "data-open": expanded, "aria-hidden": true }, "⌄")
          ),
          error ? h("div", { className: "pw-error pw-capsule-error" }, error) : null,
          expanded ? h("div", { className: "pw-capsule-body" },
            current ? h(React.Fragment, null,
              h("div", { className: "pw-capsule-kicker" }, `Stage ${pad(current.number)} of ${pad(total)} · ${current.phaseLabel ?? current.phase}`),
              h("div", { className: "pw-capsule-title" }, current.title),
              current.state === "running" || current.state === "blocked" || current.stale ? h(React.Fragment, null,
                h("div", { className: "pw-mini-label" }, current.state === "blocked" ? "Still required" : "Done when"),
                h("p", { className: "pw-capsule-p" }, current.doneWhen)
              ) : h(React.Fragment, null,
                h("div", { className: "pw-mini-label" }, "Done when"),
                h("p", { className: "pw-capsule-p" }, current.doneWhen)
              ),
              pending ? h("div", { className: "pw-note-amber" }, "The agent asked to skip this stage. Approve or decline in the DeepSeek Harness approval prompt.") : null
            ) : h("p", { className: "pw-capsule-p" }, "Every stage is resolved. Switch workflows or start another task."),
            h("div", { className: "pw-capsule-actions" },
              h("button", { type: "button", className: "pw-btn pw-btn-primary", onClick: () => syncDeck(true, route.id) }, "Open deck"),
              snapshot.history?.length ? h("span", { className: "pw-foot-muted" }, `${snapshot.history.length} history ${snapshot.history.length === 1 ? "entry" : "entries"}`) : null
            )
          ) : null
        );
      }

      function Gauge({ stages, total, status }) {
        void status;
        return h("div", { className: "pw-gauge" }, h(Segments, { stages, total }));
      }

      function FlowView({ creator, snapshot, derived }) {
        const route = snapshot.route;
        const current = derived.currentStage;
        const total = route.stages.length;
        const pending = snapshot.pendingApproval;
        const complete = derived.status === "complete";
        return h("div", { className: "pw-flow" },
          h("div", { className: "pw-summary" },
            h("div", { className: "pw-summary-row" },
              h("span", { className: "pw-summary-label" }, complete ? "Workflow complete" : `${derived.counts.resolved} of ${total} stages resolved`),
              h("span", { className: "pw-summary-pct" }, `${derived.percent}%`)
            ),
            h(Gauge, { stages: derived.stages, total, status: derived.status })
          ),
          current === null && !complete ? h("div", { className: "pw-empty" }, "No stage is active yet. Ask the agent to start the workflow, or wait for its next progress update.") : null,
          complete ? h("div", { className: "pw-complete" },
            h("div", { className: "pw-complete-title" }, "Every stage is resolved"),
            h("p", null, "Done and approved-skipped stages are on record. Start a new task or switch workflow; this bundle's history stays here.")
          ) : null,
          h("div", { className: "pw-stages" },
            derived.stages.map((stage) => {
              const display = stageDisplayState(stage, current, derived.status);
              const activeCard = current?.key === stage.key;
              const accentPhase = PHASE_COLOR[stage.phase] ?? "var(--color-ink-faint)";
              const blockedAttempt = activeCard && (stage.blocked || stage.state === "blocked");
              return h("article", {
                key: stage.key,
                className: classNames("pw-stage", activeCard && "is-active"),
                "data-state": stageDisplayState(stage, current, derived.status).tone,
                "data-phase": stage.phase,
                style: { "--phase": accentPhase }
              },
                h("div", { className: "pw-stage-head" },
                  h("span", { className: "pw-stage-num" }, stage.stale && (stage.state === "done" || stage.state === "skipped") ? "!" : stage.state === "done" || stage.state === "skipped" ? "✓" : pad(stage.number)),
                  h("div", { className: "pw-stage-heading" },
                    h("div", { className: "pw-stage-kicker" }, `${pad(stage.number)} · ${(stage.phaseLabel ?? stage.phase).toUpperCase()}${stage.command ? ` · ${stage.command}` : ""}`),
                    h("h3", { className: "pw-stage-title" }, stage.title)
                  ),
                  h("span", { className: "pw-badge", "data-tone": display.tone }, display.label)
                ),
                activeCard ? h("div", { className: "pw-stage-body" },
                  h("p", { className: "pw-stage-directive" }, stage.directive),
                  h("div", { className: "pw-block" },
                    h("div", { className: "pw-mini-label" }, "Done when"),
                    h("p", { className: "pw-stage-p" }, stage.doneWhen)
                  ),
                  h("div", { className: "pw-block" },
                    h("div", { className: "pw-mini-label" }, "Evidence so far"),
                    stage.note ? h("div", { className: "pw-evidence" }, stage.note) : h("div", { className: "pw-evidence is-empty" }, "No evidence attached yet. The agent must record it with the pathway tool before this stage counts as done.")
                  ),
                  pending ? h("div", { className: "pw-attempt", "data-tone": "amber" },
                    h("div", { className: "pw-attempt-history" }, "APPROVAL REQUESTED ·", ` ${formatClock(pending.at)}`),
                    h("div", { className: "pw-attempt-title" }, `Skip “${stage.title}”?`),
                    h("p", null, pending.reason ? `Agent's reason: “${pending.reason}”` : "The agent did not give a reason."),
                    h("p", { className: "pw-attempt-muted" }, "Approve or decline in the DeepSeek Harness approval prompt. Nothing moves until you decide.")
                  ) : null,
                  blockedAttempt ? h("div", { className: "pw-attempt", "data-tone": "red" },
                    h("div", { className: "pw-attempt-history" }, "BLOCKED TOOL ATTEMPT", stage.blocked?.tool ? ` · ${String(stage.blocked.tool).toUpperCase()}` : ""),
                    h("div", { className: "pw-attempt-title" }, `Still on ${pad(stage.number)} · ${stage.title}`),
                    h("p", null, stage.blocked?.note ?? "The agent tried to move ahead before this stage had evidence. Nothing after it will run yet."),
                    h("div", { className: "pw-evidence is-required" }, stage.doneWhen)
                  ) : null,
                  stage.state === "done" || stage.state === "running" ? null : null,
                  h("div", { className: "pw-next-line" },
                    h("span", null, current.key === stage.key ? "You are here" : "Active stage"),
                    h("span", { className: "pw-muted" }, `Skills: ${stage.skills.slice(0, 3).join(", ")}${stage.skills.length > 3 ? ` +${stage.skills.length - 3}` : ""}`)
                  )
                ) : stage.state === "done" || stage.state === "skipped" ? h("div", { className: "pw-stage-body is-compact" },
                  h("p", { className: "pw-stage-p" }, stage.state === "skipped" ? (stage.note ? `Skipped with your approval. ${stage.note}` : "Skipped with your approval.") : stage.note ? `Evidence · ${stage.note}` : "Done. No evidence note was recorded."),
                  stage.stale ? h("div", { className: "pw-attempt", "data-tone": "amber" },
                    h("div", { className: "pw-attempt-title" }, "Needs recheck"),
                    h("p", null, "The code changed after this stage was recorded. Re-run the check or attach fresh evidence before treating it as done."),
                    h("div", { className: "pw-evidence is-required" }, stage.doneWhen)
                  ) : null,
                  h("div", { className: "pw-stage-skills" }, stage.skills.slice(0, 4).map((id) => h("span", { key: id, className: "pw-skill-chip" }, id)))
                ) : h("div", { className: "pw-stage-body is-compact" },
                  stage.state === "blocked" || stage.blocked ? h("p", { className: "pw-stage-p" }, stage.blocked?.note ?? "Blocked. The agent reported a blocker and cannot continue without help.") : null,
                  h("p", { className: "pw-stage-p pw-muted" }, activeCard ? "" : `Locked until ${pad(stage.number - 1)} is finished.`)
                )
              );
            })
          ),
          h("div", { className: "pw-deck-foot" },
            h("span", { className: "pw-info" }, "i"),
            h("span", null, "Agent-reported progress, gated by evidence. Skipping a stage requires your approval; blocked attempts and decisions are recorded in History.")
          )
        );
      }

      function SignalsLens({ snapshot, derived }) {
        const events = snapshot.history ?? [];
        const bundleEvents = events.filter((event) => event.bundle === snapshot.route.id);
        const open = bundleEvents.filter((event) => event.type === "blocked" || (event.type === "approval" && event.outcome === "requested")).slice(-3).reverse();
        const resolved = bundleEvents.filter((event) => event.type === "approval" && (event.outcome === "approved" || event.outcome === "denied")).slice(-3).reverse();
        const card = (event, index, isOpen) => {
          const kind = event.type === "blocked" ? "Friction" : "Approval";
          const title = event.type === "blocked" ? `Agent tried to step past “${stageTitle(event.bundle, event.stage)}”` : event.outcome === "requested" ? `Skip requested for “${stageTitle(event.bundle, event.stage)}”` : `${event.outcome === "approved" ? "Approved" : "Declined"} skip of “${stageTitle(event.bundle, event.stage)}”`;
          return h("div", { key: `${event.seq}-${index}`, className: "pw-signal", "data-open": isOpen },
            h("div", { className: "pw-signal-meta" }, `${kind.toUpperCase()} · ${formatClock(event.at)}`),
            h("div", { className: "pw-signal-title" }, title),
            h("p", null, event.note || (event.type === "blocked" ? "The next stage stayed locked." : "No note was recorded.")),
            h("div", { className: "pw-signal-foot" }, h("span", null, `Linked to ${stageTitle(event.bundle, event.stage)}`), h("span", null, isOpen ? "Needs attention" : "Resolved"))
          );
        };
        return h("div", { className: "pw-lens" },
          h("div", { className: "pw-lens-head" },
            h("h3", null, "Open signals"),
            h("span", { className: "pw-muted" }, `${open.length} open · ${resolved.length} resolved`)
          ),
          h("p", { className: "pw-lens-note" }, "Facts raised by you or the agent during the run. A signal never changes the route by itself; it stays linked to the stage where it surfaced."),
          open.length === 0 && resolved.length === 0 ? h("div", { className: "pw-empty" }, "No signals yet. A blocked attempt or an approval request appears here as soon as it happens.") : null,
          open.map((event, index) => card(event, index, true)),
          resolved.map((event, index) => card(event, index, false))
        );
      }

      function EvidenceLens({ snapshot }) {
        const pstack = snapshot.pstack;
        const evidence = pstack?.evidence ?? { runId: "", adversaries: 0, reruns: 0, findings: [] };
        const findings = Array.isArray(evidence.findings) ? evidence.findings : [];
        const activePlaybook = pstack?.playbook;
        return h("div", { className: "pw-lens" },
          h("div", { className: "pw-lens-head" },
            h("h3", null, "Proof ledger"),
            h("span", { className: "pw-muted" }, `${findings.length} ${findings.length === 1 ? "finding" : "findings"} · ${evidence.adversaries ?? 0} adversaries · ${evidence.reruns ?? 0} reruns`)
          ),
          h("p", { className: "pw-lens-note" }, "Evidence is separate from claims. Entries here come from the agent's proof ledger; the active stage stays on Prove it works until this is filled."),
          evidence.runId ? h("div", { className: "pw-kv" }, h("span", null, "Run"), h("code", null, evidence.runId)) : null,
          evidence.doneWhen ? h("div", { className: "pw-kv" }, h("span", null, "Done when"), h("span", null, evidence.doneWhen)) : null,
          activePlaybook ? h("div", { className: "pw-kv" }, h("span", null, "Playbook"), h("code", null, activePlaybook)) : null,
          findings.length === 0 ? h("div", { className: "pw-empty" }, "No findings recorded yet. The agent fills this ledger with the pathway tool's evidence action.") : findings.map((finding, index) => h("div", { key: index, className: "pw-signal", "data-open": finding.verdict === "kept" },
            h("div", { className: "pw-signal-meta" }, `${String(finding.verdict).toUpperCase()}${finding.proof ? ` · ${finding.proof}` : ""}`),
            h("div", { className: "pw-signal-title" }, finding.title),
            finding.detail ? h("p", null, finding.detail) : null
          ))
        );
      }

      function MattLens() {
        const guide = DATA.mattFieldGuide ?? { branches: [], anytime: [] };
        const branches = Array.isArray(guide.branches) ? guide.branches : [];
        return h("div", { className: "pw-lens" },
          h("div", { className: "pw-lens-head" }, h("h3", null, "Field guide"), h("span", { className: "pw-muted" }, `${branches.length} branches`)),
          h("p", { className: "pw-lens-note" }, "Side paths for work the main flow cannot carry. Each branch names when to take it, what it returns, and where it rejoins the main flow."),
          branches.map((branch, index) => h("div", { key: index, className: "pw-signal", "data-open": false },
            h("div", { className: "pw-signal-meta" }, `${String(branch.flow ?? "branch").toUpperCase()} · ${branch.command ?? ""}`),
            h("div", { className: "pw-signal-title" }, branch.when ?? branch.command ?? "Branch"),
            h("p", null, branch.returns ? `Returns: ${branch.returns}` : ""),
            branch.back ? h("div", { className: "pw-signal-foot" }, h("span", null, "Rejoins"), h("code", null, branch.back)) : null
          )),
          Array.isArray(guide.anytime) && guide.anytime.length > 0 ? h("div", { className: "pw-kv pw-kv-wrap" }, h("span", null, "Anytime"), h("span", null, guide.anytime.join(" · "))) : null
        );
      }

      function GuideLens({ creator }) {
        if (creator.id === "emil") {
          const groups = Array.isArray(DATA.emilSkillGroups) ? DATA.emilSkillGroups : [];
          return h("div", { className: "pw-lens" },
            h("div", { className: "pw-lens-head" }, h("h3", null, "How the craft groups fit"), h("span", { className: "pw-muted" }, `${groups.length} groups`)),
            h("p", { className: "pw-lens-note" }, "The route tells you what to do next. These groups explain which body of craft a skill belongs to, so you know what kind of help to reach for."),
            groups.map((group) => h("div", { key: group.id, className: "pw-signal", "data-open": false },
              h("div", { className: "pw-signal-meta" }, String(group.id).toUpperCase()),
              h("div", { className: "pw-signal-title" }, group.name),
              h("p", null, group.note ?? "")
            )),
            h("div", { className: "pw-kv" }, h("span", null, "Full list"), h("span", null, "Open the Skills tab for every skill in this bundle."))
          );
        }
        const lib = DATA.skillLibrary?.[creator.id];
        return h("div", { className: "pw-lens" },
          h("div", { className: "pw-lens-head" }, h("h3", null, "How this route guides"), h("span", { className: "pw-muted" }, `${creator.stages.length} stages · ${lib?.total ?? 0} skills`)),
          h("p", { className: "pw-lens-note" }, "The route is a sequence of stages with real outputs. Each stage unlocks the next only after evidence is on record; extra skills stay optional and never unlock a stage by themselves."),
          creator.stages.map((stage, index) => h("div", { key: stage.id, className: "pw-guide-step" },
            h("span", { className: "pw-guide-num", style: { "--phase": PHASE_COLOR[stage.phase] ?? "var(--color-ink-faint)" } }, pad(index + 1)),
            h("div", null,
              h("div", { className: "pw-signal-title" }, stage.title),
              h("p", null, stage.directive),
              h("div", { className: "pw-signal-foot" }, h("span", null, stage.command), h("span", null, "Done when"), h("span", { className: "pw-muted" }, stage.doneWhen))
            )
          )),
          h("div", { className: "pw-kv pw-kv-wrap" }, h("span", null, "Extras"), h("span", null, `${lib?.extraCount ?? 0} off-route skills stay available when named. See the Skills tab.`))
        );
      }

      function SkillsView({ creator }) {
        const lib = DATA.skillLibrary?.[creator.id] ?? { total: 0, routeCount: 0, extraCount: 0, groups: [], extras: [] };
        const groups = lib.groups ?? [];
        return h("div", { className: "pw-skills" },
          h("div", { className: "pw-skills-head" },
            h("div", null,
              h("h3", null, "Skills in this bundle"),
              h("p", null, "On-route skills load with their stage. Extras stay available when named; they never unlock a stage.")
            ),
            h("div", { className: "pw-skills-count" }, `${lib.total} total · ${lib.routeCount} on route · ${lib.extraCount} extra`)
          ),
          h("div", { className: "pw-skill-groups" },
            groups.map((group, index) => h("section", { key: group.stageId, className: "pw-skill-group", style: { "--phase": PHASE_COLOR[group.phase] ?? "var(--color-ink-faint)" } },
              h("div", { className: "pw-skill-group-head" },
                h("span", { className: "pw-group-dot" }),
                h("span", { className: "pw-group-index" }, pad(index + 1)),
                h("span", { className: "pw-group-title" }, group.title),
                h("span", { className: "pw-group-count" }, `${group.skills.length} ${group.skills.length === 1 ? "skill" : "skills"}`)
              ),
              group.skills.map((skill) => h("div", { key: skill.id, className: "pw-skill-row" },
                h("span", { className: "pw-skill-name" }, skill.id),
                h("span", { className: "pw-skill-tag" }, "ROUTE")
              ))
            ))
          ),
          (lib.extras?.length ?? 0) > 0 ? h("section", { className: "pw-skill-group is-extra" },
            h("div", { className: "pw-skill-group-head" },
              h("span", { className: "pw-group-dot" }),
              h("span", { className: "pw-group-title" }, "Off the route"),
              h("span", { className: "pw-group-muted" }, "Available when named"),
              h("span", { className: "pw-group-count" }, `${lib.extras.length} ${lib.extras.length === 1 ? "skill" : "skills"}`)
            ),
            lib.extras.map((skill) => h("div", { key: skill.id, className: "pw-skill-row" },
              h("span", { className: "pw-skill-name" }, skill.id),
              h("span", { className: "pw-skill-tag" }, "EXTRA")
            ))
          ) : null,
          h("div", { className: "pw-deck-foot pw-skills-foot" },
            h("span", { className: "pw-info" }, "i"),
            h("span", null, "Grouping mirrors the route, in order. The tab always answers two questions: what does this bundle load, and what is only optional?")
          )
        );
      }

      const EVENT_FILTERS = [
        ["all", "All events"],
        ["switch", "Switch"],
        ["start", "Start"],
        ["done", "Done"],
        ["skip", "Skip"],
        ["blocked", "Blocked"],
        ["approval", "Approval"],
        ["evidence", "Evidence"]
      ];

      function HistoryView({ snapshot, filters, setFilters }) {
        const scroller = useRef(null);
        const events = snapshot.history ?? [];
        const filtered = events.filter((event) => (filters.bundle === "all" || event.bundle === filters.bundle) && (filters.type === "all" || event.type === filters.type));
        useEffect(() => {
          const node = scroller.current;
          if (node) node.scrollTop = node.scrollHeight;
        }, [filtered.length, filters.bundle, filters.type]);
        const set = (patch) => setFilters((value) => ({ ...value, ...patch }));
        const typeLabel = (event) => {
          if (event.type === "approval") return { requested: "Approval requested", approved: "Approved", denied: "Declined" }[event.outcome] ?? "Approval";
          if (event.type === "start" && event.attempt > 1) return `Start · attempt ${event.attempt}`;
          if (event.type === "blocked") return "Blocked attempt";
          return { switch: "Switch", start: "Start", done: "Done", skip: "Skipped", evidence: "Evidence" }[event.type] ?? event.type;
        };
        return h("div", { className: "pw-history" },
          h("div", { className: "pw-filters" },
            h("div", { className: "pw-filter-row", role: "group", "aria-label": "Filter by bundle" },
              h("span", { className: "pw-filter-label" }, "Bundle"),
              h("button", { type: "button", className: "pw-chip", "data-on": filters.bundle === "all", onClick: () => set({ bundle: "all" }) }, "All"),
              CREATOR_IDS.map((id) => h("button", { key: id, type: "button", className: "pw-chip", "data-on": filters.bundle === id, style: { "--accent": ACCENTS[id] }, onClick: () => set({ bundle: id }) },
                h("i", { className: "pw-chip-dot" }), CREATOR_BY_ID.get(id).shortName
              ))
            ),
            h("div", { className: "pw-filter-row", role: "group", "aria-label": "Filter by event type" },
              h("span", { className: "pw-filter-label" }, "Type"),
              EVENT_FILTERS.map(([id, label]) => h("button", { key: id, type: "button", className: "pw-chip", "data-on": filters.type === id, onClick: () => set({ type: id }) }, label))
            )
          ),
          h("div", { className: "pw-history-scroll", ref: scroller },
            filtered.length === 0 ? h("div", { className: "pw-empty" }, events.length === 0 ? "No history yet. Starting a stage, recording evidence, switching bundles, and approvals all land here." : "No entries match these filters. Widen the bundle or event type.") : null,
            (() => {
              let lastDay = "";
              return filtered.map((event) => {
                const day = formatDay(event.at);
                const dayRow = day !== lastDay ? (lastDay = day, h("div", { key: `day-${day}-${event.seq}`, className: "pw-day" }, day)) : null;
                const creator = CREATOR_BY_ID.get(event.bundle);
                const accent = ACCENTS[event.bundle] ?? "var(--color-ink-muted)";
                if (event.type === "switch") {
                  const from = event.from ? CREATOR_BY_ID.get(event.from)?.shortName ?? event.from : null;
                  const to = creator?.shortName ?? event.bundle;
                  return h(React.Fragment, { key: event.seq },
                    dayRow,
                    h("div", { className: "pw-switch-row", style: { "--accent": accent } },
                      h("span", { className: "pw-switch-time" }, formatClock(event.at)),
                      h("span", { className: "pw-switch-text" }, from ? (from === to ? `Restarted ${to}` : `Switched ${from} → ${to}`) : `Started ${to}`),
                      h("span", { className: "pw-switch-note" }, event.note || "")
                    )
                  );
                }
                const stage = event.stage ? stageTitle(event.bundle, event.stage) : "";
                return h(React.Fragment, { key: event.seq },
                  dayRow,
                  h("div", { className: "pw-hist-item", "data-type": event.type, "data-outcome": event.outcome, style: { "--accent": accent } },
                    h("span", { className: "pw-hist-time" }, formatClock(event.at)),
                    h("span", { className: "pw-hist-rail" }, h("i", null)),
                    h("div", { className: "pw-hist-card" },
                      h("div", { className: "pw-hist-top" },
                        h("span", { className: "pw-hist-bundle" }, h("i", { className: "pw-hist-bundle-dot" }), creator?.shortName ?? event.bundle),
                        h("span", { className: "pw-badge", "data-tone": event.type === "blocked" || event.outcome === "denied" ? "red" : event.type === "done" || event.outcome === "approved" || event.type === "evidence" ? "green" : event.type === "approval" ? "amber" : "muted" }, typeLabel(event)),
                        stage ? h("span", { className: "pw-hist-stage" }, stage) : null
                      ),
                      event.note ? h("p", { className: "pw-hist-note" }, event.note) : null
                    )
                  )
                );
              });
            })()
          )
        );
      }

      function PathwayDeck({ sessionId, kind, readPathway, closeDeck }) {
        const bundleId = Object.keys(DECK_KINDS).find((id) => DECK_KINDS[id] === kind) ?? null;
        const { snapshot, loading, error } = useSnapshot(sessionId, readPathway);
        const [tab, setTab] = useState("flow");
        const [filters, setFilters] = useState({ bundle: "all", type: "all" });
        const routeId = snapshot?.route?.id ?? null;
        useEffect(() => {
          setTab("flow");
        }, [bundleId, routeId]);
        if (bundleId === null) return null;
        const creator = CREATOR_BY_ID.get(bundleId);
        const accent = ACCENTS[bundleId];
        const active = routeId === bundleId;
        const route = active ? snapshot.route : null;
        const derived = active ? snapshot.bundles?.[bundleId] : null;
        const tabs = [
          ["flow", { addy: "Flow", pstack: "Runbook", matt: "Main flow" }[bundleId] ?? "Route"],
          ["lens", LENS_LABEL[bundleId]],
          ["skills", "Skills"],
          ["history", "History"]
        ];
        return h("div", { className: "pw-deck", style: { "--accent": accent } },
          h("header", { className: "pw-deck-head" },
            h("div", { className: "pw-deck-top" },
              h(Avatar, { creatorId: bundleId, initials: creator.initials, size: 32 }),
              h("div", { className: "pw-deck-id" },
                h("div", { className: "pw-deck-kicker" }, KICKER[bundleId]),
                h("h2", { className: "pw-deck-name" }, creator.name)
              ),
              h("button", { type: "button", className: "pw-icon-btn", title: "Close deck", "aria-label": "Close deck", onClick: closeDeck }, "×")
            ),
            h("p", { className: "pw-deck-tagline" }, creator.tagline),
            h("div", { className: "pw-tabs", role: "tablist", "aria-label": `${creator.shortName} views` },
              tabs.map(([id, label]) => h("button", {
                key: id,
                type: "button",
                role: "tab",
                "aria-selected": tab === id,
                className: "pw-tab",
                "data-on": tab === id,
                onClick: () => { setTab(id); if (id === "history" && filters.bundle === "all" && active) setFilters({ bundle: "all", type: "all" }); }
              }, label))
            )
          ),
          error ? h("div", { className: "pw-error pw-deck-error" }, error) : null,
          loading && snapshot === null ? h("div", { className: "pw-empty" }, "Loading Pathway…") : null,
          snapshot !== null && !active ? h("div", { className: "pw-empty pw-empty-action" },
            h("div", { className: "pw-empty-title" }, `${creator.shortName} is not the active workflow`),
            h("p", null, snapshot.route ? `This session is following ${CREATOR_BY_ID.get(routeId)?.name ?? routeId}. Pick ${creator.shortName} from the Pathway button beside the composer to switch here.` : "Pick a workflow from the Pathway button beside the composer to start."),
            snapshot.history?.length ? h("button", { type: "button", className: "pw-btn", onClick: () => setTab("history") }, "View shared History") : null,
            snapshot.history?.length && tab === "history" ? h(HistoryView, { snapshot, filters, setFilters }) : null
          ) : null,
          active ? h(React.Fragment, null,
            tab === "flow" ? h(FlowView, { creator, snapshot, derived }) : null,
            tab === "lens" ? (bundleId === "addy" ? h(SignalsLens, { snapshot, derived }) : bundleId === "pstack" ? h(EvidenceLens, { snapshot }) : bundleId === "matt" ? h(MattLens, {}) : h(GuideLens, { creator })) : null,
            tab === "skills" ? h(SkillsView, { creator }) : null,
            tab === "history" ? h(HistoryView, { snapshot, filters, setFilters }) : null
          ) : null
        );
      }

      const CSS = `
.pw-trigger, .pw-capsule, .pw-pop, .pw-deck { font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif); color: var(--color-ink, #E8EDF3); -webkit-font-smoothing: antialiased; }
.pw-trigger { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 9px; border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-sm, 8px); background: transparent; color: var(--color-ink-muted, #99A3B0); font: 500 11.5px/1 var(--font-sans); cursor: pointer; }
.pw-trigger:hover, .pw-trigger[data-open="true"] { background: var(--color-panel-hover, #1C222B); color: var(--color-ink); border-color: var(--color-border-strong, #323B48); }
.pw-trigger svg { color: var(--color-pstack, #79A9E6); flex: none; }
.pw-trigger-active { display: inline-flex; align-items: center; gap: 4px; color: var(--color-ink); }
.pw-trigger-active i { width: 5px; height: 5px; border-radius: 50%; display: block; }
.pw-pop { position: fixed; z-index: 1000; display: flex; flex-direction: column; background: var(--color-panel, #111419); border: 1px solid var(--color-border-strong, #323B48); border-radius: var(--radius-lg, 16px); box-shadow: 0 20px 55px rgba(0,0,0,.45); overflow: hidden; }
.pw-pop-head { padding: 14px 16px 10px; border-bottom: 1px solid var(--color-border, #242B35); flex: none; }
.pw-pop-title { font: 600 13px/1.3 var(--font-sans); letter-spacing: -.01em; }
.pw-pop-sub { margin-top: 3px; font: 400 11.5px/1.45 var(--font-sans); color: var(--color-ink-muted); }
.pw-pop-list { overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; min-height: 0; }
.pw-pick-row { display: grid; grid-template-columns: 30px 1fr 16px; align-items: start; gap: 11px; width: 100%; padding: 10px 10px 9px; border: 0; border-radius: var(--radius-md, 12px); background: transparent; color: inherit; text-align: left; cursor: pointer; font-family: var(--font-sans); }
.pw-pick-row:hover, .pw-pick-row:focus-visible { background: var(--color-panel-hover, #1C222B); outline: none; }
.pw-pick-row[aria-selected="true"] { background: color-mix(in srgb, var(--color-emil, #E3B341) 7%, transparent); }
.pw-pick-row:disabled { opacity: .65; cursor: wait; }
.pw-avatar { flex: none; display: inline-grid; place-items: center; border-radius: var(--radius-sm, 8px); border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--color-border, #242B35)); background: color-mix(in srgb, var(--accent) 12%, var(--color-panel-raised, #161A21)); color: color-mix(in srgb, var(--accent) 82%, white); font-family: var(--font-mono); font-weight: 600; letter-spacing: .02em; box-sizing: border-box; }
.pw-pick-main { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.pw-pick-top { display: flex; align-items: baseline; gap: 8px; }
.pw-pick-name { font: 600 12.5px/1.3 var(--font-sans); color: var(--color-ink); }
.pw-pick-kind { font: 500 10px/1.3 var(--font-sans); color: var(--accent); }
.pw-pick-desc { font: 400 11.5px/1.4 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.pw-pick-flow { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; margin-top: 4px; }
.pw-pick-node { display: inline-flex; align-items: center; gap: 4px; font: 500 9.5px/1.3 var(--font-mono); color: color-mix(in srgb, var(--color-ink) 78%, transparent); white-space: nowrap; }
.pw-pick-node + .pw-pick-node::before { content: "→"; color: var(--color-ink-faint, #6C7684); margin-right: 5px; font-family: var(--font-mono); }
.pw-pick-dot { width: 5px; height: 5px; border-radius: 50%; display: block; flex: none; }
.pw-pick-stats { display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 2px; font: 500 9px/1.4 var(--font-mono); color: var(--color-ink-faint); letter-spacing: .02em; }
.pw-pick-gate { color: var(--color-approval, #C7AA70); }
.pw-radio { width: 14px; height: 14px; margin-top: 4px; border-radius: 50%; border: 1px solid var(--color-border-strong, #323B48); display: inline-grid; place-items: center; box-sizing: border-box; }
.pw-radio[data-on="true"] { border-color: var(--color-emil, #E3B341); }
.pw-radio[data-on="true"] i { width: 7px; height: 7px; border-radius: 50%; background: var(--color-emil, #E3B341); display: block; }
.pw-pop-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 16px; border-top: 1px solid var(--color-border); background: var(--color-panel-raised, #161A21); flex: none; }
.pw-link { border: 0; background: transparent; padding: 0; color: var(--color-ink); font: 500 11px/1.4 var(--font-sans); text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
.pw-link:disabled { opacity: .6; cursor: wait; }
.pw-foot-muted { font: 400 10.5px/1.4 var(--font-sans); color: var(--color-ink-faint); }
.pw-error { color: var(--color-blocker, #D78072); font: 400 11.5px/1.45 var(--font-sans); padding: 8px 12px; }
.pw-capsule-wrap { width: 100%; max-width: 760px; margin: 0 auto; box-sizing: border-box; color: var(--color-ink, #E8EDF3); }
.pw-capsule { display: flex; align-items: center; gap: 9px; width: 100%; height: 34px; padding: 0 11px; box-sizing: border-box; border: 1px solid var(--color-border, #242B35); border-radius: 11px; background: var(--color-panel, #111419); color: inherit; cursor: pointer; font-family: var(--font-sans); text-align: left; }
.pw-capsule:hover { border-color: var(--color-border-strong, #323B48); }
.pw-capsule-icon { display: inline-flex; color: var(--color-pstack, #79A9E6); flex: none; }
.pw-capsule-name { font: 600 11.5px/1 var(--font-sans); color: var(--color-ink); flex: none; }
.pw-capsule-stage { font: 400 11.5px/1 var(--font-sans); color: var(--color-ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1 1 auto; min-width: 0; }
.pw-segments { display: inline-flex; align-items: center; gap: 3px; flex: none; }
.pw-seg { width: 16px; height: 4px; border-radius: 2px; background: var(--color-border, #242B35); display: block; }
.pw-seg[data-state="resolved"] { background: var(--color-success, #85AD92); }
.pw-seg[data-state="running"] { background: var(--color-emil, #E3B341); }
.pw-seg[data-state="blocked"] { background: var(--color-blocker, #D78072); }
.pw-seg[data-state="stale"] { background: var(--color-approval, #C7AA70); }
.pw-capsule .pw-seg { width: 13px; }
.pw-badge { display: inline-flex; align-items: center; flex: none; padding: 2px 6px; border-radius: var(--radius-full, 999px); border: 1px solid var(--color-border, #242B35); font: 600 8.5px/1.35 var(--font-mono); letter-spacing: .03em; color: var(--color-ink-muted); white-space: nowrap; }
.pw-badge[data-tone="green"] { color: var(--color-success, #85AD92); border-color: color-mix(in srgb, var(--color-success, #85AD92) 32%, transparent); }
.pw-badge[data-tone="amber"] { color: var(--color-approval, #C7AA70); border-color: color-mix(in srgb, var(--color-approval, #C7AA70) 34%, transparent); }
.pw-badge[data-tone="red"] { color: var(--color-blocker, #D78072); border-color: color-mix(in srgb, var(--color-blocker, #D78072) 34%, transparent); }
.pw-badge[data-tone="running"] { color: var(--color-emil); border-color: color-mix(in srgb, var(--color-emil) 34%, transparent); }
.pw-chevron { color: var(--color-ink-faint); font-size: 12px; line-height: 1; flex: none; transition: transform .12s ease; display: inline-block; }
.pw-chevron[data-open="true"] { transform: rotate(180deg); }
.pw-capsule-body { margin-top: 4px; padding: 10px 12px 11px; background: var(--color-panel, #111419); border: 1px solid var(--color-border, #242B35); border-radius: 11px; display: flex; flex-direction: column; gap: 6px; }
.pw-capsule-kicker, .pw-mini-label { font: 600 8px/1.4 var(--font-mono); letter-spacing: .09em; text-transform: uppercase; color: var(--color-ink-faint); }
.pw-capsule-title { font: 600 12.5px/1.35 var(--font-sans); }
.pw-capsule-p { margin: 0; font: 400 11.5px/1.5 var(--font-sans); color: var(--color-ink-muted); }
.pw-note-amber { margin-top: 2px; padding: 7px 9px; border: 1px solid color-mix(in srgb, var(--color-approval, #C7AA70) 30%, transparent); border-radius: var(--radius-sm, 8px); color: var(--color-approval, #C7AA70); font: 500 11px/1.45 var(--font-sans); background: color-mix(in srgb, var(--color-approval, #C7AA70) 6%, transparent); }
.pw-capsule-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 3px; }
.pw-btn { display: inline-flex; align-items: center; justify-content: center; height: 28px; padding: 0 11px; border-radius: var(--radius-sm, 8px); border: 1px solid var(--color-border-strong, #323B48); background: var(--color-panel-raised, #161A21); color: var(--color-ink); font: 500 11px/1 var(--font-sans); cursor: pointer; }
.pw-btn:hover { background: var(--color-panel-hover, #1C222B); }
.pw-btn-primary { background: color-mix(in srgb, var(--accent) 20%, var(--color-panel-raised)); border-color: color-mix(in srgb, var(--accent) 50%, transparent); color: color-mix(in srgb, var(--accent) 70%, white); }

.pw-deck { box-sizing: border-box; display: flex; flex-direction: column; min-height: 100%; padding: 12px 13px 18px; gap: 10px; background: var(--color-panel, #111419); font-size: 12px; line-height: 1.45; color: var(--color-ink, #E8EDF3); }
.pw-deck * { box-sizing: border-box; }
.pw-deck-head { display: flex; flex-direction: column; gap: 7px; }
.pw-deck-top { display: flex; align-items: center; gap: 9px; }
.pw-deck-id { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.pw-deck-kicker { font: 600 8px/1.3 var(--font-mono); letter-spacing: .09em; text-transform: uppercase; color: var(--accent); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-deck-name { margin: 0; font: 600 15px/1.25 var(--font-sans); letter-spacing: -.01em; color: var(--color-ink); }
.pw-icon-btn { flex: none; width: 24px; height: 24px; display: grid; place-items: center; border: 0; border-radius: var(--radius-sm, 8px); background: transparent; color: var(--color-ink-faint); font: 400 16px/1 var(--font-sans); cursor: pointer; }
.pw-icon-btn:hover { background: var(--color-panel-hover, #1C222B); color: var(--color-ink); }
.pw-deck-tagline { margin: 0; font: 400 11.5px/1.45 var(--font-sans); color: var(--color-ink-muted); }
.pw-tabs { display: flex; align-items: stretch; gap: 14px; border-bottom: 1px solid var(--color-border, #242B35); margin-top: 1px; overflow-x: auto; }
.pw-tab { position: relative; flex: none; border: 0; background: transparent; padding: 0 0 7px; color: var(--color-ink-muted); font: 500 11px/1.2 var(--font-sans); cursor: pointer; white-space: nowrap; }
.pw-tab:hover { color: var(--color-ink); }
.pw-tab[data-on="true"] { color: var(--color-ink); font-weight: 600; }
.pw-tab[data-on="true"]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--accent); }
.pw-deck-error { padding: 4px 0; }
.pw-empty { border: 1px dashed var(--color-border-strong, #323B48); border-radius: var(--radius-md, 12px); padding: 11px 12px; color: var(--color-ink-muted); font: 400 11.5px/1.5 var(--font-sans); text-align: center; }
.pw-empty-action { text-align: left; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.pw-empty-title { font: 600 12.5px/1.35 var(--font-sans); color: var(--color-ink); }
.pw-empty-action p { margin: 0; }

.pw-flow, .pw-skills, .pw-lens, .pw-history { display: flex; flex-direction: column; gap: 7px; min-height: 0; }
.pw-summary { display: flex; flex-direction: column; gap: 5px; padding: 0 1px; }
.pw-summary-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.pw-summary-label { font: 500 10px/1.4 var(--font-sans); color: var(--color-ink-muted); }
.pw-summary-pct { font: 500 9.5px/1.4 var(--font-mono); color: var(--color-ink-faint); }
.pw-gauge .pw-segments { display: flex; gap: 4px; width: 100%; }
.pw-gauge .pw-seg { flex: 1 1 0; width: auto; height: 3px; }
.pw-complete { border: 1px solid color-mix(in srgb, var(--color-success, #85AD92) 30%, transparent); background: color-mix(in srgb, var(--color-success, #85AD92) 6%, transparent); border-radius: var(--radius-md, 12px); padding: 10px 11px; }
.pw-complete-title { font: 600 12px/1.35 var(--font-sans); color: var(--color-success, #85AD92); }
.pw-complete p { margin: 3px 0 0; font: 400 11.5px/1.5 var(--font-sans); color: var(--color-ink-muted); }
.pw-stages { display: flex; flex-direction: column; gap: 6px; }
.pw-stage { position: relative; border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-md, 12px); background: var(--color-panel-raised, #161A21); padding: 9px 10px; display: flex; flex-direction: column; gap: 7px; }
.pw-stage[data-state="muted"] { background: color-mix(in srgb, var(--color-panel, #111419) 55%, var(--color-panel-raised, #161A21)); opacity: .78; }
.pw-stage.is-active { border-color: color-mix(in srgb, var(--accent) 50%, var(--color-border, #242B35)); background: color-mix(in srgb, var(--accent) 4%, var(--color-panel-raised, #161A21)); opacity: 1; }
.pw-stage.is-active[data-phase="build"] { background: color-mix(in srgb, var(--color-build, #7CB2A6) 4%, var(--color-panel-raised, #161A21)); border-color: color-mix(in srgb, var(--color-build, #7CB2A6) 46%, var(--color-border)); }
.pw-stage[data-state="red"] { border-color: color-mix(in srgb, var(--color-blocker, #D78072) 45%, var(--color-border)); }
.pw-stage[data-state="amber"] { border-color: color-mix(in srgb, var(--color-approval, #C7AA70) 42%, var(--color-border)); }
.pw-stage-head { display: grid; grid-template-columns: 22px 1fr auto; align-items: center; gap: 8px; }
.pw-stage-num { width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--color-border-strong, #323B48); display: inline-grid; place-items: center; font: 600 8.5px/1 var(--font-mono); color: var(--color-ink-faint); }
.pw-stage[data-state="green"] .pw-stage-num { color: var(--color-success, #85AD92); border-color: color-mix(in srgb, var(--color-success, #85AD92) 42%, transparent); background: color-mix(in srgb, var(--color-success, #85AD92) 10%, transparent); }
.pw-stage.is-active .pw-stage-num { color: var(--phase); border-color: color-mix(in srgb, var(--phase) 55%, transparent); background: color-mix(in srgb, var(--phase) 16%, transparent); }
.pw-stage[data-state="amber"] .pw-stage-num { color: var(--color-approval, #C7AA70); border-color: color-mix(in srgb, var(--color-approval, #C7AA70) 50%, transparent); }
.pw-stage[data-state="red"] .pw-stage-num { color: var(--color-blocker, #D78072); border-color: color-mix(in srgb, var(--color-blocker, #D78072) 50%, transparent); }
.pw-stage-heading { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.pw-stage-kicker { font: 600 7.5px/1.35 var(--font-mono); letter-spacing: .075em; color: var(--color-ink-faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-stage.is-active .pw-stage-kicker { color: var(--phase); }
.pw-stage-title { margin: 0; font: 600 12px/1.3 var(--font-sans); color: var(--color-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-stage-body { display: flex; flex-direction: column; gap: 8px; padding: 0 1px 1px; }
.pw-stage-body.is-compact { gap: 6px; }
.pw-stage-directive { margin: 0; font: 400 11.5px/1.5 var(--font-sans); color: color-mix(in srgb, var(--color-ink) 86%, transparent); }
.pw-block { display: flex; flex-direction: column; gap: 4px; }
.pw-stage-p { margin: 0; font: 400 11px/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.pw-stage-p.pw-muted { color: var(--color-ink-faint); }
.pw-evidence { border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-sm, 8px); background: color-mix(in srgb, var(--color-panel, #111419) 70%, transparent); padding: 7px 9px; font: 400 11px/1.45 var(--font-sans); color: var(--color-ink); overflow-wrap: anywhere; }
.pw-evidence.is-empty { color: var(--color-ink-faint); border-style: dashed; }
.pw-evidence.is-required { color: var(--color-ink-muted); font-size: 10.5px; }
.pw-attempt { border: 1px solid color-mix(in srgb, var(--color-blocker, #D78072) 36%, transparent); background: color-mix(in srgb, var(--color-blocker, #D78072) 6%, var(--color-panel, #111419)); border-radius: var(--radius-sm, 8px); padding: 8px 9px; display: flex; flex-direction: column; gap: 5px; }
.pw-attempt[data-tone="amber"] { border-color: color-mix(in srgb, var(--color-approval, #C7AA70) 36%, transparent); background: color-mix(in srgb, var(--color-approval, #C7AA70) 6%, var(--color-panel, #111419)); }
.pw-attempt-history { font: 600 7.5px/1.4 var(--font-mono); letter-spacing: .08em; color: var(--color-ink-faint); }
.pw-attempt-title { font: 600 11.5px/1.35 var(--font-sans); color: var(--color-ink); }
.pw-attempt p { margin: 0; font: 400 11px/1.5 var(--font-sans); color: color-mix(in srgb, var(--color-ink) 84%, transparent); overflow-wrap: anywhere; }
.pw-attempt p.pw-attempt-muted { color: var(--color-ink-muted); font-size: 10.5px; }
.pw-next-line { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding-top: 6px; border-top: 1px solid var(--color-border, #242B35); font: 500 10px/1.4 var(--font-sans); color: var(--color-ink-muted); }
.pw-next-line .pw-muted { font: 400 9.5px/1.4 var(--font-mono); color: var(--color-ink-faint); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.pw-stage-skills { display: flex; flex-wrap: wrap; gap: 4px; }
.pw-skill-chip { font: 500 9px/1.35 var(--font-mono); padding: 2px 5px; border-radius: 4px; border: 1px solid var(--color-border, #242B35); color: var(--color-ink-muted); background: color-mix(in srgb, var(--color-panel, #111419) 65%, transparent); }
.pw-deck-foot { display: flex; align-items: flex-start; gap: 6px; padding-top: 9px; border-top: 1px solid var(--color-border, #242B35); color: var(--color-ink-faint); font: 400 10px/1.5 var(--font-sans); }
.pw-info { flex: none; width: 12px; height: 12px; margin-top: 1px; border-radius: 50%; border: 1px solid var(--color-border-strong, #323B48); display: inline-grid; place-items: center; font: 600 8px/1 var(--font-mono); font-style: normal; }

.pw-lens-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.pw-lens-head h3 { margin: 0; font: 600 12px/1.35 var(--font-sans); color: var(--color-ink); }
.pw-muted { font: 400 10.5px/1.45 var(--font-sans); color: var(--color-ink-faint); }
.pw-lens-note { margin: 0 0 2px; font: 400 11px/1.5 var(--font-sans); color: var(--color-ink-muted); }
.pw-signal { border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-md, 12px); background: var(--color-panel-raised, #161A21); padding: 9px 10px; display: flex; flex-direction: column; gap: 3px; }
.pw-signal[data-open="true"] { border-color: color-mix(in srgb, var(--accent) 38%, var(--color-border)); }
.pw-signal-meta { font: 600 8px/1.4 var(--font-mono); letter-spacing: .07em; color: var(--accent); }
.pw-signal-title { font: 600 11.5px/1.4 var(--font-sans); color: var(--color-ink); }
.pw-signal p { margin: 0; font: 400 11px/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.pw-signal-foot { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-top: 3px; font: 500 9.5px/1.4 var(--font-sans); color: var(--color-ink-faint); }
.pw-signal-foot code, .pw-kv code { font: 500 10px/1.4 var(--font-mono); color: var(--color-ink-muted); }
.pw-kv { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-sm, 8px); padding: 7px 9px; font: 400 11px/1.45 var(--font-sans); color: var(--color-ink-muted); }
.pw-kv > span:first-child { font: 600 8px/1.4 var(--font-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--color-ink-faint); flex: none; }
.pw-kv-wrap { align-items: flex-start; }
.pw-guide-step { display: grid; grid-template-columns: 22px 1fr; gap: 8px; border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-md, 12px); background: var(--color-panel-raised, #161A21); padding: 9px 10px; }
.pw-guide-num { width: 22px; height: 22px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--phase) 55%, transparent); color: var(--phase); display: inline-grid; place-items: center; font: 600 8px/1 var(--font-mono); }
.pw-guide-step p { margin: 3px 0 5px; font: 400 11px/1.5 var(--font-sans); color: var(--color-ink-muted); }
.pw-guide-step .pw-signal-foot { justify-content: flex-start; flex-wrap: wrap; }

.pw-skills-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-md, 12px); background: var(--color-panel-raised, #161A21); padding: 9px 10px; }
.pw-skills-head h3 { margin: 0 0 2px; font: 600 12px/1.35 var(--font-sans); }
.pw-skills-head p { margin: 0; font: 400 10.5px/1.45 var(--font-sans); color: var(--color-ink-muted); max-width: 300px; }
.pw-skills-count { flex: none; font: 500 9px/1.4 var(--font-mono); color: var(--color-ink-faint); white-space: nowrap; padding-top: 2px; }
.pw-skill-groups { display: flex; flex-direction: column; gap: 6px; }
.pw-skill-group { display: flex; flex-direction: column; gap: 4px; }
.pw-skill-group-head { display: flex; align-items: center; gap: 6px; padding: 2px 1px 1px; }
.pw-group-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--phase, var(--color-ink-faint)); flex: none; }
.pw-group-index { font: 600 8px/1.3 var(--font-mono); color: var(--color-ink-faint); }
.pw-group-title { font: 600 10px/1.35 var(--font-sans); color: var(--color-ink); }
.pw-group-count { margin-left: auto; font: 500 9px/1.35 var(--font-mono); color: var(--color-ink-faint); white-space: nowrap; }
.pw-group-muted { font: 400 9px/1.35 var(--font-sans); color: var(--color-ink-faint); }
.pw-skill-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 9px; border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-sm, 8px); background: var(--color-panel-raised, #161A21); }
.pw-skill-name { font: 500 10px/1.4 var(--font-mono); color: color-mix(in srgb, var(--color-ink) 88%, transparent); overflow-wrap: anywhere; min-width: 0; }
.pw-skill-tag { flex: none; padding: 2px 5px; border-radius: 4px; border: 1px solid var(--color-border-strong, #323B48); font: 600 7.5px/1.3 var(--font-mono); letter-spacing: .06em; color: var(--color-ink-faint); }
.pw-skill-group .pw-skill-tag:not(:empty) { color: var(--phase, var(--color-ink-muted)); border-color: color-mix(in srgb, var(--phase, var(--color-border)) 36%, transparent); }
.pw-skill-group.is-extra { margin-top: 2px; padding-top: 7px; border-top: 1px solid var(--color-border, #242B35); --phase: var(--color-ink-faint); }
.pw-skill-group.is-extra .pw-skill-tag { color: var(--color-ink-faint); border-color: var(--color-border-strong); }
.pw-skills-foot { margin-top: 2px; }

.pw-history { flex: 1 1 auto; }
.pw-filters { display: flex; flex-direction: column; gap: 6px; padding: 1px 1px 2px; }
.pw-filter-row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.pw-filter-label { width: 34px; flex: none; font: 600 8px/1.4 var(--font-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--color-ink-faint); }
.pw-chip { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border-radius: var(--radius-full, 999px); border: 1px solid var(--color-border, #242B35); background: transparent; color: var(--color-ink-muted); font: 500 10px/1 var(--font-sans); cursor: pointer; white-space: nowrap; }
.pw-chip:hover { border-color: var(--color-border-strong, #323B48); color: var(--color-ink); }
.pw-chip[data-on="true"] { color: var(--color-ink); background: color-mix(in srgb, var(--accent, var(--color-panel-hover)) 22%, var(--color-panel-raised, #161A21)); border-color: color-mix(in srgb, var(--accent, var(--color-border-strong)) 52%, var(--color-border, #242B35)); }
.pw-chip-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--accent); display: block; }
.pw-history-scroll { display: flex; flex-direction: column; gap: 5px; overflow-y: auto; max-height: 58vh; padding-right: 2px; scrollbar-width: thin; }
.pw-day { font: 600 8px/1.4 var(--font-mono); letter-spacing: .09em; text-transform: uppercase; color: var(--color-ink-faint); padding: 5px 1px 2px; }
.pw-switch-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; padding: 6px 9px; border: 1px dashed color-mix(in srgb, var(--accent) 42%, var(--color-border, #242B35)); border-radius: var(--radius-sm, 8px); background: color-mix(in srgb, var(--accent) 5%, transparent); font: 500 10px/1.45 var(--font-sans); color: color-mix(in srgb, var(--accent) 80%, white); }
.pw-switch-time { font: 600 9px/1.4 var(--font-mono); color: var(--color-ink-faint); }
.pw-switch-note { flex-basis: 100%; font: 400 10px/1.45 var(--font-sans); color: var(--color-ink-muted); }
.pw-hist-item { display: grid; grid-template-columns: 38px 12px 1fr; align-items: start; gap: 0 6px; }
.pw-hist-time { font: 500 9px/1.5 var(--font-mono); color: var(--color-ink-faint); padding-top: 7px; text-align: right; }
.pw-hist-rail { position: relative; align-self: stretch; display: flex; justify-content: center; }
.pw-hist-rail::before { content: ""; position: absolute; top: 0; bottom: -6px; width: 1px; background: var(--color-border, #242B35); }
.pw-hist-item:last-child .pw-hist-rail::before { bottom: 12px; }
.pw-hist-rail i { width: 5px; height: 5px; border-radius: 50%; background: var(--accent); margin-top: 10px; position: relative; z-index: 1; box-shadow: 0 0 0 2px var(--color-panel, #111419); }
.pw-hist-card { border: 1px solid var(--color-border, #242B35); border-radius: var(--radius-sm, 8px); background: var(--color-panel-raised, #161A21); padding: 7px 9px; display: flex; flex-direction: column; gap: 3px; margin-bottom: 1px; min-width: 0; }
.pw-hist-top { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.pw-hist-bundle { display: inline-flex; align-items: center; gap: 4px; font: 600 10px/1.4 var(--font-sans); color: var(--color-ink); }
.pw-hist-bundle-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--accent); display: block; }
.pw-hist-stage { font: 400 10px/1.4 var(--font-sans); color: var(--color-ink-muted); margin-left: auto; text-align: right; }
.pw-hist-note { margin: 0; font: 400 10.5px/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
@media (max-width: 520px) {
  .pw-cap .pw-capsule-stage { display: none; }
  .pw-skills-head { flex-direction: column; gap: 4px; }
  .pw-tabs { gap: 11px; }
  .pw-stage-head { grid-template-columns: 22px 1fr; }
  .pw-stage-head > .pw-badge { grid-column: 2; justify-self: start; }
}
@media (prefers-reduced-motion: reduce) { .pw-chevron { transition: none; } }
`;

      function Styles() {
        return h("style", null, CSS);
      }

      function decorate(Component) {
        return function PathwayStyled(props) {
          return h(React.Fragment, null, h(Styles), h(Component, props));
        };
      }

      const StyledPicker = decorate(PathwayPickerButton);
      const StyledDock = decorate(PathwayDock);
      const StyledDeck = decorate(PathwayDeck);
      const DECK_TITLES = { addy: "Addy deck", superpowers: "Superpowers deck", matt: "Matt deck", pstack: "PStack deck", emil: "Emil deck" };
      const DECK_DESCRIPTIONS = {
        addy: "Addy Osmani release pipeline: flow, signals, skills, and shared history.",
        superpowers: "Superpowers delivery route: flow, guide, skills, and shared history.",
        matt: "Matt Pocock skill chain: main flow, field guide, skills, and shared history.",
        pstack: "pstack runbook: flow, proof evidence, skills, and shared history.",
        emil: "Emil Kowalski design engineering route: flow, guide, skills, and shared history."
      };

      const inject = ["remote", "slots"];

      async function apply(ctx) {
        const disposeRemote = await ctx.remote.$mount(pathwayClientRemote);
        let pathwayRemote;
        let sidebarRight;
        ctx.inject(["remote.pathway"], (scope) => {
          pathwayRemote = scope.remote.pathway;
          return () => { pathwayRemote = undefined; };
        });
        ctx.inject(["sidebarRight"], (scope) => {
          sidebarRight = scope.sidebarRight;
          return () => { sidebarRight = undefined; };
        });
        const tabsFor = (sessionId, kind) => {
          const tabs = sidebarRight?.openTabs?.getSnapshot?.() ?? [];
          return tabs.filter((tab) => tab.sessionId === sessionId && (kind === undefined ? Object.values(DECK_KINDS).includes(tab.kind) : tab.kind === kind));
        };
        const closeDecks = (sessionId) => {
          if (!sidebarRight) return;
          for (const tab of tabsFor(sessionId)) sidebarRight.closeIn(sessionId, tab.tabId);
        };
        const syncDeck = (sessionId, wanted, bundleId) => {
          if (!sidebarRight) return;
          const kind = bundleId ? DECK_KINDS[bundleId] : null;
          const existing = kind ? tabsFor(sessionId, kind) : [];
          for (const tab of tabsFor(sessionId)) {
            if (!wanted || tab.kind !== kind) sidebarRight.closeIn(sessionId, tab.tabId);
          }
          if (wanted && kind && existing.length === 0) sidebarRight.openTabIn(sessionId, kind);
        };
        const readPathway = async (sessionId) => {
          if (pathwayRemote === undefined) throw new Error("Pathway service is not ready yet.");
          const result = await pathwayRemote.status(sessionId);
          if (!result.ok) throw result.error;
          return result.value;
        };
        const selectPathway = async (sessionId, creators) => {
          if (pathwayRemote === undefined) throw new Error("Pathway service is not ready yet.");
          const result = await pathwayRemote.select(sessionId, creators);
          if (!result.ok) throw result.error;
          syncDeck(sessionId, result.value.route !== null, result.value.route?.id ?? null);
          return result.value;
        };
        const pickerProps = (sessionId) => ({
          sessionId,
          readPathway: () => readPathway(sessionId),
          selectPathway: (creators) => selectPathway(sessionId, creators)
        });
        const dockProps = (sessionId) => ({
          sessionId,
          readPathway: () => readPathway(sessionId),
          syncDeck: (wanted, bundleId) => syncDeck(sessionId, wanted, bundleId)
        });
        const deckProps = (sessionId, kind) => ({
          sessionId,
          kind,
          readPathway: () => readPathway(sessionId),
          closeDeck: () => closeDecks(sessionId)
        });
        for (const id of CREATOR_IDS) {
          const kind = DECK_KINDS[id];
          ctx.inject(["sidebarRightTabs"], (scope) => {
            scope.effect(() => scope.sidebarRightTabs.register({
              id: kind,
              kind,
              title: () => DECK_TITLES[id],
              guide: [{ id: `open-${id}`, order: 60 + CREATOR_IDS.indexOf(id), title: () => DECK_TITLES[id], description: () => DECK_DESCRIPTIONS[id] }]
            }), `dsh-pathway.${id}.deck-tab`);
          });
          ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
            name: "sidebar.right.pane.tab",
            key: kind,
            inject: (sessionId) => deckProps(sessionId, kind)
          }, StyledDeck));
        }
        ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
          name: "conversation.input.dock",
          id: "dsh-pathway-deck",
          order: 40,
          inject: (sessionId) => dockProps(sessionId)
        }, StyledDock));
        ctx.slots.inject("conversation.input.left", () => ctx.slots.register({
          name: "conversation.input.left",
          id: "dsh-pathway-picker",
          order: 10,
          inject: (sessionId) => pickerProps(sessionId)
        }, StyledPicker));
        ctx.inject(["shortcuts"], (scope) => ctx.effect(() => scope.shortcuts.register({
          id: "dsh-pathway.open",
          label: () => "Pathway: pick a workflow",
          aliases: ["pathway", "workflow", "creator workflow"],
          defaults: {},
          run: () => {
            const button = document.querySelector(".pw-trigger");
            if (button) button.click();
          }
        }), "dsh-pathway.shortcut"));
        ctx.effect(() => () => { disposeRemote?.(); }, "dsh-pathway.remote");
        registeredStylesheets = {};
      }

      module.exports = { apply, inject };
      return module.exports;
    }
  });
})();

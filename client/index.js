(() => {
  let registeredStylesheets;
  window.__ModuleLoader__.load({
    id: "@cyuberpunk/dsh-pathway",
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
        discover: "#829CC0",
        shape: "#A499C4",
        plan: "#A499C4",
        build: "#7CB2A6",
        motion: "#7CB2A6",
        verify: "#C8AD7C",
        review: "#C395A9",
        ship: "#85AD92"
      };
      const ACCENTS = {
        addy: "#8FB0D8",
        superpowers: "#A371F7",
        matt: "#D9966B",
        pstack: "#79A9E6",
        emil: "#E3B341"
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
          window.addEventListener("pathway-change", tick);
          return () => {
            alive.current = false;
            clearInterval(timer);
            window.removeEventListener("focus", tick);
            window.removeEventListener("pathway-change", tick);
          };
        }, [fetchSnapshot, sessionId]);
        return { snapshot, setSnapshot, loading, error, refresh: fetchSnapshot };
      }

      function BrandMark() {
        return h("span", { className: "pw-brand-mark", "aria-hidden": true }, "\u2733\uFE0E");
      }

      const FRAME_META = {
        addy: {
          kicker: "Engineering · Release pipeline",
          tagline: "Spec first, build in thin slices, verify in a real browser, then ship.",
          flow: ["Define", "Spec", "Build", "Verify", "Review", "Ship"],
          lens: "Signals",
          footSkills: { build: ["addy-incremental-implementation", "addy-test-driven-development", "addy-code-simplification"] }
        },
        superpowers: {
          kicker: "Superpowers · Disciplined delivery",
          tagline: "Brainstorm, plan, isolate, test-drive, review, finish.",
          flow: ["Brainstorm", "Plan", "Isolate", "Execute", "Verify", "Review", "Finish"],
          lens: "Guide",
          footSkills: { execute: ["superpowers-test-driven-development", "superpowers-dispatching-parallel-agents"] }
        },
        matt: {
          kicker: "Matt Pocock · Skill chain",
          tagline: "Small, composable commands. Each output feeds the next.",
          flow: ["Grill", "Spec", "Tickets", "Implement", "Review", "Retro"],
          lens: "Field guide",
          footSkills: { implement: ["matt-implement", "matt-tdd"] }
        },
        pstack: {
          kicker: "pstack · Rigor and design",
          tagline: "Figure it out, model the domain, build the lever, prove it works.",
          flow: ["Figure", "Design", "Plan", "Build", "Prove", "Review", "Ship"],
          lens: "Evidence",
          footSkills: { prove: ["pstack-principle-prove-it-works", "pstack-benchmark-checklist"] }
        },
        emil: {
          kicker: "Emil Kowalski · Design engineering",
          tagline: "Taste, interface craft, and motion that earns its place.",
          flow: ["Research", "Direction", "Build", "Motion", "Stress", "Polish"],
          lens: "Guide",
          footSkills: { motion: ["emil-animate", "emil-choreograph", "emil-interrupt-ui"] }
        }
      };

      const FLOW_TAB_LABEL = { addy: "Flow", superpowers: "Route", matt: "Main flow", pstack: "Runbook", emil: "Route" };
      const EVENT_FILTERS = [["switch", "Switch"], ["start", "Start"], ["done", "Done"], ["skip", "Skip"], ["blocked", "Blocked"], ["approval", "Approval"], ["evidence", "Evidence"]];
      const BLOCKED_WHY = {
        "addy:verify": "needs a browser",
        "superpowers:isolate": "needs isolated execution",
        "matt:implement": "needs failing-check evidence",
        "pstack:prove": "no proof attached",
        "emil:stress": "needs worst-case evidence"
      };
      const EVENT_LABELS = Object.fromEntries(EVENT_FILTERS);
      const COPY = DATA.stageCopy ?? {};

      function stageShortId(stageOrKey) {
        const raw = typeof stageOrKey === "string" ? stageOrKey : (stageOrKey.id ?? stageOrKey.key ?? "");
        return String(raw).split(":").pop();
      }
      function phaseLabel(stage) {
        return stage.phaseLabel ?? (DATA.phases.find((phase) => phase.id === stage.phase)?.label ?? stage.phase);
      }
      function shortStageTitle(bundleId, stageOrKey) {
        const key = typeof stageOrKey === "string" ? stageOrKey : (stageOrKey.key ?? `${bundleId}:${stageOrKey.id}`);
        const creator = CREATOR_BY_ID.get(bundleId);
        const id = String(key).split(":").pop();
        const index = creator?.stages.findIndex((stage) => stage.id === id) ?? -1;
        return FRAME_META[bundleId]?.flow[index] ?? creator?.stages[index]?.title ?? stageTitle(bundleId, key);
      }
      function stageCopyOf(stage) {
        return COPY[stage.key] ?? { brief: stage.directive ?? "", criteria: [], blocked: undefined };
      }
      function relativeTime(value) {
        if (typeof value !== "string" || value === "") return "";
        const ms = Date.now() - new Date(value).getTime();
        if (!Number.isFinite(ms)) return "";
        if (ms < 60000) return "JUST NOW";
        const minutes = Math.floor(ms / 60000);
        if (minutes < 60) return `${minutes} MIN AGO`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours} H AGO`;
        return formatDay(value).toUpperCase();
      }
      function copiedText(text) {
        if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
        return Promise.resolve();
      }

      function Avatar({ creatorId, initials, size = 24 }) {
        const accent = ACCENTS[creatorId] ?? "#8B96A5";
        return h("span", { className: "pw-ava", style: { "--a": accent, width: size, height: size, fontSize: size <= 24 ? 9 : 10 } }, initials);
      }

      function PickerRow({ creator, active, busy, onPick }) {
        const meta = FRAME_META[creator.id];
        const lib = DATA.skillLibrary?.[creator.id];
        const accent = ACCENTS[creator.id] ?? "#8B96A5";
        return h("button", {
          type: "button",
          className: classNames("pw-opt", active && "is-on"),
          role: "option",
          "aria-selected": active,
          "data-accent": creator.id,
          style: { "--a": accent },
          disabled: busy,
          onClick: () => onPick(creator.id)
        },
          h("span", { className: "pw-opt-top" },
            h(Avatar, { creatorId: creator.id, initials: creator.initials, size: 24 }),
            h("span", { className: "pw-opt-name" }, creator.name),
            h("span", { className: "pw-opt-kind" }, creator.kind),
            h("span", { className: "pw-opt-check", "aria-hidden": true }, active ? "✓" : "")
          ),
          h("span", { className: "pw-opt-desc" }, meta.tagline),
          h("span", { className: "pw-opt-flow", "aria-hidden": true },
            creator.stages.map((stage, index) => h(React.Fragment, { key: stage.id },
              index > 0 ? h("span", { className: "pw-opt-link" }) : null,
              h("span", { className: "pw-opt-node", style: { "--c": PHASE_COLOR[stage.phase] ?? "#8B96A5" } },
                h("i", null), meta.flow[index]
              )
            ))
          ),
          h("span", { className: "pw-opt-stats" },
            h("span", { className: "pw-opt-stat" }, h("b", null, creator.stages.length), " stages"),
            h("span", { className: "pw-opt-stat" }, h("b", null, lib?.routeCount ?? 0), " skills"),
            h("span", { className: "pw-opt-stat" }, h("b", null, "1"), " gate")
          )
        );
      }

      function PathwayPickerButton({ sessionId, readPathway, selectPathway }) {
        const { snapshot, refresh } = useSnapshot(sessionId, readPathway);
        const [open, setOpen] = useState(false);
        const [busy, setBusy] = useState("");
        const [actionError, setActionError] = useState(null);
        const [position, setPosition] = useState(null);
        const triggerRef = useRef(null);
        const popRef = useRef(null);
        const activeId = snapshot?.route?.id ?? null;
        const activeCreator = activeId ? CREATOR_BY_ID.get(activeId) : null;

        const place = useCallback(() => {
          const trigger = triggerRef.current;
          if (!trigger) return;
          const rect = trigger.getBoundingClientRect();
          const width = Math.min(544, Math.max(280, window.innerWidth - 16));
          const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8));
          if (rect.top > Math.min(560, window.innerHeight - 80)) setPosition({ left, width, bottom: Math.max(8, window.innerHeight - rect.top + 8) });
          else setPosition({ left, width, top: rect.bottom + 8 });
        }, []);

        useEffect(() => {
          if (!open) return undefined;
          place();
          const onDown = (event) => {
            if (triggerRef.current?.contains(event.target) || popRef.current?.contains(event.target)) return;
            setOpen(false);
          };
          const onKey = (event) => {
            if (event.key === "Escape") {
              setOpen(false);
              triggerRef.current?.focus();
            }
          };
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
        }, [open, place]);

        const toggle = () => {
          if (!open) {
            setActionError(null);
            refresh({ silent: true });
          }
          setOpen((value) => !value);
        };
        const choose = async (id) => {
          if (id === activeId) {
            setOpen(false);
            return;
          }
          setBusy(id);
          setActionError(null);
          try {
            await selectPathway([id]);
            window.dispatchEvent(new Event("pathway-change"));
            setOpen(false);
          } catch (cause) {
            setActionError(errorText(cause));
          } finally {
            setBusy("");
          }
        };
        const remove = async () => {
          if (activeId === null) {
            setOpen(false);
            return;
          }
          setBusy("remove");
          setActionError(null);
          try {
            await selectPathway([]);
            window.dispatchEvent(new Event("pathway-change"));
            setOpen(false);
          } catch (cause) {
            setActionError(errorText(cause));
          } finally {
            setBusy("");
          }
        };

        const popover = open && position ? createPortal(
          h("div", {
            className: "pw-pop",
            ref: popRef,
            role: "dialog",
            "aria-label": "Choose one workflow",
            style: { left: position.left, width: position.width, top: position.top, bottom: position.bottom }
          },
            h("div", { className: "pw-pop-h" },
              h("b", null, "Choose one workflow"),
              h("span", null, "One bundle per session")
            ),
            h("div", { className: "pw-pop-list", role: "listbox", "aria-label": "Bundles" },
              CREATORS.map((creator) => h(PickerRow, {
                key: creator.id,
                creator,
                active: creator.id === activeId,
                busy: busy !== "",
                onPick: choose
              }))
            ),
            actionError ? h("div", { className: "pw-pop-error", role: "alert" }, actionError) : null,
            h("div", { className: "pw-pop-f" },
              h("button", { type: "button", className: "pw-ghost", disabled: busy !== "" || activeId === null, onClick: remove }, "Remove from session"),
              h("span", { className: "pw-pop-hint" }, "Switching keeps progress and history")
            )
          ),
          document.body
        ) : null;

        return h("span", { className: "pw-picker-root" },
          h("button", {
            type: "button",
            className: "pw-trigger",
            ref: triggerRef,
            "aria-haspopup": "listbox",
            "aria-expanded": open,
            onClick: toggle
          },
            h(BrandMark),
            h("span", { className: "pw-trigger-label" }, "Pathway"),
            activeCreator ? h(React.Fragment, null,
              h("span", { className: "pw-trigger-dot" }, "·"),
              h("span", { className: "pw-trigger-bundle", style: { "--a": ACCENTS[activeCreator.id] } }, activeCreator.shortName)
            ) : null
          ),
          popover
        );
      }

      function stageTone(stage, current, pending, status) {
        if (pending && pending.stage === stage.key) return { label: "Approval needed", tone: "approval", card: "approval" };
        if (stage.state === "done" && stage.stale) return { label: "Needs recheck", tone: "stale", card: "warn" };
        if (stage.state === "skipped") return { label: "Skipped · approved", tone: "skip", card: "skip" };
        if (stage.state === "done") return { label: "Done", tone: "ok", card: "done" };
        if (stage.state === "blocked") return { label: "Blocked", tone: "blocked", card: "neg" };
        if (stage.state === "running") return { label: "In progress", tone: "live", card: "active" };
        if (current && current.key === stage.key) return { label: "In progress", tone: "live", card: "active" };
        if (pending) return { label: "Locked", tone: "locked", card: "up" };
        if (status === "blocked" || status === "stale") return { label: "Locked", tone: "locked", card: "up" };
        if (current && stage.number === current.number + 1) return { label: "Up next", tone: "locked", card: "up" };
        if (current && stage.number > current.number) return { label: "Pending", tone: "locked", card: "up" };
        return { label: "Pending", tone: "locked", card: "up" };
      }

      function FlowView({ creatorId, derived, pending, onOpenStage, refresh }) {
        const route = { stages: derived.stages, id: creatorId };
        const current = derived.currentStage;
        const status = derived.status;
        const [copied, setCopied] = useState(false);
        const copyTimer = useRef(null);
        useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);
        const writeMessage = (stage, criteria) => {
          const note = stage.blocked ? `Blocked at ${shortStageTitle(creatorId, stage)}: ${stage.note}` : `At ${shortStageTitle(creatorId, stage)}.`;
          const message = `Pathway: ${note} Still required: ${criteria.join("; ")}. Please continue the active stage with evidence.`;
          Promise.resolve(copiedText(message)).then(() => {
            setCopied(true);
            if (copyTimer.current) clearTimeout(copyTimer.current);
            copyTimer.current = setTimeout(() => setCopied(false), 1600);
          }).catch(() => setCopied(false));
        };
        return h(React.Fragment, null,
          h("div", { className: "pw-flow" },
            derived.stages.map((stage) => {
              const display = stageTone(stage, current, pending, status);
              const activeCard = current?.key === stage.key;
              const copy = stageCopyOf(stage);
              const nextStage = derived.stages[stage.number] ?? null;
              const blocked = stage.state === "blocked";
              const approved = pending && pending.stage === stage.key;
              const skipped = stage.state === "skipped";
              const stale = stage.state === "done" && stage.stale;
              const done = stage.state === "done";
              const phase = PHASE_COLOR[stage.phase] ?? "#8B96A5";
              const cls = classNames("pw-card", `pw-card-${display.card}`, activeCard && "is-active", activeCard && "is-open");
              const criteria = copy.criteria ?? [];
              const stillRequired = copy.blocked ?? criteria.slice(-2);
              const reason = skipped ? (stage.note || "").replace(/^Skipped with approval\.\s*/i, "").replace(/^Reason:\s*/i, "") : "";
              const body = [];
              if (activeCard && stale) body.push(h("div", { key: "stale", className: "pw-stale" },
                h("div", { className: "pw-stale-line" }, h("b", null, "Evidence is stale."), " A later stage changed what this stage relied on, so the proof no longer counts."),
                h("div", { className: "pw-box pw-stale-box" }, `Re-run the checks or attach fresh evidence to unlock ${nextStage ? shortStageTitle(creatorId, nextStage) : "handoff"}.`)
              ));
              if (activeCard) {
                const briefing = copy.brief || stage.directive || "";
                if (briefing) body.push(h("div", { key: "brief", className: "pw-d" }, briefing));
                if (approved) body.push(h("div", { key: "ask", className: "pw-attn pw-attn-amber" },
                  h("div", { className: "pw-attn-k" }, "Agent asked to skip this stage"),
                  h("div", { className: "pw-attn-d" }, `“${pending.reason || "No reason given."}”`),
                  h("div", { className: "pw-attn-muted" }, `Waiting on your decision. ${nextStage ? shortStageTitle(creatorId, nextStage) : "Later stages"} and everything after stay locked until you approve or keep the stage.`)
                ));
                else if (blocked) {
                  const target = stage.blocked?.targetTitle || (stage.blocked?.targetSkill ? stage.blocked.targetSkill : "the next stage");
                  body.push(h("div", { key: "blocked", className: "pw-attn pw-attn-red" },
                    h("div", { className: "pw-attn-k" }, `Blocked tool attempt${stage.blocked?.tool ? ` · ${stage.blocked.tool}` : ""}`),
                    h("div", { className: "pw-attn-d" }, stage.note || `Agent tried to start ${target} while ${stage.title} had no evidence yet. Nothing after ${stage.title} will run.`)
                  ));
                  body.push(h("div", { key: "lbl", className: "pw-lbl" }, "Still required"));
                  body.push(h("div", { key: "req", className: "pw-box pw-checks" },
                    stillRequired.map((item, index) => h("div", { key: index, className: "pw-chk" }, h("i", null, "✓"), h("span", null, item)))
                  ));
                  body.push(h("div", { key: "actions", className: "pw-actions" },
                    h("button", { type: "button", className: "pw-toolbtn pw-pri", onClick: () => onOpenStage(stage.key) }, `Open ${shortStageTitle(creatorId, stage)}`),
                    h("button", { type: "button", className: "pw-toolbtn", onClick: () => { writeMessage(stage, stillRequired); if (refresh) refresh({ silent: true }); } }, copied ? "Copied" : "Message agent")
                  ));
                } else {
                  body.push(h("div", { key: "dw", className: "pw-lbl" }, "Done when"));
                  body.push(h("div", { key: "checks", className: "pw-box pw-checks" },
                    criteria.map((item, index) => h("div", { key: index, className: "pw-chk" }, h("i", null, "✓"), h("span", null, item)))
                  ));
                  body.push(h("div", { key: "el", className: "pw-lbl" }, "Evidence so far"));
                  body.push(h("div", { key: "ev", className: "pw-box" },
                    h("span", { className: classNames("pw-ev", !stage.evidence && "is-empty") }, stage.evidence || "No evidence attached yet. The agent must record it with the pathway tool before this stage counts as done.")
                  ));
                  if (nextStage) body.push(h("div", { key: "next", className: "pw-nextline" },
                    h("span", null, h("b", null, "Next"), ` · ${shortStageTitle(creatorId, nextStage)}`),
                    h("span", null, nextStage.title)
                  ));
                }
              } else if (done) {
                body.push(h("div", { key: "proof", className: "pw-proof" }, h("b", null, "Evidence"), " · ", stage.note || "Done."));
                if (stale) body.push(h("div", { key: "stale", className: "pw-body2" },
                  h("div", { className: "pw-stale-line" }, h("b", null, "Evidence is stale."), " A later stage changed what this stage relied on, so the proof no longer counts."),
                  h("div", { className: "pw-box pw-stale-box" }, `Re-run the checks or attach fresh evidence to unlock ${nextStage ? shortStageTitle(creatorId, nextStage) : "handoff"}.`)
                ));
              } else if (skipped) {
                body.push(h("div", { key: "skip", className: "pw-body2" },
                  h("div", { className: "pw-skipnote" },
                    h("b", null, `You approved at ${formatClock(stage.updatedAt)}.`),
                    ` Reason: “${reason || "No reason recorded."}” Skipped stage stays visible and counts as resolved.`
                  )
                ));
              }
              if (activeCard && skipped) body.push(h("div", { key: "skipact", className: "pw-body2" },
                h("div", { className: "pw-skipnote" }, `You approved at ${formatClock(stage.updatedAt)}. Reason: “${reason || "No reason recorded."}” Skipped stage stays visible and counts as resolved.`)
              ));
              return h("article", {
                key: stage.key,
                className: cls,
                "data-state": stage.state,
                "data-tone": display.tone,
                "data-stage": stage.key,
                style: { "--pc": phase }
              },
                h("div", { className: "pw-card-top" },
                  h("span", { className: "pw-mk" }, done || skipped ? "✓" : stale ? "!" : pad(stage.number)),
                  h("div", { className: "pw-card-h" },
                    h("div", { className: "pw-k2" }, `${pad(stage.number)} · ${stageShortId(stage).toUpperCase()} · ${phaseLabel(stage).toUpperCase()}`),
                    h("div", { className: "pw-t2" }, stage.title)
                  ),
                  h("span", { className: "pw-pill", "data-tone": display.tone }, display.label)
                ),
                body
              );
            })
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, (() => {
              if (status === "complete") return "Every stage is resolved. Done and approved-skipped stages stay on record.";
              if (pending) return "Skip is a native approval dialog. Approve or decline there; the decision and its reason are written to History.";
              if (status === "blocked") return "Blocked attempts are logged in History and shown here until the stage's evidence exists.";
              if (!current) return "Guidance is read-only here. Agent progress is gated by evidence.";
              const list = FRAME_META[creatorId]?.footSkills[stageShortId(current)] ?? current.skills.slice(0, 3);
              return `Agent-reported progress, gated by evidence. Skills for this stage: ${list.join(" · ")}`;
            })())
          )
        );
      }

      function SignalsLens({ snapshot }) {
        const bundleId = snapshot.route?.id;
        const events = (snapshot.history ?? []).filter((event) => event.bundle === bundleId);
        const open = events.filter((event) => event.type === "blocked" || (event.type === "approval" && event.outcome === "requested")).slice(-8).reverse();
        const resolved = events.filter((event) => event.type === "approval" && (event.outcome === "approved" || event.outcome === "denied")).slice(-8).reverse();
        const signal = (event, index, isOpen) => {
          const kind = event.type === "blocked" ? "bug" : event.outcome === "requested" ? "q" : "ok";
          const name = event.type === "blocked" ? "Blocked" : event.outcome === "requested" ? "Approval" : event.outcome === "approved" ? "Approved" : "Declined";
          const title = event.type === "blocked"
            ? `Blocked attempt on ${stageTitle(bundleId, event.stage)}`
            : event.outcome === "requested"
              ? `Skip requested for “${stageTitle(bundleId, event.stage)}”`
              : `${event.outcome === "approved" ? "Skip approved" : "Skip declined"} for “${stageTitle(bundleId, event.stage)}”`;
          return h("div", { key: `${event.seq}-${index}`, className: `pw-sig pw-sig-${kind}` },
            h("div", { className: "pw-sig-k" }, `${name} · ${shortStageTitle(bundleId, event.stage).toUpperCase()} · ${relativeTime(event.at)}`),
            h("div", { className: "pw-sig-title" }, title),
            h("p", { className: "pw-sig-p" }, event.note || (event.type === "blocked" ? "The next stage stayed locked." : "No note was recorded.")),
            h("div", { className: "pw-sig-f" },
              h("span", null, "Linked to ", h("b", null, stageTitle(bundleId, event.stage))),
              h("span", { className: kind === "bug" ? "pw-red" : kind === "ok" ? "pw-grn" : "pw-blue" }, isOpen ? (kind === "bug" ? "Blocks stage" : "Open") : "Resolved")
            )
          );
        };
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "Open signals"), h("span", null, `${open.length} open · ${resolved.length} resolved`)),
              h("div", { className: "pw-sumd" }, "Facts raised by you or the agent during the run. A signal never changes the route by itself; it stays linked to the stage where it surfaced.")
            ),
            open.length === 0 && resolved.length === 0 ? h("div", { className: "pw-empty" }, "No signals yet. A blocked attempt or an approval request appears here as soon as it happens.") : null,
            open.map((event, index) => signal(event, index, true)),
            resolved.map((event, index) => signal(event, index, false))
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "Signals differ per bundle: Evidence for pstack, Field guide for Matt, Guide for Superpowers and Emil.")
          )
        );
      }

      function SuperpowersGuide({ creator, derived }) {
        const stages = derived?.stages ?? creator.stages;
        const lib = DATA.skillLibrary?.[creator.id];
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "How this route works"), h("span", null, `${stages.length} stages · ${lib?.routeCount ?? 0} skills`)),
              h("div", { className: "pw-sumd" }, "Each stage hands its output to the next. The stage skill does the work; the route only checks that the output and its evidence exist before moving on.")
            ),
            stages.map((stage, index) => h("div", { key: stage.id ?? stage.key, className: "pw-grow", style: { "--pc": PHASE_COLOR[stage.phase] ?? "#8B96A5" } },
              h("span", { className: "pw-gnum" }, pad(index + 1)),
              h("div", { className: "pw-gbody" },
                h("div", { className: "pw-gtitle" }, stage.title),
                h("div", { className: "pw-gdesc" }, stageCopyOf({ ...stage, key: stage.key ?? `${creator.id}:${stage.id}` }).brief || stage.directive || ""),
                h("span", { className: "pw-gskill" }, stage.skills[0] ?? "")
              )
            )),
            h("div", { className: "pw-note" }, h("b", null, "Off the route."), " The other bundled skills stay available as extra tools when you name them, but they never unlock a stage on their own.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "The Guide is a lens, not a second route. Stage state always lives in the Route tab.")
          )
        );
      }

      function MattFieldGuide({ creator, derived }) {
        const stages = derived?.stages ?? [];
        const byId = new Map(stages.map((stage) => [stage.id, stage]));
        const docs = [
          { id: "grill", path: "CONTEXT.md", title: "Shared vocabulary", meta: "Updated at Grill", foot: "Source of truth" },
          { id: "spec", path: "spec.md", title: "Scope and success", meta: "Approved at Spec", foot: "Linked to Spec" },
          { id: "tickets", path: "tickets.md", title: "Ticket set", meta: "Cut at Tickets", foot: "Read by Implement" },
          { id: "review", path: "review.md", title: "Review record", meta: "Reviewed at Review", foot: "Read by Ship" }
        ].map((doc) => ({ ...doc, stage: byId.get(doc.id) })).filter((doc) => doc.stage && doc.stage.state === "done");
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "Project field guide"), h("span", null, `${docs.length} document${docs.length === 1 ? "" : "s"}`)),
              h("div", { className: "pw-sumd" }, "Decisions stop being chat history here. Each document is created or updated by the stage that owns it, and every later stage reads it back.")
            ),
            docs.length === 0 ? h("div", { className: "pw-empty" }, "No documents recorded yet. Finish a stage with evidence and the document it owns appears here.") : null,
            docs.map((doc) => h("div", { key: doc.id, className: "pw-doc" },
              h("div", { className: "pw-doc-path" }, doc.path, h("span", null, doc.meta)),
              h("div", { className: "pw-doc-t" }, doc.title),
              h("div", { className: "pw-doc-b" }, doc.stage.note || "Recorded without extra notes."),
              h("div", { className: "pw-doc-f" },
                h("span", null, h("b", null, "Stage"), ` · ${phaseLabel(doc.stage)}`),
                h("span", { className: doc.stage.stale ? "pw-live pw-red" : "pw-live" }, doc.stage.stale ? "Needs recheck" : doc.foot)
              )
            )),
            h("div", { className: "pw-note" }, h("b", null, "Updated by changes."), " When CONTEXT.md changes, affected ticket evidence goes stale and the capsule shows Needs recheck.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "The field guide is read-only here. Editing a document happens through the stage that owns it.")
          )
        );
      }

      function EvidenceLens({ snapshot, creator, derived }) {
        const stages = derived?.stages ?? [];
        const entries = [];
        for (const stage of stages) {
          if (stage.state === "done") {
            entries.push({
              kind: stage.stale ? "miss" : "ok",
              meta: `${shortStageId(stage).toUpperCase()} · ${stage.stale ? "STALE" : "VERIFIED"}`,
              right: stage.updatedAt ? formatClock(stage.updatedAt) : "PROOF",
              title: stage.title,
              detail: stage.note || "Evidence attached.",
              note: stage.stale ? "Editing code or the model after a proof marks that entry stale." : null
            });
          }
        }
        const gapStage = stages.find((stage) => stage.state === "running" || stage.state === "blocked");
        if (gapStage) {
          entries.push({
            kind: "miss",
            meta: `${shortStageId(gapStage).toUpperCase()} · MISSING`,
            right: `STAGE ${pad(gapStage.number)}`,
            title: `${shortStageTitle(creator.id, gapStage)} is unproven`,
            detail: gapStage.note || "No evidence attached yet.",
            note: gapStage.state === "blocked" ? `${stageTitle(creator.id, gapStage)} is blocked. Attach the missing evidence to unlock the next stage.` : gapStage.directive || null
          });
        }
        const legacy = snapshot.pstack?.evidence ?? null;
        const findings = Array.isArray(legacy?.findings) ? legacy.findings : [];
        for (const finding of findings) {
          entries.push({
            kind: finding.verdict === "kept" ? "ok" : "miss",
            meta: `PLAYBOOK · ${String(finding.verdict || "recorded").toUpperCase()}`,
            right: finding.proof ? String(finding.proof).slice(0, 24) : "LEDGER",
            title: finding.title || "Proof ledger entry",
            detail: finding.detail || "No detail recorded.",
            note: null
          });
        }
        const gaps = entries.filter((entry) => entry.kind === "miss").length;
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "Proof ledger"), h("span", null, `${entries.length} entr${entries.length === 1 ? "y" : "ies"} · ${gaps} gap${gaps === 1 ? "" : "s"}`)),
              h("div", { className: "pw-sumd" }, "Every stage's proof, kept with the output that produced it. A gap here is what turns the capsule red or amber."),
              findings.length > 0 ? h("div", { className: "pw-ledger-meta" }, `${legacy.runId ? `Run ${legacy.runId} · ` : ""}${legacy.adversaries ?? 0} adversaries · ${legacy.reruns ?? 0} reruns`) : null
            ),
            entries.length === 0 ? h("div", { className: "pw-empty" }, "No proofs recorded yet. Start the runbook and the ledger fills as stages attach evidence.") : null,
            entries.map((entry, index) => h("div", { key: index, className: `pw-led pw-led-${entry.kind}` },
              h("div", { className: "pw-led-top" },
                h("span", { className: "pw-led-k" }, h("i", null), entry.meta),
                h("span", { className: "pw-led-right" }, entry.right)
              ),
              h("div", { className: "pw-led-t" }, entry.title),
              h("div", { className: "pw-lout" }, entry.detail),
              entry.note ? h("div", { className: "pw-lnote" }, entry.note) : null
            )),
            h("div", { className: "pw-note" }, h("b", null, "Staleness rule."), " Editing code or the model after a proof marks that entry stale. The stage turns Needs recheck and its proof stops counting.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "The ledger is read-only. New entries arrive only when a stage attaches evidence.")
          )
        );
      }

      const EMIL_RULES = [
        ["Hierarchy", "Direction · Build", "One primary action per view. If everything is emphasized, nothing is."],
        ["States", "Build", "Default, hover, active, focus, disabled, loading. Every interactive surface has all six, with a visible focus ring."],
        ["Motion", "Motion", "Animate only what clarifies hierarchy, state, or feedback. Interruptible, composite-only, reduced-motion respected."],
        ["Stress", "Stress", "Long names, zero items, huge counts, emoji, non-Latin text. The layout must not break or shift."],
        ["Restraint", "Polish", "Delete decoration that carries no meaning. A transition that exists only to impress is removed."],
        ["Accessibility", "Every stage", "Contrast, focus visible, target size, keyboard order. Never traded away for polish."]
      ];

      function EmilGuide({ creator }) {
        const lib = DATA.skillLibrary?.[creator.id];
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "How this route judges craft"), h("span", null, `${creator.stages.length} stages · ${lib?.routeCount ?? 21} skills`)),
              h("div", { className: "pw-sumd" }, "Design engineering as checks, not mood. Each stage applies these rules and attaches the result as evidence before the next stage opens.")
            ),
            EMIL_RULES.map(([title, scope, text], index) => h("div", { key: title, className: "pw-grow" },
              h("span", { className: "pw-gnum" }, pad(index + 1)),
              h("div", { className: "pw-gbody" },
                h("div", { className: "pw-ghead" }, h("div", { className: "pw-gtitle" }, title), h("span", { className: "pw-gscope" }, scope)),
                h("div", { className: "pw-gdesc" }, text)
              )
            )),
            h("div", { className: "pw-note" }, h("b", null, "Hard stops."), " No animation on keyboard actions for delight. No layout shift caused by an entrance. No motion that cannot be interrupted halfway.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "Guide rules ship with the bundle; a project can add its own DESIGN.md rules on top.")
          )
        );
      }

      function SkillsTab({ creator }) {
        const lib = DATA.skillLibrary?.[creator.id];
        if (!lib) return h("div", { className: "pw-empty" }, "No skill library is available for this bundle.");
        return h(React.Fragment, null,
          h("div", { className: "pw-skills" },
            h("div", { className: "pw-sumbox pw-skills-sum" },
              h("div", { className: "pw-sumrow" }, h("b", null, "Skills in this bundle"), h("span", null, `${lib.total} total · ${lib.routeCount} on route · ${lib.extraCount} extra`)),
              h("div", { className: "pw-sumd" }, "On-route skills load automatically with their stage. Extra skills stay available when you name them; they never unlock a stage.")
            ),
            lib.groups.map((group, index) => {
              const stage = creator.stages.find((item) => item.id === group.stageId) ?? { phase: group.phase, phaseLabel: "" };
              const color = PHASE_COLOR[group.phase] ?? "#8B96A5";
              return h("div", { key: group.stageId, className: "pw-grp", style: { "--pc": color } },
                h("div", { className: "pw-gh" },
                  h("i", null),
                  h("b", null, `${pad(index + 1)} · ${stageShortId(group.stageId).toUpperCase()} ${phaseLabel(stage)}`),
                  h("em", null, `${group.skills.length} skill${group.skills.length === 1 ? "" : "s"}`)
                ),
                group.skills.map((skill) => h("div", { key: skill.id, className: "pw-srow" },
                  h("i", { className: "pw-srow-dot" }),
                  h("span", { className: "pw-sn" }, skill.id),
                  h("span", { className: "pw-tag pw-tag-route" }, "Route")
                ))
              );
            }),
            lib.extras.length > 0 ? h("div", { className: "pw-grp pw-grp-extra", style: { "--pc": "#8B96A5" } },
              h("div", { className: "pw-gh" },
                h("i", null),
                h("b", null, "OFF THE ROUTE"),
                h("span", null, "Available when named"),
                h("em", null, `${lib.extras.length} skill${lib.extras.length === 1 ? "" : "s"}`)
              ),
              lib.extras.map((skill) => h("div", { key: skill.id, className: "pw-srow pw-srow-extra" },
                h("i", { className: "pw-srow-dot" }),
                h("span", { className: "pw-sn" }, skill.id),
                h("span", { className: "pw-tag pw-tag-extra" }, "Extra")
              ))
            ) : null
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "Groups follow the route. Off-route skills stay available when named, never unlock a stage, and never look required.")
          )
        );
      }

      function HistoryTab({ events, activeBundle }) {
        const [filters, setFilters] = useState({ bundle: "all", type: "all" });
        const scroller = useRef(null);
        const filtered = events.filter((event) => (filters.bundle === "all" || event.bundle === filters.bundle) && (filters.type === "all" || event.type === filters.type));
        useEffect(() => {
          const el = scroller.current;
          if (!el) return;
          const scroll = () => { el.scrollTop = el.scrollHeight; };
          scroll();
          const frame = requestAnimationFrame(scroll);
          return () => cancelAnimationFrame(frame);
        }, [events.length, filters.bundle, filters.type]);
        const typeLabel = (event) => {
          if (event.type === "approval") return event.outcome === "approved" ? "APPROVED" : event.outcome === "denied" ? "DECLINED" : "REQUESTED";
          return EVENT_LABELS[event.type]?.toUpperCase() ?? String(event.type).toUpperCase();
        };
        const toneOf = (event) => {
          if (event.type === "blocked" || event.outcome === "denied") return "blocked";
          if (event.outcome === "approved") return "approved";
          if (event.type === "approval") return "approval";
          if (event.type === "evidence") return "evidence";
          return event.type === "done" ? "done" : "muted";
        };
        const eventTitle = (event) => {
          if (event.type === "approval") {
            if (event.outcome === "requested") return "Skip request pending";
            return event.outcome === "approved" ? "Skip request approved" : "Skip request declined";
          }
          const stage = event.stage ? stageTitle(event.bundle, event.stage) : "";
          const short = event.stage ? shortStageTitle(event.bundle, event.stage) : "";
          const number = event.stage ? (CREATORS.find((creator) => creator.id === event.bundle)?.stages.findIndex((item) => item.id === String(event.stage).split(":").pop()) ?? -1) + 1 : 0;
          return number > 0 ? `${pad(number)} ${short} · ${stage}` : stage || (EVENT_LABELS[event.type] ?? event.type);
        };
        const eventNote = (event) => {
          if (event.type === "done") return `Evidence · ${event.note || "Done."}`;
          if (event.type === "start") return event.note || `Attempt ${event.attempt ?? 1} started.`;
          return event.note || "";
        };
        const attempted = (event) => {
          if (event.type === "blocked") {
            const what = event.tool === "skill" ? `skill ${event.targetSkill || event.targetTitle || "next stage"}` : `${event.targetTitle || "next stage"} via ${event.tool || "tool"}`;
            return `attempted: ${what} · outcome: denied`;
          }
          if (event.type === "approval") return `outcome: ${event.outcome}${event.note ? ` · note: ${event.note}` : ""}`;
          return null;
        };
        const summary = filters.bundle === "all" && filters.type === "all"
          ? `${events.length} event${events.length === 1 ? "" : "s"} · this session`
          : `filtered · ${filtered.length} of ${events.length} events`;
        return h(React.Fragment, null,
          h("div", { className: "pw-hist" },
            h("div", { className: "pw-hhead" }, h("b", null, "History"), h("span", null, summary)),
            h("div", { className: "pw-filters" },
              h("div", { className: "pw-chips", role: "group", "aria-label": "Filter by bundle" },
                h("button", { type: "button", className: classNames("pw-chip", filters.bundle === "all" && "is-on"), onClick: () => setFilters((old) => ({ ...old, bundle: "all" })) }, "All bundles"),
                CREATORS.map((creator) => h("button", {
                  key: creator.id,
                  type: "button",
                  className: classNames("pw-chip", filters.bundle === creator.id && "is-on"),
                  onClick: () => setFilters((old) => ({ ...old, bundle: creator.id }))
                },
                  h("i", { style: { background: ACCENTS[creator.id] } }),
                  creator.shortName
                ))
              ),
              h("div", { className: "pw-chips", role: "group", "aria-label": "Filter by event type" },
                h("button", { type: "button", className: classNames("pw-chip", filters.type === "all" && "is-on"), onClick: () => setFilters((old) => ({ ...old, type: "all" })) }, "All types"),
                EVENT_FILTERS.map(([id, label]) => h("button", {
                  key: id,
                  type: "button",
                  className: classNames("pw-chip", filters.type === id && "is-on"),
                  onClick: () => setFilters((old) => ({ ...old, type: id }))
                }, label))
              )
            ),
            h("div", { className: "pw-history-scroll", ref: scroller },
              filtered.length === 0 ? h("div", { className: "pw-empty" }, events.length === 0 ? "No history yet. Starting a stage, recording evidence, switching bundles, and approvals all land here." : "No entries match these filters. Widen the bundle or event type.") : null,
              filtered.length > 0 ? h("div", { className: "pw-tl" }, filtered.map((event) => {
                const creator = CREATOR_BY_ID.get(event.bundle);
                const accent = ACCENTS[event.bundle] ?? "#8B96A5";
                if (event.type === "switch") {
                  const from = event.from ? CREATOR_BY_ID.get(event.from)?.shortName ?? event.from : null;
                  const to = creator?.shortName ?? event.bundle;
                  const main = from
                    ? (from === to ? `Restarted ${to}` : ["Switched to ", h("b", { key: "to" }, to), ` from ${from}`])
                    : ["Started ", h("b", { key: "to" }, to)];
                  return h("div", { key: event.seq, className: "pw-sw", style: { "--to": accent } },
                    h("div", { className: "pw-swtop" }, h("span", { className: "pw-swline" }), h("span", { className: "pw-swtle" }, "SWITCH"), h("span", { className: "pw-swline" })),
                    h("div", { className: "pw-swmain" },
                      h("span", null, main),
                      h("span", { className: "pw-swtime" }, formatClock(event.at))
                    ),
                    event.note ? h("div", { className: "pw-swsub" }, event.note) : null
                  );
                }
                const stage = event.stage ? stageTitle(event.bundle, event.stage) : "";
                const extra = attempted(event);
                const note = eventNote(event);
                return h("div", { key: event.seq, className: "pw-titem", style: { "--c": accent } },
                  h("div", { className: "pw-trail" }, h("span", { className: classNames("pw-tdot", `pw-dot-${toneOf(event)}`) }), h("span", { className: "pw-tline" })),
                  h("div", { className: "pw-tcard", "data-type": event.type },
                    h("div", { className: "pw-thead" },
                      h("span", { className: "pw-bt", style: { "--c": accent } }, h("i", null), creator?.shortName ?? event.bundle),
                      h("span", { className: "pw-ty", "data-tone": toneOf(event) }, typeLabel(event)),
                      h("span", { className: "pw-tm" }, formatClock(event.at))
                    ),
                    h("div", { className: "pw-ttl" }, eventTitle(event)),
                    note ? h("div", { className: "pw-tnote" }, note) : null,
                    extra && event.type === "blocked" ? h("div", { className: "pw-tev" }, extra) : null,
                    stage && event.type === "evidence" ? h("div", { className: "pw-tev" }, `stage: ${shortStageTitle(event.bundle, event.stage)} · recorded in session log`) : null
                  )
                );
              })) : null
            ),
            h("div", { className: "pw-hfoot" }, h("span", null, "Newest at the bottom · scrolls with the deck"), h("b", null, `${filtered.length} event${filtered.length === 1 ? "" : "s"}`))
          )
        );
      }

      function PathwayDeck({ sessionId, kind, readPathway, closeDeck }) {
        const bundleId = Object.keys(DECK_KINDS).find((id) => DECK_KINDS[id] === kind) ?? null;
        const { snapshot, loading, error, refresh } = useSnapshot(sessionId, readPathway);
        const [tab, setTab] = useState("flow");
        const [focusKey, setFocusKey] = useState(null);
        const routeId = snapshot?.route?.id ?? null;
        useEffect(() => { setTab("flow"); }, [bundleId, routeId]);
        useEffect(() => {
          if (tab !== "flow" || !focusKey) return undefined;
          const el = document.querySelector(`.pw-card[data-stage="${focusKey}"]`);
          if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
          const timer = setTimeout(() => setFocusKey(null), 1200);
          return () => clearTimeout(timer);
        }, [tab, focusKey]);
        if (bundleId === null) return null;
        const creator = CREATOR_BY_ID.get(bundleId);
        const meta = FRAME_META[bundleId];
        const accent = ACCENTS[bundleId];
        const active = routeId === bundleId;
        const derived = active ? snapshot.bundles?.[bundleId] : null;
        const pending = active ? snapshot.pendingApproval : null;
        const tabs = [
          ["flow", FLOW_TAB_LABEL[bundleId]],
          ["lens", meta.lens],
          ["skills", "Skills"],
          ["history", "History"]
        ];
        const onOpenStage = (key) => {
          setTab("flow");
          setFocusKey(key);
          if (refresh) refresh({ silent: true });
        };
        let content;
        if (loading && !snapshot) content = h("div", { className: "pw-empty" }, "Reading Pathway progress…");
        else if (error && !snapshot) content = h("div", { className: "pw-error" }, error);
        else if (tab === "flow") content = active && derived
          ? h(FlowView, { creatorId: bundleId, derived, pending, onOpenStage, refresh })
          : h(React.Fragment, null,
              h("div", { className: "pw-empty" }, snapshot?.route ? `This bundle is not active. The session follows ${CREATOR_BY_ID.get(snapshot.route.id)?.name ?? snapshot.route.id}. Choose ${creator.name} from Pathway to guide its route.` : `No workflow is active. Choose ${creator.name} from Pathway to start its route.`),
              h("div", { className: "pw-foot" }, h("span", { className: "pw-finfo", "aria-hidden": true }, "i"), h("span", null, "One bundle per session. Skills and History stay available for reading."))
            );
        else if (tab === "lens") {
          if (bundleId === "addy") content = h(SignalsLens, { snapshot });
          else if (bundleId === "superpowers") content = h(SuperpowersGuide, { creator, derived });
          else if (bundleId === "matt") content = h(MattFieldGuide, { creator, derived });
          else if (bundleId === "pstack") content = h(EvidenceLens, { snapshot, creator, derived });
          else content = h(EmilGuide, { creator, derived });
        } else if (tab === "skills") content = h(SkillsTab, { creator });
        else content = h(HistoryTab, { events: snapshot?.history ?? [], activeBundle: bundleId });
        return h("div", { className: "pw-deck", style: { "--a": accent } },
          h("header", { className: "pw-deck-head" },
            h("div", { className: "pw-hd" },
              h(Avatar, { creatorId: bundleId, initials: creator.initials, size: 32 }),
              h("div", { className: "pw-deck-id" },
                h("div", { className: "pw-kick2" }, meta.kicker.toUpperCase()),
                h("h2", { className: "pw-nm" }, creator.name)
              ),
              h("button", { type: "button", className: "pw-x", "aria-label": "Close deck", onClick: closeDeck }, "×")
            ),
            h("div", { className: "pw-tg" }, meta.tagline),
            h("div", { className: "pw-tabs", role: "tablist", "aria-label": `${creator.name} deck` },
              tabs.map(([id, label]) => h("button", {
                key: id,
                type: "button",
                role: "tab",
                "aria-selected": tab === id,
                className: classNames("pw-tab", tab === id && "is-on"),
                onClick: () => setTab(id)
              }, label))
            )
          ),
          h("div", { className: "pw-body" }, content)
        );
      }

      function PathwayDock({ sessionId, readPathway, syncDeck }) {
        const { snapshot, error, refresh } = useSnapshot(sessionId, readPathway);
        const [expanded, setExpanded] = useState(false);
        const routeId = snapshot?.route?.id ?? null;
        const pendingId = snapshot?.pendingApproval?.id ?? null;
        useEffect(() => { setExpanded(false); }, [routeId, pendingId]);
        if (error && !snapshot) return null;
        if (!snapshot || snapshot.route === null) return null;
        const route = snapshot.route;
        const derived = snapshot.bundles?.[route.id];
        if (!derived) return null;
        const creator = CREATOR_BY_ID.get(route.id);
        const meta = FRAME_META[route.id];
        const accent = ACCENTS[route.id];
        const current = derived.currentStage;
        const pending = snapshot.pendingApproval;
        const complete = derived.status === "complete";
        const tone = complete ? "complete" : pending ? "approval" : derived.status === "blocked" ? "blocked" : derived.status === "stale" ? "stale" : "running";
        const currentIndex = current ? derived.stages.findIndex((stage) => stage.key === current.key) : -1;
        const nextStage = current ? derived.stages[currentIndex + 1] : null;
        const lastStage = derived.stages[derived.stages.length - 1];
        const shownStage = current ?? lastStage;
        const badge = { complete: "Complete", approval: "Approval needed", blocked: "Blocked", stale: "Needs recheck" }[tone] ?? null;
        let why = "";
        if (tone === "running" && nextStage) why = `Next · ${shortStageTitle(route.id, nextStage)}`;
        if (tone === "approval" && current) why = `skip ${shortStageTitle(route.id, current)}`;
        if (tone === "blocked" && current) why = BLOCKED_WHY[current.key] ?? "needs evidence";
        if (tone === "stale") why = "evidence stale";
        const copy = shownStage ? stageCopyOf(shownStage) : { criteria: [] };
        const panel = expanded ? h("div", { className: "pw-cap-panel" },
          !current && complete ? h("div", { className: "pw-cap-complete" }, "Every stage is resolved. Done and approved-skipped stages are on record; the timeline keeps the full history.") : null,
          pending ? h("div", { className: "pw-attn pw-attn-amber" },
            h("div", { className: "pw-attn-k" }, `Approval requested · ${formatClock(pending.at)}`),
            h("div", { className: "pw-attn-d" }, `Skip “${current.title}”? Agent's reason: “${pending.reason || "No reason given."}”`),
            h("div", { className: "pw-attn-muted" }, "Approve or decline in the DeepSeek Harness approval prompt. Nothing moves until you decide.")
          ) : null,
          current && tone === "blocked" ? h("div", { className: "pw-attn pw-attn-red" },
            h("div", { className: "pw-attn-k" }, "Blocked tool attempt"),
            h("div", { className: "pw-attn-d" }, current.note || "The agent attempted to move ahead before this stage had evidence.")
          ) : null,
          current && tone === "stale" ? h("div", { className: "pw-attn pw-attn-amber" },
            h("div", { className: "pw-attn-k" }, "Needs recheck"),
            h("div", { className: "pw-attn-d" }, "Evidence is stale. A later stage changed what this stage relied on; re-run the check or attach fresh evidence.")
          ) : null,
          shownStage && copy.criteria?.length ? h("div", { className: "pw-cap-crit-wrap" },
            h("div", { className: "pw-lbl" }, "Done when"),
            h("ul", { className: "pw-cap-crit" }, copy.criteria.slice(0, 3).map((item, index) => h("li", { key: index }, item)))
          ) : null,
          h("div", { className: "pw-cap-actions" },
            h("button", { type: "button", className: "pw-toolbtn pw-pri", onClick: () => { syncDeck(true, route.id); setExpanded(false); } }, "Open deck"),
            h("button", { type: "button", className: "pw-toolbtn", onClick: () => setExpanded(false) }, "Hide")
          )
        ) : null;
        return h("div", { className: "pw-dock", style: { "--a": accent } },
          h("button", {
            type: "button",
            className: `pw-cap pw-cap-${tone}`,
            "aria-expanded": expanded,
            "aria-label": `Pathway ${creator.name}: ${shownStage.title}, ${shownStage.number} of ${derived.stages.length}. ${badge ?? why}. ${expanded ? "Hide details" : "Show details"}`,
            onClick: () => { if (!expanded) refresh({ silent: true }); setExpanded((value) => !value); }
          },
            h("i", { className: "pw-bdot" }),
            h("span", { className: "pw-bn" }, creator.shortName),
            h("span", { className: "pw-cst" },
              h("span", { className: "pw-num" }, `${shownStage.number}/${derived.stages.length}`),
              h("span", { className: "pw-cdot" }, "·"),
              h("span", { className: "pw-ctitle" }, shownStage.title)
            ),
            h("span", { className: "pw-cseg", "aria-hidden": true },
              derived.stages.map((stage, index) => {
                const resolved = stage.state === "done" || stage.state === "skipped";
                const isCurrent = shownStage && stage.key === shownStage.key && !complete;
                const cls = resolved ? "is-d" : isCurrent ? "is-n" : "";
                return h("i", { key: stage.key, className: cls, "data-state": stage.state });
              })
            ),
            h("span", { className: "pw-crt" },
              badge ? h("span", { className: "pw-bdg", "data-tone": tone }, h("i", null), badge) : null,
              why ? h("span", { className: "pw-cwhy", title: why }, why) : null
            )
          ),
          panel
        );
      }

      const CSS = `
.pw-trigger, .pw-pop, .pw-dock, .pw-deck, .pw-pop *, .pw-dock *, .pw-deck * { box-sizing: border-box; }
.pw-trigger, .pw-pop, .pw-dock, .pw-deck { font-family: "Geist", "Inter", var(--font-sans, system-ui), -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
.pw-pop button, .pw-deck button, .pw-dock button { font-family: inherit; }
.pw-pop button:focus-visible, .pw-deck button:focus-visible, .pw-dock button:focus-visible, .pw-trigger:focus-visible { outline: 2px solid #8FB0D8; outline-offset: 2px; }
.pw-trigger { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 9px; border-radius: 8px; background: rgba(255,255,255,.07); border: 1px solid transparent; font-size: 11px; color: #D5D3DB; cursor: pointer; white-space: nowrap; }
.pw-brand-mark { display: inline-grid; place-items: center; width: 15px; height: 15px; font-size: 15px; line-height: 1; color: #E8EDF3; flex: none; font-variant-emoji: text; }
.pw-trigger:hover { background: rgba(255,255,255,.11); border-color: rgba(255,255,255,.08); }
.pw-trigger-dot { color: #8F8D96; }
.pw-trigger-bundle { color: var(--a); font-weight: 500; }

.pw-pop { position: fixed; z-index: 2147483000; background: #111419; border: 1px solid #2A323E; border-radius: 14px; box-shadow: 0 18px 44px rgba(0,0,0,.5); overflow: hidden; display: flex; flex-direction: column; color: #E8EDF3; max-height: calc(100vh - 16px); }
.pw-pop-h { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 13px 14px 11px; border-bottom: 1px solid #1E252E; flex: none; }
.pw-pop-h b { font-size: 12.5px; font-weight: 600; }
.pw-pop-h span { font-size: 10.5px; color: #6C7684; }
.pw-pop-list { overflow-y: auto; scrollbar-width: thin; scrollbar-color: #2A323E transparent; }
.pw-opt { position: relative; display: block; width: 100%; text-align: left; padding: 10px 14px 11px; border: 0; border-bottom: 1px solid #1A2129; background: transparent; color: inherit; cursor: pointer; }
.pw-opt:last-child { border-bottom: 0; }
.pw-opt:hover { background: #141920; }
.pw-opt.is-on { background: #161A21; }
.pw-opt.is-on:before { content: ""; position: absolute; left: 0; top: 8px; bottom: 8px; width: 2px; background: var(--a); border-radius: 0 2px 2px 0; }
.pw-opt:disabled { opacity: .55; cursor: wait; }
.pw-opt-top { display: flex; align-items: center; gap: 8px; min-width: 0; }
.pw-ava { display: grid; place-items: center; border-radius: 9px; color: var(--a); background: color-mix(in srgb, var(--a) 15%, #111419); border: 1px solid color-mix(in srgb, var(--a) 38%, #242B35); font-weight: 700; letter-spacing: .02em; flex: none; }
.pw-opt .pw-ava { border-radius: 7px; background: color-mix(in srgb, var(--a) 14%, #111419); border-color: color-mix(in srgb, var(--a) 34%, #242B35); }
.pw-opt-name { font-size: 13px; font-weight: 600; letter-spacing: -.005em; color: #E8EDF3; }
.pw-opt-kind { font-size: 9.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--a); margin-left: 2px; }
.pw-opt-check { margin-left: auto; width: 16px; height: 16px; border-radius: 50%; border: 1px solid #323B48; display: grid; place-items: center; font-size: 10px; color: #0A0C10; flex: none; }
.pw-opt.is-on .pw-opt-check { background: var(--a); border-color: var(--a); font-weight: 700; }
.pw-opt-desc { display: block; font-size: 11px; line-height: 1.45; color: #99A3B0; margin: 5px 0 0 32px; }
.pw-opt-flow { display: flex; align-items: center; gap: 5px; margin: 8px 0 0 32px; min-width: 0; }
.pw-opt-node { display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 5px; background: #10141A; border: 1px solid #232A34; font-size: 9px; font-weight: 500; color: #B9C2CE; white-space: nowrap; letter-spacing: .005em; flex: none; }
.pw-opt-node i { width: 5px; height: 5px; border-radius: 50%; background: var(--c); flex: none; }
.pw-opt-link { flex: 1; height: 1px; background: #2A323E; min-width: 4px; }
.pw-opt-stats { display: flex; align-items: center; gap: 5px; margin: 7px 0 0 32px; }
.pw-opt-stat { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9px; color: #8B96A5; background: #0E1218; border: 1px solid #222A34; border-radius: 5px; padding: 1.5px 6px; white-space: nowrap; }
.pw-opt-stat b { color: #D6DDE7; font-weight: 600; }
.pw-pop-f { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 14px; background: #0E1218; border-top: 1px solid #1E252E; flex: none; }
.pw-ghost { border: 0; background: transparent; padding: 0; font-size: 10.5px; color: #99A3B0; cursor: pointer; }
.pw-ghost:hover:not(:disabled) { color: #E8EDF3; }
.pw-ghost:disabled { color: #4A5563; cursor: default; }
.pw-pop-hint { font-size: 10px; color: #5E6876; }
.pw-pop-error { padding: 7px 14px; font-size: 10.5px; line-height: 1.45; color: #F0B3A8; background: rgba(215,128,114,.08); border-top: 1px solid rgba(215,128,114,.22); }

.pw-dock { width: calc(100% - 2 * var(--dsh-composer-side-clearance, 0px) - 4 * var(--dsh-composer-dock-inset, 0px)); max-width: calc(var(--dsh-composer-card-max-width, 660px) - 4 * var(--dsh-composer-dock-inset, 0px)); margin: 0 auto; display: flex; flex-direction: column; gap: 7px; --a: #8FB0D8; }
.pw-cap { width: 100%; height: 34px; border: 0; background: var(--dsw-specific-menu, #302F36); border-radius: var(--dsw-radius-md, 12px); padding: 0 11px; display: flex; align-items: center; gap: 9px; font-size: 13px; color: #99A3B0; white-space: nowrap; cursor: pointer; text-align: left; }
.pw-bdot { width: 7px; height: 7px; border-radius: 2px; background: var(--a); flex: none; }
.pw-bn { color: #E8EDF3; font-weight: 600; letter-spacing: -.005em; flex: none; }
.pw-cst { display: flex; align-items: center; gap: 4px; min-width: 0; overflow: hidden; color: #8B96A5; }
.pw-num { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #6C7684; flex: none; }
.pw-cdot { color: #6C7684; flex: none; }
.pw-ctitle { color: #C6CFDA; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
.pw-cseg { display: flex; gap: 3px; flex: none; margin-left: 2px; }
.pw-cseg i { width: 16px; height: 4px; border-radius: 2px; background: rgba(255,255,255,.36); }
.pw-cseg i.is-d { background: color-mix(in srgb, var(--a) 55%, #7B7A7F); }
.pw-cseg i.is-n { background: var(--a); }
.pw-cap-blocked .pw-cseg i.is-n { background: #D78072; }
.pw-cap-approval .pw-cseg i.is-n, .pw-cap-stale .pw-cseg i.is-n { background: #C7AA70; }
.pw-cap-complete .pw-cseg i.is-d { background: #85AD92; }
.pw-crt { margin-left: auto; display: flex; align-items: center; gap: 7px; font-size: 12px; color: #6C7684; flex: none; min-width: 0; }
.pw-cwhy { color: #8B96A5; overflow: hidden; text-overflow: ellipsis; max-width: 170px; }
.pw-bdg { display: inline-flex; align-items: center; gap: 4px; height: 18px; padding: 0 7px; border-radius: 999px; font-size: 9.5px; font-weight: 600; letter-spacing: .01em; flex: none; }
.pw-bdg i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.pw-bdg[data-tone="blocked"] { color: #F0B3A8; background: rgba(215,128,114,.13); border: 1px solid rgba(215,128,114,.3); }
.pw-bdg[data-tone="approval"], .pw-bdg[data-tone="stale"] { color: #EAD3A0; background: rgba(199,170,112,.12); border: 1px solid rgba(199,170,112,.3); }
.pw-bdg[data-tone="complete"] { color: #B4DCC0; background: rgba(133,173,146,.12); border: 1px solid rgba(133,173,146,.3); }
.pw-cap-panel { border: 0; background: var(--dsw-specific-menu, #302F36); border-radius: var(--dsw-radius-md, 12px); padding: 11px 12px; display: flex; flex-direction: column; gap: 8px; }
.pw-cap-panel .pw-attn { margin: 0; }
.pw-cap-panel .pw-lbl { margin: 0 0 4px; color: #A9A7B2; font-size: 10px; }
.pw-cap-complete { font-size: 12px; line-height: 1.55; color: #D5D3DB; }
.pw-cap-crit { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; }
.pw-cap-crit li { position: relative; padding-left: 12px; font-size: 12px; line-height: 1.5; color: #D5D3DB; }
.pw-cap-crit li:before { content: "✓"; position: absolute; left: 0; color: var(--a); }
.pw-cap-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.pw-toolbtn { height: 24px; padding: 0 9px; border-radius: 7px; background: #161A21; border: 1px solid #2A323E; font-size: 9.5px; color: #C6CFDA; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.pw-toolbtn:hover { background: #1D232C; }
.pw-toolbtn.pw-pri { background: color-mix(in srgb, var(--a) 18%, #111419); border-color: color-mix(in srgb, var(--a) 44%, #242B35); color: #E8EDF3; }
.pw-cap-panel .pw-toolbtn { background: rgba(255,255,255,.07); border-color: rgba(255,255,255,.14); color: #E8EDF3; font-size: 11px; }
.pw-cap-panel .pw-toolbtn:hover { background: rgba(255,255,255,.12); }
.pw-cap-panel .pw-toolbtn.pw-pri { background: color-mix(in srgb, var(--a) 20%, var(--dsw-specific-menu, #302F36)); border-color: color-mix(in srgb, var(--a) 55%, var(--dsw-specific-menu, #302F36)); color: #FFFFFF; }

.pw-deck { width: min(460px, 100%); background: #0C0F14; border: 1px solid #20272F; border-radius: 18px; overflow: hidden; --a: #8FB0D8; margin: 0 auto; color: #E8EDF3; }
.pw-hd { display: flex; align-items: flex-start; gap: 10px; padding: 13px 15px 10px; }
.pw-deck-id { min-width: 0; }
.pw-kick2 { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .14em; color: var(--a); text-transform: uppercase; margin-top: 1px; }
.pw-nm { font-size: 15px; font-weight: 600; letter-spacing: -.015em; margin: 1px 0 0; color: #E8EDF3; line-height: 1.25; }
.pw-x { margin-left: auto; color: #6C7684; font-size: 13px; line-height: 1; padding: 3px 0 0 8px; background: transparent; border: 0; cursor: pointer; }
.pw-x:hover { color: #B4BECB; }
.pw-tg { font-size: 10.5px; line-height: 1.45; color: #8B96A5; padding: 0 15px 10px; margin-top: -3px; }
.pw-tabs { display: flex; gap: 15px; padding: 0 15px; border-bottom: 1px solid #1C232B; font-size: 11px; color: #6C7684; overflow-x: auto; scrollbar-width: none; }
.pw-tabs::-webkit-scrollbar { display: none; }
.pw-tab { position: relative; padding: 0 0 8px; font-weight: 500; white-space: nowrap; background: transparent; border: 0; color: inherit; cursor: pointer; }
.pw-tab:hover { color: #A8B3C1; }
.pw-tab.is-on { color: #E8EDF3; }
.pw-tab.is-on:after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--a); }
.pw-body { padding: 11px 12px 12px; display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.pw-flow { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.pw-card { border: 1px solid #1E252E; background: #111419; border-radius: 12px; padding: 9px 11px; min-width: 0; }
.pw-card-done { background: #0F1318; }
.pw-card-up { background: #0D1116; border-color: #1A2129; }
.pw-card-active { border-color: color-mix(in srgb, var(--a) 42%, #242B35); background: #12161D; }
.pw-card-neg { border-color: rgba(215,128,114,.42); background: #131217; }
.pw-card-warn { border-color: rgba(199,170,112,.34); background: #13130F; }
.pw-card-skip { background: #101118; border: 1px dashed rgba(163,113,247,.34); }
.pw-card-approval { border-color: rgba(199,170,112,.4); background: #13130F; }
.pw-card-top { display: flex; align-items: center; gap: 9px; min-width: 0; }
.pw-mk { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; flex: none; border: 1px solid #2A323E; color: #6C7684; background: #0E1218; }
.pw-card-done .pw-mk { border-color: color-mix(in srgb, var(--a) 45%, #242B35); color: var(--a); background: color-mix(in srgb, var(--a) 10%, #0E1218); }
.pw-card-active .pw-mk { border-color: var(--a); color: #0A0C10; background: var(--a); font-weight: 700; }
.pw-card-neg .pw-mk { border-color: #D78072; color: #F0B3A8; background: rgba(215,128,114,.12); }
.pw-card-warn .pw-mk, .pw-card-approval .pw-mk { border-color: #C7AA70; color: #EAD3A0; background: rgba(199,170,112,.1); }
.pw-card-skip .pw-mk { border-color: rgba(163,113,247,.5); color: #C4B5E8; background: rgba(163,113,247,.1); }
.pw-card-h { min-width: 0; flex: 1; }
.pw-k2 { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .13em; text-transform: uppercase; color: var(--pc, #8B96A5); line-height: 1.3; }
.pw-t2 { font-size: 12px; font-weight: 600; letter-spacing: -.005em; color: #D6DDE7; line-height: 1.3; margin-top: 1px; }
.pw-card-up .pw-t2 { color: #7C8796; font-weight: 500; }
.pw-card-done .pw-t2 { color: #9AA5B3; font-weight: 500; }
.pw-pill { display: inline-flex; align-items: center; gap: 4px; height: 18px; padding: 0 7px; border-radius: 999px; font-size: 9px; font-weight: 600; margin-left: auto; white-space: nowrap; flex: none; }
.pw-pill[data-tone="live"] { color: var(--a); background: color-mix(in srgb, var(--a) 12%, #111419); border: 1px solid color-mix(in srgb, var(--a) 32%, #242B35); }
.pw-pill[data-tone="ok"] { color: #B4DCC0; background: rgba(133,173,146,.1); border: 1px solid rgba(133,173,146,.26); }
.pw-pill[data-tone="blocked"] { color: #F0B3A8; background: rgba(215,128,114,.12); border: 1px solid rgba(215,128,114,.3); }
.pw-pill[data-tone="approval"], .pw-pill[data-tone="stale"] { color: #EAD3A0; background: rgba(199,170,112,.11); border: 1px solid rgba(199,170,112,.28); }
.pw-pill[data-tone="skip"] { color: #C4B5E8; background: rgba(163,113,247,.1); border: 1px solid rgba(163,113,247,.26); }
.pw-pill[data-tone="locked"] { color: #8B96A5; background: #12161C; border: 1px solid #222A34; }
.pw-proof { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.8px; color: #6C7684; padding: 4px 0 0 29px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-proof b { color: #8B96A5; font-weight: 500; }
.pw-body2 { padding: 8px 0 0 29px; min-width: 0; }
.pw-d { font-size: 10.5px; line-height: 1.55; color: #99A3B0; padding-left: 29px; }
.pw-card-active .pw-d { color: #B4BECB; }
.pw-lbl { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .12em; color: #6C7684; text-transform: uppercase; margin: 8px 0 4px 29px; }
.pw-box { background: #0E1218; border: 1px solid #1C232B; border-radius: 8px; padding: 7px 9px; min-width: 0; }
.pw-card > .pw-box { margin-left: 29px; }
.pw-checks { display: flex; flex-direction: column; gap: 3px; }
.pw-chk { display: flex; gap: 6px; font-size: 10px; line-height: 1.55; color: #99A3B0; }
.pw-chk i { color: var(--a); font-style: normal; flex: none; }
.pw-ev { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9.1px; line-height: 1.6; color: #C6CFDA; overflow-wrap: anywhere; white-space: pre-wrap; }
.pw-ev.is-empty { font-family: inherit; font-size: 10px; line-height: 1.55; color: #6C7684; }
.pw-nextline { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 2px 0 29px; font-size: 9.5px; color: #6C7684; }
.pw-nextline b { color: #A8B3C1; font-weight: 500; }
.pw-nextline span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pw-attn { margin-top: 8px; background: rgba(215,128,114,.07); border: 1px solid rgba(215,128,114,.26); border-left: 2px solid #D78072; border-radius: 8px; padding: 8px 9px; }
.pw-card > .pw-attn { margin-left: 29px; }
.pw-attn-amber { background: rgba(199,170,112,.07); border-color: rgba(199,170,112,.28); border-left-color: #C7AA70; }
.pw-attn-k { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .11em; color: #F0B3A8; text-transform: uppercase; margin-bottom: 3px; }
.pw-attn-amber .pw-attn-k { color: #EAD3A0; }
.pw-attn-d { color: #C6CFDA; font-size: 10px; line-height: 1.55; overflow-wrap: anywhere; }
.pw-attn-muted { color: #8B96A5; font-size: 9.5px; line-height: 1.5; margin-top: 4px; }
.pw-actions { display: flex; gap: 6px; margin: 8px 0 0 29px; flex-wrap: wrap; }
.pw-stale-line { font-size: 10px; line-height: 1.55; color: #99A3B0; }
.pw-stale-line b { color: #EAD3A0; font-weight: 600; }
.pw-card > .pw-stale { margin: 8px 0 0 29px; }
.pw-stale-box { margin-top: 7px; margin-left: 0; background: #0E1218; border: 1px solid rgba(199,170,112,.24); border-radius: 8px; padding: 7px 9px; font-size: 10px; line-height: 1.5; color: #D6B0A7; }
.pw-skipnote { font-size: 10px; line-height: 1.55; color: #99A3B0; }
.pw-skipnote b { color: #D6DDE7; font-weight: 600; }
.pw-foot { display: flex; gap: 7px; padding: 9px 15px 11px; border-top: 1px solid #1A2129; font-size: 9px; line-height: 1.5; color: #5E6876; }
.pw-body > .pw-foot { margin: 4px -12px -12px; }
.pw-finfo { width: 11px; height: 11px; border-radius: 50%; border: 1px solid #323B48; display: grid; place-items: center; font-size: 7px; color: #6C7684; flex: none; margin-top: 1px; font-family: Georgia, serif; }
.pw-empty { padding: 10px; border: 1px dashed #2A323E; border-radius: 10px; font-size: 9.5px; line-height: 1.55; color: #6C7684; text-align: center; }
.pw-error { padding: 10px; border: 1px solid rgba(215,128,114,.3); border-radius: 10px; font-size: 10px; line-height: 1.5; color: #F0B3A8; }

.pw-lens { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.pw-sumbox { background: #0E1218; border: 1px solid #1C232B; border-radius: 12px; padding: 10px 11px; }
.pw-skills-sum { padding: 9px 11px; }
.pw-sumtop, .pw-sumrow { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.pw-sumrow { margin-bottom: 0; }
.pw-sumtop b, .pw-sumrow b { font-size: 11.5px; font-weight: 600; color: #D6DDE7; }
.pw-sumtop span, .pw-sumrow span { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: #6C7684; text-align: right; }
.pw-sumd { font-size: 10px; line-height: 1.55; color: #8B96A5; margin-top: 3px; }
.pw-ledger-meta { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: #6C7684; margin-top: 5px; }
.pw-sig { border: 1px solid #1E252E; background: #111419; border-radius: 12px; padding: 10px 11px; }
.pw-sig-bug { border-color: rgba(215,128,114,.3); }
.pw-sig-q { border-color: rgba(130,168,194,.28); }
.pw-sig-ok { border-color: rgba(133,173,146,.26); }
.pw-sig-k { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .12em; text-transform: uppercase; margin-bottom: 4px; }
.pw-sig-bug .pw-sig-k { color: #F0B3A8; }
.pw-sig-q .pw-sig-k { color: #9FC3DC; }
.pw-sig-ok .pw-sig-k { color: #A6D1B1; }
.pw-sig-title { font-size: 11.5px; font-weight: 600; letter-spacing: -.005em; color: #E8EDF3; }
.pw-sig-p { margin: 4px 0 0; font-size: 10px; line-height: 1.55; color: #8B96A5; overflow-wrap: anywhere; }
.pw-sig-f { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; padding-top: 7px; border-top: 1px solid #1C232B; font-size: 9px; color: #6C7684; }
.pw-sig-f b { font-weight: 500; color: #A8B3C1; }
.pw-red { color: #E8A196; }
.pw-grn { color: #A6D1B1; }
.pw-blue { color: #9FC3DC; }
.pw-grow { display: flex; gap: 9px; border: 1px solid #1E252E; background: #111419; border-radius: 10px; padding: 8px 10px; }
.pw-gnum { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: var(--pc, #8B96A5); width: 18px; flex: none; padding-top: 1px; }
.pw-gbody { flex: 1; min-width: 0; }
.pw-ghead { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pw-gtitle { font-size: 11px; font-weight: 600; color: #D6DDE7; line-height: 1.35; }
.pw-gscope { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: #6C7684; white-space: nowrap; }
.pw-gdesc { font-size: 9.8px; line-height: 1.5; color: #8B96A5; margin-top: 2px; }
.pw-gskill { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: var(--a); margin-top: 3px; display: block; overflow-wrap: anywhere; }
.pw-note { border: 1px dashed #2A323E; border-radius: 10px; padding: 8px 10px; font-size: 9.8px; line-height: 1.55; color: #8B96A5; }
.pw-note b { color: #C6CFDA; font-weight: 600; }
.pw-doc { border: 1px solid #1E252E; background: #111419; border-radius: 12px; padding: 10px 11px; }
.pw-doc-path { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9px; color: #D9966B; letter-spacing: .01em; display: flex; align-items: center; gap: 6px; }
.pw-doc-path span { margin-left: auto; color: #6C7684; font-size: 8px; letter-spacing: .08em; text-transform: uppercase; }
.pw-doc-t { font-size: 11.5px; font-weight: 600; color: #E8EDF3; margin-top: 5px; letter-spacing: -.005em; }
.pw-doc-b { font-size: 10px; line-height: 1.55; color: #8B96A5; margin-top: 3px; overflow-wrap: anywhere; }
.pw-doc-f { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 8px; padding-top: 7px; border-top: 1px solid #1C232B; font-size: 9px; color: #6C7684; }
.pw-doc-f b { font-weight: 500; color: #A8B3C1; }
.pw-live { color: #D9966B; }
.pw-led { border: 1px solid #1E252E; background: #111419; border-radius: 12px; padding: 10px 11px; }
.pw-led-miss { border-color: rgba(215,128,114,.36); background: #131217; }
.pw-led-ok { border-color: rgba(133,173,146,.24); }
.pw-led-top { display: flex; align-items: center; gap: 6px; }
.pw-led-k { display: inline-flex; align-items: center; gap: 5px; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .12em; text-transform: uppercase; color: #A6D1B1; }
.pw-led-k i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex: none; }
.pw-led-miss .pw-led-k { color: #F0B3A8; }
.pw-led-right { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; color: #6C7684; letter-spacing: .06em; }
.pw-led-t { font-size: 11.5px; font-weight: 600; color: #E8EDF3; margin-top: 5px; letter-spacing: -.005em; }
.pw-lout { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9px; line-height: 1.6; color: #B9C2CE; margin-top: 6px; background: #0E1218; border: 1px solid #1C232B; border-radius: 8px; padding: 7px 9px; white-space: pre-wrap; overflow-wrap: anywhere; }
.pw-led-miss .pw-lout { border-color: rgba(215,128,114,.24); color: #E8B4AB; }
.pw-lnote { font-size: 9.8px; line-height: 1.55; color: #8B96A5; margin-top: 6px; overflow-wrap: anywhere; }
.pw-led-miss .pw-lnote { color: #D6B0A7; }

.pw-skills { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pw-grp { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.pw-grp-extra { margin-top: 4px; }
.pw-gh { display: flex; align-items: center; gap: 6px; margin: 1px 2px 0; }
.pw-gh i { width: 6px; height: 6px; border-radius: 50%; background: var(--pc); flex: none; }
.pw-gh b { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; font-weight: 500; letter-spacing: .11em; text-transform: uppercase; color: var(--pc); }
.pw-gh span { font-size: 9px; color: #6C7684; }
.pw-gh em { margin-left: auto; font-style: normal; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; color: #6C7684; white-space: nowrap; }
.pw-srow { display: flex; align-items: center; gap: 8px; height: 26px; padding: 0 9px; border: 1px solid #1C232B; background: #111419; border-radius: 8px; min-width: 0; }
.pw-srow-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--pc); flex: none; }
.pw-srow-extra .pw-srow-dot { background: #4A5563; }
.pw-sn { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9.2px; color: #C6CFDA; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.pw-tag { margin-left: auto; font-size: 8px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; flex: none; padding: 1px 5px; border-radius: 4px; }
.pw-tag-route { color: var(--pc); background: color-mix(in srgb, var(--pc) 10%, #111419); border: 1px solid color-mix(in srgb, var(--pc) 28%, #242B35); }
.pw-tag-extra { color: #8B96A5; background: #12161C; border: 1px solid #2A323E; }

.pw-hist { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pw-hhead { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.pw-hhead b { font-size: 12px; font-weight: 600; color: #D6DDE7; }
.pw-hhead span { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: #6C7684; }
.pw-filters { display: flex; flex-direction: column; gap: 5px; padding-bottom: 9px; border-bottom: 1px solid #1A2129; }
.pw-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.pw-chip { height: 22px; padding: 0 8px; border-radius: 999px; border: 1px solid #242B35; background: #0F1318; font-size: 9.5px; color: #99A3B0; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; cursor: pointer; }
.pw-chip i { width: 5px; height: 5px; border-radius: 50%; font-style: normal; }
.pw-chip.is-on { background: rgba(143,176,216,.14); border-color: rgba(143,176,216,.46); color: #E8EDF3; font-weight: 600; }
.pw-history-scroll { max-height: min(600px, 60vh); overflow-y: auto; overscroll-behavior: contain; padding-right: 3px; scrollbar-width: thin; scrollbar-color: #2A323E transparent; }
.pw-history-scroll::-webkit-scrollbar { width: 6px; }
.pw-history-scroll::-webkit-scrollbar-thumb { background: #2A323E; border-radius: 3px; }
.pw-tl { display: flex; flex-direction: column; gap: 7px; }
.pw-titem { display: flex; gap: 8px; min-width: 0; }
.pw-trail { width: 8px; flex: none; display: flex; flex-direction: column; align-items: center; padding-top: 7px; }
.pw-tdot { width: 6px; height: 6px; border-radius: 50%; background: var(--c); flex: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 18%, transparent); }
.pw-tdot.pw-dot-blocked { background: #D78072; }
.pw-tdot.pw-dot-approval { background: #C7AA70; }
.pw-tdot.pw-dot-done { background: #85AD92; }
.pw-tdot.pw-dot-evidence { background: #A499C4; }
.pw-tline { flex: 1; width: 1px; background: #1E252E; margin-top: 4px; min-height: 10px; }
.pw-titem:last-child .pw-tline { display: none; }
.pw-tcard { flex: 1; min-width: 0; border: 1px solid #1E252E; background: #111419; border-radius: 10px; padding: 7px 10px 8px; }
.pw-thead { display: flex; align-items: center; gap: 6px; font-size: 9px; color: #6C7684; }
.pw-bt { display: inline-flex; align-items: center; gap: 4px; color: var(--c); font-weight: 600; font-size: 9.5px; }
.pw-bt i { width: 5px; height: 5px; border-radius: 50%; background: var(--c); }
.pw-ty { display: inline-flex; align-items: center; height: 16px; padding: 0 5px; border-radius: 4px; border: 1px solid #242B35; background: #12161C; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 7.8px; letter-spacing: .05em; color: #8B96A5; font-weight: 500; white-space: nowrap; }
.pw-ty[data-tone="done"], .pw-ty[data-tone="approved"] { color: #B4DCC0; background: rgba(133,173,146,.1); border-color: rgba(133,173,146,.26); }
.pw-ty[data-tone="blocked"] { color: #F0B3A8; background: rgba(215,128,114,.12); border-color: rgba(215,128,114,.3); }
.pw-ty[data-tone="approval"] { color: #EAD3A0; background: rgba(199,170,112,.11); border-color: rgba(199,170,112,.28); }
.pw-ty[data-tone="evidence"] { color: #C4B5E8; background: rgba(163,113,247,.1); border-color: rgba(163,113,247,.26); }
.pw-tm { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: #6C7684; }
.pw-ttl { font-size: 11px; font-weight: 600; color: #D6DDE7; margin-top: 4px; letter-spacing: -.005em; overflow-wrap: anywhere; }
.pw-tnote { font-size: 10px; line-height: 1.5; color: #99A3B0; margin-top: 2px; overflow-wrap: anywhere; }
.pw-tev { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.6px; line-height: 1.55; color: #C6CFDA; background: #0E1218; border: 1px solid #1C232B; border-radius: 6px; padding: 5px 7px; margin-top: 6px; overflow-wrap: anywhere; }
.pw-sw { border: 1px solid rgba(143,176,216,.34); background: #0F141B; border-radius: 10px; padding: 7px 9px 8px; margin: 1px 0; }
.pw-swtop { display: flex; align-items: center; gap: 7px; }
.pw-swline { flex: 1; height: 1px; background: #26303C; }
.pw-swtle { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .14em; color: #8FB0D8; }
.pw-swmain { display: flex; align-items: baseline; gap: 6px; font-size: 10.5px; color: #C6CFDA; margin-top: 5px; }
.pw-swmain b { color: var(--to); font-weight: 600; font-size: 11px; }
.pw-swtime { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; color: #6C7684; flex: none; }
.pw-swsub { font-size: 9px; line-height: 1.5; color: #8B96A5; margin-top: 2px; overflow-wrap: anywhere; }
.pw-hfoot { display: flex; justify-content: space-between; align-items: center; padding-top: 9px; border-top: 1px solid #1A2129; font-size: 8.8px; color: #5E6876; }
.pw-hfoot b { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 500; color: #8B96A5; }

@media (max-width: 520px) {
  .pw-pop-hint { display: none; }
  .pw-opt-kind { display: none; }
  .pw-opt-desc, .pw-opt-flow, .pw-opt-stats { margin-left: 0; }
  .pw-opt-flow { gap: 3px; }
  .pw-opt-node { font-size: 8.5px; padding: 2px 4px; gap: 3px; }
  .pw-opt-link { min-width: 2px; }
  .pw-sumtop, .pw-sumrow { flex-wrap: wrap; }
  .pw-tabs { gap: 12px; }
}
@media (max-width: 430px) {
  .pw-cap { gap: 6px; padding: 0 8px; font-size: 10.5px; }
  .pw-cseg { gap: 2px; margin-left: 0; }
  .pw-cseg i { width: 8px; }
  .pw-cwhy { max-width: 96px; }
  .pw-ctitle { max-width: 118px; }
  .pw-card-top { align-items: flex-start; }
  .pw-card-top .pw-pill { flex-wrap: nowrap; }
}
@media (max-width: 372px) {
  .pw-cwhy { display: none; }
  .pw-cseg { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .pw-trigger, .pw-opt, .pw-cap, .pw-toolbtn, .pw-chip { transition: none; }
}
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
          for (const tab of tabsFor(sessionId)) {
            if (!wanted || tab.kind !== kind) sidebarRight.closeIn(sessionId, tab.tabId);
          }
          if (wanted && kind) {
            sidebarRight.openTabIn(sessionId, kind);
            const tab = tabsFor(sessionId, kind)[0];
            if (tab) sidebarRight.focus(tab.tabId);
            const title = DECK_TITLES[bundleId];
            requestAnimationFrame(() => {
              const target = Array.from(document.querySelectorAll('[role="tab"]')).find((node) => node.textContent?.includes(title));
              if (target instanceof HTMLElement) target.click();
            });
          }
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

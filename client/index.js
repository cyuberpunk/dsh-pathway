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
      const COMING_SOON = DATA.comingSoon ?? [];
      const CREATOR_BY_ID = new Map(DATA.creators.map((creator) => [creator.id, creator]));
      const CREATOR_IDS = DATA.creators.map((creator) => creator.id);
      const PHASE_INDEX = new Map(DATA.phases.map((phase, index) => [phase.id, index]));
      const ACCENTS = { addy: "#3fb950", emil: "#e3b341", superpowers: "#a371f7", matt: "#a499c4", pstack: "#79a9e6" };
      const REMOTE_PACKAGE = "dsh-pathway";
      const PATHWAY_SERVICE = "pathway";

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
                    if (typeof value !== "object" || value === null || Array.isArray(value)) {
                      throw new TypeError("the method input must be an object");
                    }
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
        if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
          throw new TypeError("creators must be an array of creator ids");
        }
        const seen = new Set();
        for (const item of value) {
          if (!CREATOR_BY_ID.has(item)) throw new TypeError(`unknown creator: ${item}`);
          if (seen.has(item)) throw new TypeError(`duplicate creator: ${item}`);
          seen.add(item);
        }
        return CREATOR_IDS.filter((id) => seen.has(id));
      }

      function parseSnapshot(value) {
        if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("pathway result must be an object");
        if (typeof value.sessionId !== "string" || !Array.isArray(value.selected) || !Array.isArray(value.creators)) {
          throw new TypeError("pathway result is missing sessionId, selected, or creators");
        }
        if (value.route !== null && (typeof value.route !== "object" || !Array.isArray(value.route.stages))) {
          throw new TypeError("pathway result route must be null or an object with stages");
        }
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

      const inject = ["remote", "slots"];

      function buildRoute(selected) {
        const ids = parseCreators(selected);
        if (ids.length === 0) return null;
        const stages = ids
          .flatMap((id) => CREATOR_BY_ID.get(id).stages.map((stage) => ({ ...stage, owner: id })))
          .sort((a, b) => PHASE_INDEX.get(a.phase) - PHASE_INDEX.get(b.phase))
          .map((stage, index) => ({
            ...stage,
            key: `${stage.owner}:${stage.id}`,
            number: index + 1,
            phaseLabel: DATA.phases.find((phase) => phase.id === stage.phase)?.label ?? stage.phase,
            ownerName: CREATOR_BY_ID.get(stage.owner).shortName,
            ownerInitials: CREATOR_BY_ID.get(stage.owner).initials
          }));
        const names = ids.map((id) => CREATOR_BY_ID.get(id).shortName);
        return { id: ids.join("+"), name: names.join(" + "), blend: ids.length > 1, creators: ids, stages };
      }

      function errorText(error) {
        if (error && typeof error.message === "string") return error.message;
        return String(error);
      }

      function skillPurpose(id) {
        return DATA.skillPurposes?.[id] ?? "";
      }

      function stageKey(stage) {
        return stage.key ?? `${stage.owner}:${stage.id}`;
      }

      function runEntries(snapshot) {
        const views = snapshot?.progress?.stages;
        if (Array.isArray(views)) {
          const entries = {};
          for (const view of views) entries[view.key] = view;
          return entries;
        }
        const stages = snapshot?.run?.stages;
        return stages && typeof stages === "object" ? stages : {};
      }

      const PROGRESS_STATES = ["pending", "running", "done", "skipped", "blocked"];

      function getProgress(snapshot) {
        const route = snapshot?.route;
        const entries = runEntries(snapshot);
        const counts = { pending: 0, running: 0, done: 0, skipped: 0, blocked: 0, stale: 0 };
        const states = {};
        let runningStage = null;
        let blockedStage = null;
        let staleStage = null;
        for (const stage of route?.stages ?? []) {
          const key = stageKey(stage);
          const view = entries[key];
          const recorded = view?.state;
          const state = view?.stale === true && (recorded === "done" || recorded === "skipped")
            ? "stale"
            : PROGRESS_STATES.includes(recorded) ? recorded : "pending";
          states[key] = state;
          counts[state] += 1;
          if (state === "running" && runningStage === null) runningStage = stage;
          if (state === "blocked" && blockedStage === null) blockedStage = stage;
          if (state === "stale" && staleStage === null) staleStage = stage;
        }
        const total = route?.stages.length ?? 0;
        const resolved = counts.done + counts.skipped;
        const anyReported = total - counts.pending > 0;
        let status = "guidance";
        let label = "Guidance active";
        if (runningStage !== null) {
          status = "running";
          label = `Running · ${runningStage.title}`;
        } else if (blockedStage !== null) {
          status = "blocked";
          label = `Blocked · ${blockedStage.title}`;
        } else if (counts.stale > 0) {
          status = "stale";
          label = `Recheck needed · ${counts.stale} ${counts.stale === 1 ? "phase" : "phases"}`;
        } else if (total > 0 && resolved === total) {
          status = "complete";
          label = "Complete";
        } else if (anyReported) {
          status = "progress";
          label = "In progress";
        }
        return { states, counts, total, resolved, anyReported, runningStage, blockedStage, staleStage, status, label };
      }

      function formatClock(value) {
        if (typeof value !== "string" || value === "") return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "";
        return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }

      const ADDY_TAB_ID = "dsh-pathway-addy";
      const ADDY_KIND = "dsh-pathway-addy";
      const ADDY_PHASES = [
        { id: "define", label: "DEFINE" },
        { id: "plan", label: "PLAN" },
        { id: "build", label: "BUILD" },
        { id: "verify", label: "VERIFY" },
        { id: "review", label: "REVIEW" },
        { id: "ship", label: "SHIP" }
      ];
      const ADDY_PHASE_COLORS = {
        define: "#829cc0", plan: "#a499c4", build: "#7cb2a6",
        verify: "#c8ad7c", review: "#c395a9", ship: "#85ad92"
      };
      const ADDY_SIGNAL_ORDER = ["bug", "blocker", "question", "approval"];
      const ADDY_SIGNAL_LABELS = {
        bug: "Bug reported", blocker: "Blocker reported", question: "Question open", approval: "Approval needed"
      };
      const ADDY_SIGNAL_NOTES = {
        bug: "The agent reported a defect during this phase.",
        blocker: "The agent reported a blocker and cannot continue this phase.",
        question: "The agent needs an answer from you before continuing.",
        approval: "Work is waiting for your approval before the next phase starts."
      };

      function addyPhaseName(phase) {
        return `${phase.charAt(0)}${phase.slice(1).toLowerCase()}`;
      }

      function timeAgo(value, now = Date.now()) {
        if (typeof value !== "string" || value === "") return "";
        const time = new Date(value).getTime();
        if (Number.isNaN(time)) return "";
        const seconds = Math.max(0, Math.floor((now - time) / 1000));
        if (seconds < 60) return "just now";
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes} min ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours} hr ago`;
        return new Date(time).toLocaleDateString([], { month: "short", day: "numeric" });
      }

      function formatReceiptTime(value) {
        if (typeof value !== "string" || value === "") return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "";
        const now = new Date();
        const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
        return sameDay ? formatClock(value) : `${date.toLocaleDateString([], { month: "short", day: "numeric" })}, ${formatClock(value)}`;
      }

      // Stage notes are plain text; these prefixes let the deck tell bugs, questions, and approvals apart without adding state.
      function parseAddyNote(note) {
        const raw = typeof note === "string" ? note.trim() : "";
        const match = raw.match(/^\s*(bug|question|approval)\s*:\s*/i);
        return match ? { kind: match[1].toLowerCase(), text: raw.slice(match[0].length).trim() } : { kind: "blocker", text: raw };
      }

      function addySignalTitle(kind, stage, text) {
        if (text === "") return `${ADDY_SIGNAL_LABELS[kind]} in ${stage.label}`;
        const firstLine = text.split("\n")[0].trim();
        return firstLine.length > 96 ? `${firstLine.slice(0, 93).trimEnd()}...` : firstLine;
      }

      function buildAddyDeck(snapshot) {
        const route = snapshot?.route;
        const routeStages = new Map((route?.stages ?? []).filter((stage) => stage.owner === "addy").map((stage) => [stage.id, stage]));
        if (!route || routeStages.size === 0 || !CREATOR_BY_ID.has("addy")) return null;
        const creator = CREATOR_BY_ID.get("addy");
        const entries = runEntries(snapshot);
        const now = Date.now();
        const stages = ADDY_PHASES.flatMap((phase, index) => {
          const stage = routeStages.get(phase.id);
          if (!stage) return [];
          const key = `addy:${phase.id}`;
          const entry = entries[key] && typeof entries[key] === "object" ? entries[key] : null;
          const raw = typeof entry?.state === "string" ? entry.state : "";
          const note = typeof entry?.note === "string" ? entry.note.trim() : "";
          const parsed = raw === "blocked" ? parseAddyNote(note) : null;
          const stale = entry?.stale === true && (raw === "done" || raw === "skipped");
          let state = raw === "running" ? "active" : raw === "done" ? "done" : raw === "skipped" ? "skipped" : raw === "blocked" ? "blocked" : "upcoming";
          if (parsed?.kind === "approval") state = "approval";
          if (stale) state = "stale";
          const signal = parsed
            ? { kind: parsed.kind, title: addySignalTitle(parsed.kind, { label: addyPhaseName(phase.label) }, parsed.text), detail: parsed.text.split("\n").slice(1).join("\n").trim(), text: parsed.text }
            : null;
          const attempt = Number.isInteger(entry?.attempt) && entry.attempt > 0 ? entry.attempt : 0;
          return [{
            index, key, id: phase.id, label: phase.label, phaseLabel: stage.phaseLabel,
            title: stage.title, directive: stage.directive, doneWhen: stage.doneWhen,
            command: stage.command ?? "", skills: stage.skills, state, entry, note, signal, attempt, stale,
            updatedAt: typeof entry?.updatedAt === "string" ? entry.updatedAt : "",
            timeLabel: timeAgo(entry?.updatedAt, now)
          }];
        });
        const total = stages.length;
        const count = (state) => stages.filter((stage) => stage.state === state).length;
        const done = count("done");
        const skipped = count("skipped");
        const staleCount = count("stale");
        const resolved = done + skipped;
        const signals = ADDY_SIGNAL_ORDER
          .map((kind) => ({ kind, count: stages.filter((stage) => stage.signal?.kind === kind).length }))
          .filter((signal) => signal.count > 0);
        const activeStage = stages.find((stage) => stage.state === "active") ?? null;
        const blockedStage = stages.find((stage) => stage.state === "blocked") ?? null;
        const approvalStage = stages.find((stage) => stage.state === "approval") ?? null;
        const percent = total === 0 ? 0 : Math.round((resolved / total) * 100);
        const staleDetail = staleCount > 0 ? ` · ${staleCount} ${staleCount === 1 ? "needs" : "need"} recheck` : "";
        let status = "idle";
        let heading = "Pathway ready";
        let detail = "Send a task to begin";
        if (activeStage) {
          status = "active";
          heading = activeStage.title;
          detail = `Phase ${String(activeStage.index + 1).padStart(2, "0")} of ${total} · ${done} done${staleDetail}`;
        } else if (blockedStage) {
          status = "blocked";
          heading = `Blocked in ${addyPhaseName(blockedStage.label)}`;
          detail = `${resolved} of ${total} phases done · needs a decision${staleDetail}`;
        } else if (approvalStage) {
          status = "approval";
          heading = "Release candidate ready";
          detail = `${resolved} of ${total} phases done · waiting for approval${staleDetail}`;
        } else if (staleCount > 0) {
          status = "stale";
          heading = "Recheck needed";
          detail = `${staleCount} ${staleCount === 1 ? "phase needs" : "phases need"} recheck`;
        } else if (total > 0 && resolved === total) {
          status = "complete";
          heading = "Release complete";
          detail = `${resolved} of ${total} phases done`;
        } else if (resolved > 0) {
          status = "progress";
          heading = "In progress";
          detail = `${resolved} of ${total} phases done`;
        }
        const firstUpcoming = stages.findIndex((stage) => stage.state === "upcoming");
        const canShowNext = status === "idle" || status === "progress" || status === "active";
        const events = Array.isArray(snapshot?.run?.events) ? snapshot.run.events : [];
        const latestSeq = {};
        for (const event of events) {
          if (!event || typeof event.seq !== "number") continue;
          if (!(event.stage in latestSeq) || event.seq > latestSeq[event.stage]) latestSeq[event.stage] = event.seq;
        }
        const staleKeys = new Set(stages.filter((stage) => stage.stale).map((stage) => stage.key));
        const addyByKey = new Map((route?.stages ?? []).filter((stage) => stage.owner === "addy").map((stage) => [stageKey(stage), stage]));
        const receipts = events
          .flatMap((event) => {
            if (!event || typeof event.seq !== "number") return [];
            const stage = addyByKey.get(event.stage);
            if (stage === undefined) return [];
            const phase = ADDY_PHASES.find((item) => item.id === stage.id);
            const note = typeof event.note === "string" ? event.note : "";
            let state = event.state === "running" ? "running" : event.state === "done" ? "done" : event.state === "skipped" ? "skipped" : "blocked";
            if (state === "blocked" && parseAddyNote(note).kind === "approval") state = "approval";
            return [{
              key: String(event.seq), phase: stage.id, label: phase?.label ?? String(stage.id).toUpperCase(),
              title: stage.title, command: stage.command ?? "", state, note,
              updatedAt: typeof event.at === "string" ? event.at : "", displayTime: formatReceiptTime(event.at),
              attempt: Number.isInteger(event.attempt) && event.attempt > 0 ? event.attempt : 0,
              seq: event.seq, stale: staleKeys.has(event.stage) && latestSeq[event.stage] === event.seq
            }];
          })
          .sort((a, b) => b.seq - a.seq);
        return {
          creator: { id: creator.id, name: creator.name, initials: creator.initials, kind: creator.kind, tagline: creator.tagline },
          stages: stages.map((stage, index) => ({ ...stage, isNext: canShowNext && index === firstUpcoming })),
          summary: { status, heading, detail, percent, total, done, skipped, resolved },
          signals, receipts
        };
      }

      function stageMatches(stage, query) {
        const needle = query.trim().toLowerCase();
        if (needle === "") return true;
        const creator = CREATOR_BY_ID.get(stage.owner);
        const haystack = [
          stage.title,
          stage.directive,
          stage.phaseLabel,
          stage.ownerName,
          stage.owner,
          creator?.name ?? "",
          creator?.kind ?? "",
          ...stage.skills,
          ...stage.skills.map(skillPurpose)
        ].join(" ").toLowerCase();
        return haystack.includes(needle);
      }

      function Icon({ size = 14, children }) {
        return h("svg", {
          width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
          strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true
        }, children);
      }

      function PathwayIcon({ size = 16 }) {
        return h("svg", { xmlns: "http://www.w3.org/2000/svg", width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true },
          h("g", { fill: "currentColor" },
            h("path", {
              fillRule: "evenodd",
              clipRule: "evenodd",
              d: "M10.013 13.9011C9.56125 13.5111 9.19887 13.0109 8.92762 12.4529C8.30132 11.1645 8.11552 9.50716 8.34394 7.8948C8.79854 4.68585 10.9957 1.25 15.3115 1.25C15.7257 1.25 16.0615 1.58579 16.0615 2C16.0615 2.41421 15.7257 2.75 15.3115 2.75C12.0274 2.75 10.2245 5.31415 9.82911 8.1052C9.72042 8.87239 9.72584 9.62583 9.83141 10.3087C9.91337 10.2038 10.0028 10.1049 10.0989 10.013C10.4889 9.56125 10.9891 9.19887 11.5471 8.92762C12.8355 8.30132 14.4928 8.11552 16.1052 8.34394C19.3142 8.79854 22.75 10.9957 22.75 15.3115C22.75 15.7257 22.4142 16.0615 22 16.0615C21.5858 16.0615 21.25 15.7257 21.25 15.3115C21.25 12.0274 18.6858 10.2245 15.8948 9.82911C15.2064 9.73159 14.5291 9.72593 13.9039 9.80205C14.5432 10.2171 15.0377 10.835 15.3839 11.5471C16.0102 12.8355 16.196 14.4928 15.9676 16.1052C15.513 19.3142 13.3158 22.75 9 22.75C8.58579 22.75 8.25 22.4142 8.25 22C8.25 21.5858 8.58579 21.25 9 21.25C12.2842 21.25 14.087 18.6858 14.4824 15.8948C14.6034 15.041 14.583 14.2041 14.4405 13.4626C14.0493 14.3192 13.3211 14.9619 12.4529 15.3839C11.1645 16.0102 9.50716 16.196 7.8948 15.9676C4.68585 15.513 1.25 13.3158 1.25 9C1.25 8.58579 1.58579 8.25 2 8.25C2.41421 8.25 2.75 8.58579 2.75 9C2.75 12.2842 5.31415 14.087 8.1052 14.4824C9.01339 14.6111 9.90232 14.5798 10.6778 14.4118C10.4306 14.276 10.2065 14.1033 10.013 13.9011ZM12.1335 13.243C11.728 13.2105 11.367 13.0658 11.0539 12.817C10.8919 12.6295 10.7846 12.3934 10.757 12.1335C10.7895 11.728 10.9342 11.367 11.183 11.0539C11.4021 10.8646 11.6877 10.75 12 10.75C12.6904 10.75 13.25 11.3096 13.25 12C13.25 12.6453 12.7611 13.1764 12.1335 13.243Z"
            })
          )
        );
      }

      function ChevronIcon({ up, size = 12 }) {
        return h(Icon, { size }, h("path", { d: up ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6" }));
      }

      function CloseIcon({ size = 13 }) {
        return h(Icon, { size }, h("path", { d: "M6 6l12 12M18 6L6 18" }));
      }

      function SearchIcon({ size = 15 }) {
        return h(Icon, { size },
          h("circle", { cx: 11, cy: 11, r: 7 }),
          h("path", { d: "M20 20l-4.2-4.2" })
        );
      }

      function CheckIcon({ size = 11 }) {
        return h(Icon, { size }, h("path", { d: "M5 12.5l4.2 4.2L19 7.5" }));
      }

      function RetryButton({ onRetry, className }) {
        return h("button", { type: "button", className: className ?? "pw-text-btn", onClick: onRetry }, "Retry");
      }

      function CreatorChoice({ creator, selected, busy, onToggle, comingSoon = false }) {
        const accent = ACCENTS[creator.id] ?? "#58a6ff";
        const body = h(React.Fragment, null,
          h("span", { className: "pw-choice-body" },
            h("span", { className: "pw-choice-name-row" },
              h("span", { className: "pw-choice-name" }, creator.name),
              comingSoon ? h("span", { className: "pw-coming-badge" }, "Coming soon") : null
            ),
            h("span", { className: "pw-choice-kind" }, creator.kind)
          ),
          h("span", { className: "pw-choice-tag" }, creator.tagline),
          comingSoon
            ? h("span", { className: "pw-choice-check", "aria-hidden": true }, "–")
            : h("span", { className: "pw-choice-check", "aria-hidden": true }, selected ? h(CheckIcon, { size: 11 }) : null)
        );
        if (comingSoon) {
          return h("div", {
            className: "pw-choice is-coming-soon",
            style: { "--pw-accent": accent },
            "aria-label": `${creator.name}, ${creator.kind}, coming soon`,
            title: `${creator.name} is coming soon.`
          },
            h("span", { className: "pw-choice-avatar", "aria-hidden": true }, creator.initials),
            body
          );
        }
        return h("button", {
          type: "button",
          role: "checkbox",
          "aria-checked": selected,
          className: `pw-choice${selected ? " is-selected" : ""}`,
          style: { "--pw-accent": accent },
          title: creator.description,
          disabled: busy,
          onClick: () => onToggle(creator.id)
        },
          h("span", { className: "pw-choice-avatar", "aria-hidden": true }, creator.initials),
          body
        );
      }

      function StageMark({ state, number }) {
        if (state === "done") return h("span", { className: "pw-mark is-done", "aria-hidden": true }, h(CheckIcon, { size: 11 }));
        if (state === "running") return h("span", { className: "pw-mark is-running", "aria-hidden": true }, h("span", { className: "pw-spinner" }));
        if (state === "skipped") return h("span", { className: "pw-mark is-skipped", "aria-hidden": true }, "–");
        if (state === "blocked") return h("span", { className: "pw-mark is-blocked", "aria-hidden": true }, "!");
        return h("span", { className: "pw-mark", "aria-hidden": true }, String(number));
      }

      const STATE_LABELS = { running: "Running", done: "Done", skipped: "Skipped", blocked: "Blocked", stale: "Needs recheck" };
      const NOTE_LABELS = { running: "Progress note", done: "Evidence", skipped: "Reason", blocked: "Blocked by", stale: "Evidence to recheck" };

      function StageRow({ stage, entry, state, expanded, onToggle }) {
        const accent = ACCENTS[stage.owner] ?? "#58a6ff";
        const detailId = `dsh-pathway-stage-${stage.key.replaceAll(":", "-")}`;
        const note = typeof entry?.note === "string" ? entry.note : "";
        const attempt = Number.isInteger(entry?.attempt) && entry.attempt > 1 ? entry.attempt : 0;
        return h("li", { className: `pw-stage is-${state}${expanded ? " is-expanded" : ""}`, style: { "--pw-accent": accent } },
          h("button", {
            type: "button",
            className: "pw-stage-head",
            "aria-expanded": expanded,
            "aria-controls": detailId,
            onClick: onToggle
          },
            h(StageMark, { state, number: stage.number }),
            h("span", { className: "pw-stage-copy" },
              h("span", { className: "pw-stage-topline" },
                h("span", { className: "pw-stage-title" }, stage.title),
                h("span", { className: "pw-stage-owner" }, stage.ownerName),
                STATE_LABELS[state] ? h("span", { className: `pw-state-label is-${state}` }, STATE_LABELS[state]) : null,
                attempt > 0 ? h("span", { className: "pw-attempt-badge" }, `Attempt ${attempt}`) : null
              ),
              expanded ? null : h("span", { className: "pw-stage-directive" }, stage.directive)
            ),
            h("span", { className: "pw-stage-side" },
              h("span", { className: "pw-stage-skills-count" }, `${stage.skills.length} skills`),
              h("span", { className: "pw-stage-chevron" }, h(ChevronIcon, { up: expanded, size: 12 }))
            )
          ),
          expanded
            ? h("div", { className: "pw-stage-detail", id: detailId },
                note !== ""
                  ? h("div", { className: `pw-stage-report is-${state}` },
                      h("span", { className: "pw-detail-label" }, NOTE_LABELS[state] ?? "Note"),
                      h("p", { className: "pw-stage-report-text" }, note)
                    )
                  : null,
                h("div", { className: "pw-detail-block" },
                  h("span", { className: "pw-detail-label" }, "What the agent does"),
                  h("p", { className: "pw-detail-directive" }, stage.directive)
                ),
                stage.doneWhen
                  ? h("div", { className: "pw-detail-block" },
                      h("span", { className: "pw-detail-label" }, "Done when"),
                      h("p", { className: "pw-detail-text" }, stage.doneWhen)
                    )
                  : null,
                h("div", { className: "pw-detail-block" },
                  h("span", { className: "pw-detail-label" }, `Skills it may load · ${stage.skills.length}`),
                  h("ul", { className: "pw-skill-list" },
                    stage.skills.map((id) => h("li", { key: id, className: "pw-skill-row" },
                      h("span", { className: "pw-skill-name" }, id),
                      h("span", { className: "pw-skill-purpose" }, skillPurpose(id) || "Installed with this bundle")
                    ))
                  )
                )
              )
            : null
        );
      }

      const ROUTE_NOTES = {
        guidance: "The agent follows this route and loads listed skills as needed. Progress stays unmarked until the agent reports a checkpoint.",
        progress: "Agent-reported progress. Stages without a report remain pending.",
        running: "Agent-reported progress. The active stage is highlighted below.",
        blocked: "The agent reported a blocker. Open that stage to see the reason.",
        stale: "A newer report reopened work. Marked evidence needs recheck before the route can complete.",
        complete: "Every stage is reported done or skipped. Read the evidence before trusting the result."
      };

      function RouteBoard({ snapshot, query, expandedStage, onExpandStage }) {
        const route = snapshot?.route;
        if (!route) return null;
        const progress = getProgress(snapshot);
        const entries = runEntries(snapshot);
        const visible = route.stages.filter((stage) => stageMatches(stage, query));
        if (visible.length === 0) return null;
        const groups = [];
        for (const stage of visible) {
          let group = groups[groups.length - 1];
          if (!group || group.phase !== stage.phase) {
            group = {
              phase: stage.phase,
              label: stage.phaseLabel,
              hint: DATA.phases.find((phase) => phase.id === stage.phase)?.hint ?? "",
              stages: []
            };
            groups.push(group);
          }
          group.stages.push(stage);
        }
        const uniqueSkills = new Set(route.stages.flatMap((stage) => stage.skills)).size;
        return h("section", { className: "pw-route", "aria-label": "Detailed pathway route" },
          h("div", { className: "pw-route-head" },
            h("div", { className: "pw-route-heading" },
              h("div", { className: "pw-route-eyebrow" }, "Route preview"),
              h("div", { className: "pw-route-title" },
                route.name,
                h("span", { className: "pw-route-meta" }, `${route.stages.length} stages · ${uniqueSkills} unique skills`),
                route.blend ? h("span", { className: "pw-route-blend" }, "Blended") : null
              )
            ),
            h("span", { className: `pw-route-status is-${progress.status}` },
              h("span", { className: "pw-status-dot", "aria-hidden": true }),
              progress.label
            )
          ),
          h("p", { className: "pw-route-note" }, ROUTE_NOTES[progress.status]),
          groups.map((group) => h("section", { key: group.phase, className: "pw-phase", title: group.hint },
            h("div", { className: "pw-phase-head" },
              h("span", { className: "pw-phase-label" }, group.label),
              h("span", { className: "pw-phase-count" }, `${group.stages.length} ${group.stages.length === 1 ? "stage" : "stages"}`)
            ),
            h("ul", { className: "pw-stage-list" },
              group.stages.map((stage) => {
                const key = stageKey(stage);
                return h(StageRow, {
                  key,
                  stage,
                  entry: entries[key],
                  state: progress.states[key] ?? "pending",
                  expanded: expandedStage === key,
                  onToggle: () => onExpandStage(expandedStage === key ? null : key)
                });
              })
            )
          ))
        );
      }

      function PathwayMenu(props) {
        const {
          sessionId, snapshot, loading, busy, error, query, onQuery, position,
          expandedStage, onExpandStage, onChoose, onClose, onRetry, popupRef, searchRef
        } = props;
        const selected = snapshot?.selected ?? [];
        const progress = getProgress(snapshot);
        const needle = query.trim().toLowerCase();
        const visibleCreators = DATA.creators.filter((creator) => {
          if (needle === "") return true;
          return [
            creator.name, creator.shortName, creator.kind, creator.tagline, creator.description,
            ...creator.stages.flatMap((stage) => [stage.title, stage.directive, ...stage.skills, ...stage.skills.map(skillPurpose)])
          ].join(" ").toLowerCase().includes(needle);
        });
        const visibleComingSoon = COMING_SOON.filter((creator) => needle === ""
          || [creator.name, creator.shortName, creator.kind, creator.tagline].join(" ").toLowerCase().includes(needle));
        const route = snapshot?.route ?? null;
        const visibleStages = route ? route.stages.filter((stage) => stageMatches(stage, query)).length : 0;
        const hint = selected.length === 0
          ? "Choose a method. You can blend several creators for one session."
          : progress.status === "guidance"
            ? "Guidance is on. The agent follows this route; nothing runs until you send a task."
            : progress.status === "complete"
              ? "Every stage is reported resolved."
              : progress.status === "stale"
                ? "Newer activity reopened earlier stages. Recheck the marked stages."
              : "Progress is reported by the agent as it works.";
        return createPortal(h("div", {
          ref: popupRef,
          id: `dsh-pathway-panel-${sessionId}`,
          className: "dsh-pathway-popover",
          role: "dialog",
          "aria-label": "Pathway creator menu",
          tabIndex: -1,
          style: { left: `${position.left}px`, bottom: `${position.bottom}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` }
        },
          h("div", { className: "pw-menu-search" },
            h("span", { className: "pw-search-icon", "aria-hidden": true }, h(SearchIcon, { size: 15 })),
            h("input", {
              ref: searchRef,
              type: "search",
              className: "pw-search-input",
              placeholder: "Search creators, stages, or skills…",
              value: query,
              onChange: (event) => onQuery(event.target.value),
              "aria-label": "Search pathway creators, stages, or skills",
              autoComplete: "off",
              spellCheck: false
            }),
            h("button", { type: "button", className: "pw-icon-btn", "aria-label": "Close pathway menu", onClick: onClose }, h(CloseIcon, { size: 14 }))
          ),
          h("div", { className: "pw-menu-body" },
            error
              ? h("div", { className: "pw-menu-error", role: "alert" },
                  h("span", null, error),
                  h(RetryButton, { onRetry })
                )
              : null,
            loading && !snapshot
              ? h("div", { className: "pw-menu-loading" }, "Loading your pathway…")
              : h(React.Fragment, null,
                  h("section", { className: "pw-section", "aria-label": "Creator methods" },
                    h("div", { className: "pw-group-label" }, "Creator methods"),
                    visibleCreators.length + visibleComingSoon.length > 0
                      ? h("div", { className: "pw-choice-list", role: "group", "aria-label": "Choose one or more creators" },
                          visibleCreators.map((creator) => h(CreatorChoice, {
                            key: creator.id,
                            creator,
                            selected: selected.includes(creator.id),
                            busy: busy !== null,
                            onToggle: (id) => onChoose(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
                          })),
                          visibleComingSoon.map((creator) => h(CreatorChoice, { key: creator.id, creator, comingSoon: true }))
                        )
                      : h("div", { className: "pw-menu-empty" }, "No creators match this search.")
                  ),
                  route
                    ? h("section", { className: "pw-route-section", "aria-label": "Selected route stages" },
                        visibleStages > 0
                          ? h(RouteBoard, { snapshot, query, expandedStage, onExpandStage })
                          : h("div", { className: "pw-menu-empty" }, "No stages match this search.")
                      )
                    : h("div", { className: "pw-menu-empty pw-no-route" }, "Choose a creator above to see every stage, its directive, skills, and done criteria.")
                )
          ),
          h("div", { className: "pw-menu-foot" },
            h("span", { className: "pw-menu-hint" }, busy !== null ? "Saving pathway…" : hint),
            h("div", { className: "pw-menu-foot-actions" },
              selected.length > 0
                ? h("button", { type: "button", className: "pw-text-btn", disabled: busy !== null, onClick: () => onChoose([]) }, "Clear selection")
                : null
            )
          )
        ), document.body);
      }

      function PathwayPickerButton({ sessionId }) {
        return h("button", {
          id: `dsh-pathway-picker-${sessionId}`,
          type: "button",
          className: "dsh-pathway-picker-btn",
          "data-dsh-pathway-toggle": "true",
          "aria-haspopup": "dialog",
          "aria-controls": `dsh-pathway-panel-${sessionId}`,
          title: "Pathway: choose or blend creator methods",
          onClick: () => window.dispatchEvent(new CustomEvent("dsh-pathway:open", { detail: { sessionId, toggle: true } }))
        },
          h("span", { className: "dsh-pathway-picker-icon" }, h(PathwayIcon, { size: 16 })),
          h("span", null, "Pathway"),
          h("span", { className: "dsh-pathway-picker-chevron" }, h(ChevronIcon, { size: 11 }))
        );
      }

      function PathwayDock(props) {
        const { sessionId, readPathway, selectPathway, openAddyDeck, syncAddyDeck, openPstackDeck, syncPstackDeck, openMattDeck, syncMattDeck, openSuperpowersDeck, syncSuperpowersDeck, openEmilDeck, syncEmilDeck } = props;
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [busy, setBusy] = useState(null);
        const [error, setError] = useState(null);
        const [open, setOpen] = useState(false);
        const [query, setQuery] = useState("");
        const [expandedStage, setExpandedStage] = useState(null);
        const [position, setPosition] = useState(null);
        const alive = useRef(true);
        const requests = useRef(0);
        const busyRef = useRef(false);
        const readRef = useRef(readPathway);
        readRef.current = readPathway;
        const popupRef = useRef(null);
        const searchRef = useRef(null);
        const pstackTabSelections = useRef(new Map());
        const mattTabSelections = useRef(new Map());
        const superpowersTabSelections = useRef(new Map());
        const emilTabSelections = useRef(new Map());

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
          return () => { alive.current = false; };
        }, [fetchSnapshot, sessionId]);

        useEffect(() => {
          if (!snapshot?.route) return undefined;
          const tick = () => {
            if (document.visibilityState === "visible" && !busyRef.current) fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          return () => {
            clearInterval(timer);
            window.removeEventListener("focus", tick);
          };
        }, [snapshot?.route?.id, fetchSnapshot]);

        useEffect(() => {
          const onOpen = (event) => {
            const detail = event?.detail ?? {};
            if (detail.sessionId !== sessionId) return;
            setOpen((value) => (detail.toggle ? !value : true));
          };
          window.addEventListener("dsh-pathway:open", onOpen);
          return () => window.removeEventListener("dsh-pathway:open", onOpen);
        }, [sessionId]);

        useEffect(() => {
          if (!open) return undefined;
          setQuery("");
          setExpandedStage(null);
          fetchSnapshot({ silent: true });
          return undefined;
        }, [open, fetchSnapshot]);

        const reposition = useCallback(() => {
          const rect = document.getElementById(`dsh-pathway-picker-${sessionId}`)?.getBoundingClientRect();
          const margin = 12;
          const gap = 10;
          const width = Math.min(860, window.innerWidth - margin * 2);
          const fallbackLeft = (window.innerWidth - width) / 2;
          const left = Math.max(margin, Math.min(rect?.left ?? fallbackLeft, window.innerWidth - width - margin));
          const bottom = rect ? Math.max(margin, window.innerHeight - rect.top + gap) : Math.max(margin, window.innerHeight - 180);
          const maxHeight = Math.max(260, Math.min(680, window.innerHeight - bottom - margin));
          setPosition({ left, bottom, width, maxHeight });
        }, [sessionId]);

        useEffect(() => {
          if (!open) {
            setPosition(null);
            return undefined;
          }
          reposition();
          const frame = requestAnimationFrame(reposition);
          window.addEventListener("resize", reposition);
          document.addEventListener("scroll", reposition, true);
          return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", reposition);
            document.removeEventListener("scroll", reposition, true);
          };
        }, [open, reposition]);

        const hasPosition = position !== null;
        useEffect(() => {
          if (!open || !hasPosition) return undefined;
          const frame = requestAnimationFrame(() => searchRef.current?.focus());
          return () => cancelAnimationFrame(frame);
        }, [open, hasPosition]);

        useEffect(() => {
          if (!open) return undefined;
          const onPointer = (event) => {
            const target = event.target;
            if (popupRef.current?.contains(target)) return;
            if (typeof target?.closest === "function" && target.closest('[data-dsh-pathway-toggle="true"]')) return;
            setOpen(false);
          };
          const onKey = (event) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            const button = document.getElementById(`dsh-pathway-picker-${sessionId}`);
            if (typeof button?.focus === "function") button.focus();
          };
          document.addEventListener("pointerdown", onPointer, true);
          document.addEventListener("keydown", onKey, true);
          return () => {
            document.removeEventListener("pointerdown", onPointer, true);
            document.removeEventListener("keydown", onKey, true);
          };
        }, [open, sessionId]);

        async function choose(next) {
          if (!snapshot || busyRef.current) return;
          const previous = snapshot;
          const selected = parseCreators(next);
          const ticket = ++requests.current;
          busyRef.current = true;
          setBusy(next.length === 0 ? "clear" : "save");
          setError(null);
          setExpandedStage(null);
          setSnapshot({ ...snapshot, selected, source: "session", route: buildRoute(selected), run: null });
          try {
            const saved = await selectPathway(selected);
            if (alive.current && ticket === requests.current) setSnapshot(saved);
          } catch (cause) {
            if (alive.current && ticket === requests.current) {
              setSnapshot(previous);
              setError(errorText(cause));
            }
          } finally {
            busyRef.current = false;
            if (alive.current) setBusy(null);
          }
        }

        const selected = snapshot?.selected ?? [];
        const selectedKey = selected.join(",");
        const hasSnapshot = snapshot !== null;
        useEffect(() => {
          if (!hasSnapshot) return;
          const ids = selectedKey.split(",").filter(Boolean);
          syncAddyDeck(ids.includes("addy"));
          const pstackSelected = ids.includes("pstack");
          if (pstackTabSelections.current.get(sessionId) !== pstackSelected) {
            pstackTabSelections.current.set(sessionId, pstackSelected);
            syncPstackDeck(pstackSelected);
          }
          const mattSelected = ids.includes("matt");
          if (mattTabSelections.current.get(sessionId) !== mattSelected) {
            mattTabSelections.current.set(sessionId, mattSelected);
            syncMattDeck(mattSelected);
          }
          const superpowersSelected = ids.includes("superpowers");
          if (superpowersTabSelections.current.get(sessionId) !== superpowersSelected) {
            superpowersTabSelections.current.set(sessionId, superpowersSelected);
            syncSuperpowersDeck(superpowersSelected);
          }
          const emilSelected = ids.includes("emil");
          if (emilTabSelections.current.get(sessionId) !== emilSelected) {
            emilTabSelections.current.set(sessionId, emilSelected);
            syncEmilDeck(emilSelected);
          }
        }, [hasSnapshot, selectedKey, sessionId]);
        const route = snapshot?.route ?? null;
        const progress = getProgress(snapshot);
        const updated = formatClock(snapshot?.updatedAt);

        return h(React.Fragment, null,
          route
            ? h("div", { className: "dsh-pathway-root" },
                h("div", { className: "pw-bar", role: "region", "aria-label": "Pathway status" },
                  h("button", {
                    type: "button",
                    className: "pw-bar-main",
                    "data-dsh-pathway-toggle": "true",
                    "aria-expanded": open,
                    "aria-controls": `dsh-pathway-panel-${sessionId}`,
                    "aria-label": `Pathway: ${progress.label}. Open pathway details.`,
                    onClick: () => setOpen((value) => !value)
                  },
                    h("span", { className: "pw-bar-brand" },
                      h(PathwayIcon, { size: 15 }),
                      h("span", null, "Pathway")
                    ),
                    selected.map((id) => {
                      const creator = CREATOR_BY_ID.get(id);
                      return h("span", {
                        key: id,
                        className: "pw-bar-item pw-bar-creator",
                        style: { "--pw-accent": ACCENTS[id] ?? "#58a6ff" },
                        title: `${creator.name} · ${creator.stages.length} stages`
                      },
                        h("span", { className: "pw-bar-dot", "aria-hidden": true }),
                        h("span", { className: "pw-bar-name" }, creator.shortName),
                        h("span", { className: "pw-bar-count" }, String(creator.stages.length))
                      );
                    }),
                    h("span", { className: `pw-bar-item pw-bar-state is-${progress.status}` },
                      h("span", { className: "pw-bar-dot", "aria-hidden": true }),
                      h("span", { className: "pw-bar-state-label" }, progress.label)
                    ),
                    progress.anyReported
                      ? h("span", { className: "pw-bar-item pw-bar-progress", title: `${progress.counts.done} done, ${progress.counts.skipped} skipped, ${progress.counts.stale} need recheck, ${progress.total} stages` }, `${progress.resolved}/${progress.total}`)
                      : null,
                    updated
                      ? h("span", { className: "pw-bar-item pw-bar-updated", title: `Last updated ${updated}` }, updated)
                      : null
                  ),
                  selected.includes("addy")
                    ? h("button", {
                        type: "button",
                        className: "pw-bar-deck",
                        title: "Open the Addy Osmani release deck",
                        "aria-label": "Open Addy deck",
                        onClick: openAddyDeck
                      }, "Addy deck")
                    : null,
                  selected.includes("pstack")
                    ? h("button", {
                        type: "button",
                        className: "pw-bar-deck",
                        title: "Open the PStack playbook deck",
                        "aria-label": "Open PStack deck",
                        onClick: openPstackDeck
                      }, "PStack deck")
                    : null,
                  selected.includes("matt")
                    ? h("button", {
                        type: "button",
                        className: "pw-bar-deck",
                        title: "Open the Matt Pocock skill chain deck",
                        "aria-label": "Open Matt deck",
                        onClick: openMattDeck
                      }, "Matt deck")
                    : null,
                  selected.includes("superpowers")
                    ? h("button", {
                        type: "button",
                        className: "pw-bar-deck",
                        title: "Open the Superpowers delivery deck",
                        "aria-label": "Open Superpowers deck",
                        onClick: openSuperpowersDeck
                      }, "Superpowers deck")
                    : null,
                  selected.includes("emil")
                    ? h("button", {
                        type: "button",
                        className: "pw-bar-deck",
                        title: "Open the Emil Kowalski design engineering deck",
                        "aria-label": "Open Emil deck",
                        onClick: openEmilDeck
                      }, "Emil deck")
                    : null,
                  h("button", {
                    type: "button",
                    className: "pw-bar-clear",
                    "aria-label": "Clear pathway selection",
                    title: "Clear pathway selection",
                    disabled: busy !== null,
                    onClick: () => choose([])
                  }, h(CloseIcon, { size: 13 }))
                )
              )
            : null,
          open && position
            ? h(PathwayMenu, {
                sessionId, snapshot, loading, busy, error, query, position, expandedStage,
                onQuery: setQuery,
                onExpandStage: setExpandedStage,
                onChoose: choose,
                onClose: () => setOpen(false),
                onRetry: () => fetchSnapshot(),
                popupRef, searchRef
              })
            : null
        );
      }

      function AddySignalIcon({ kind, size = 16 }) {
        if (kind === "bug") {
          return h(Icon, { size }, h("rect", { x: 8, y: 8, width: 8, height: 11, rx: 4 }), h("path", { d: "M9 4l2 4M15 4l-2 4M4 11h4M16 11h4M4 17h4M16 17h4" }));
        }
        if (kind === "question") {
          return h(Icon, { size }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M9.6 9.2a2.5 2.5 0 1 1 3.7 2.2c-.9.5-1.3 1-1.3 1.9M12 17h.01" }));
        }
        if (kind === "approval") {
          return h(Icon, { size }, h("path", { d: "M12 3l8 3v6c0 5-3.6 8-8 9-4.4-1-8-4-8-9V6z" }), h("path", { d: "M8.5 12.2l2.4 2.4 4.6-5" }));
        }
        return h(Icon, { size }, h("path", { d: "M12 3l8.5 15h-17z" }), h("path", { d: "M12 9v4.5M12 17h.01" }));
      }

      function AddyStage({ stage, expanded, onToggle, onHistory }) {
        const color = ADDY_PHASE_COLORS[stage.id] ?? "#99a3b0";
        const detailId = `dsh-addy-detail-${stage.key.replaceAll(":", "-")}`;
        const stateLabels = { done: "Complete", active: "Running", blocked: "Blocked", approval: "Approval needed", skipped: "Skipped", stale: "Needs recheck", upcoming: stage.isNext ? "Up next" : "Pending" };
        const evidenceNote = stage.note !== "" ? (parseAddyNote(stage.note).text || stage.note) : "";
        const evidence = stage.state === "upcoming"
          ? "Not started."
          : evidenceNote || (stage.state === "active" ? "No progress note yet." : stage.state === "skipped" ? "Skipped without a note." : "No evidence note was recorded.");
        const meta = stage.updatedAt ? `Agent-reported · ${stage.timeLabel}` : stage.state === "upcoming" ? "Not started" : stateLabels[stage.state];
        return h("li", { className: `addy-stage is-${stage.state}${expanded ? " is-expanded" : ""}`, style: { "--phase": color } },
          h("span", { className: "addy-stage-rail", "aria-hidden": true },
            stage.state === "done" || stage.state === "skipped" ? h("span", { className: "addy-stage-mark is-done" }, h(CheckIcon, { size: 11 })) : h("span", { className: "addy-stage-mark" }, String(stage.index + 1).padStart(2, "0"))
          ),
          h("div", { className: "addy-stage-card" },
            h("button", {
              type: "button", className: "addy-stage-head", "aria-expanded": expanded, "aria-controls": detailId, onClick: onToggle
            },
              h("span", { className: "addy-stage-meta" },
                h("span", { className: "addy-stage-phase" }, stage.label),
                h("span", { className: "addy-stage-tags" },
                  stage.attempt > 1 ? h("span", { className: "addy-attempt-badge" }, `Attempt ${stage.attempt}`) : null,
                  h("span", { className: `addy-stage-state is-${stage.state}` }, stateLabels[stage.state])
                )
              ),
              h("span", { className: "addy-stage-title" }, stage.title),
              expanded ? null : h("span", { className: "addy-stage-foot" },
                stage.command ? h("span", { className: "addy-command" }, stage.command) : null,
                h("span", { className: "addy-stage-count", title: stage.skills.join(", ") }, `${stage.skills.length} skills`)
              )
            ),
            expanded
              ? h("div", { className: "addy-stage-detail", id: detailId },
                  h("div", { className: "addy-stage-detail-top" },
                    stage.command ? h("span", { className: "addy-command" }, stage.command) : null,
                    h("span", { className: "addy-stage-reported" }, meta)
                  ),
                  h("div", { className: "addy-detail-block" },
                    h("span", { className: "addy-detail-label" }, "What happens here"),
                    h("p", null, stage.directive)
                  ),
                  stage.doneWhen
                    ? h("div", { className: "addy-detail-block" },
                        h("span", { className: "addy-detail-label" }, "Done when"),
                        h("p", null, stage.doneWhen)
                      )
                    : null,
                  h("div", { className: "addy-evidence" },
                    h("span", { className: "addy-detail-label" }, "Evidence so far"),
                    h("p", null, evidence)
                  )
                )
              : null
          ),
          stage.signal
            ? h("div", { className: `addy-attention is-${stage.signal.kind}` },
                h("span", { className: "addy-attention-icon", "aria-hidden": true }, h(AddySignalIcon, { kind: stage.signal.kind, size: 16 })),
                h("div", { className: "addy-attention-body" },
                  h("div", { className: "addy-attention-meta" },
                    h("span", { className: "addy-attention-label" }, ADDY_SIGNAL_LABELS[stage.signal.kind]),
                    h("span", null, `${addyPhaseName(stage.label)} · ${stage.timeLabel}`)
                  ),
                  h("h3", { className: "addy-attention-title" }, stage.signal.title),
                  stage.signal.detail || stage.signal.text === ""
                    ? h("p", { className: "addy-attention-text" }, stage.signal.detail || ADDY_SIGNAL_NOTES[stage.signal.kind])
                    : null,
                  h("p", { className: "addy-attention-hint" },
                    stage.signal.kind === "approval" ? "Reply in chat to approve or request changes."
                      : stage.signal.kind === "question" ? "Answer in chat to unblock this phase."
                        : "Fix this in chat, then report the phase again."
                  ),
                  h("button", { type: "button", className: "addy-attention-action", onClick: onHistory }, stage.signal.kind === "approval" ? "Review receipts" : "View history")
                )
              )
            : null
        );
      }

      function AddySummary({ model }) {
        const { summary, stages, signals } = model;
        return h("section", { className: `addy-summary is-${summary.status}`, "aria-label": "Release pipeline status" },
          h("div", { className: "addy-summary-top" },
            h("span", { className: "addy-eyebrow" }, "Release pipeline"),
            h("span", { className: "addy-percent" }, `${summary.percent}%`)
          ),
          h("h2", { className: "addy-summary-heading" }, summary.heading),
          h("p", { className: "addy-summary-detail" }, summary.detail),
          h("div", {
            className: "addy-progress", role: "progressbar", "aria-label": "Addy pathway progress",
            "aria-valuemin": 0, "aria-valuemax": summary.total, "aria-valuenow": summary.resolved, "aria-valuetext": `${summary.resolved} of ${summary.total} phases done`
          }, stages.map((stage) => h("span", {
            key: stage.key, className: `addy-progress-seg is-${stage.state}`, style: { "--phase": ADDY_PHASE_COLORS[stage.id] }
          }))),
          h("div", { className: "addy-signals" },
            h("span", { className: "addy-signals-label" }, "Open signals"),
            signals.length > 0
              ? signals.map((signal) => h("span", { key: signal.kind, className: `addy-signal is-${signal.kind}` },
                  h("span", { className: "addy-signal-dot", "aria-hidden": true }),
                  ADDY_SIGNAL_LABELS[signal.kind],
                  signal.count > 1 ? ` · ${signal.count}` : null
                ))
              : h("span", { className: "addy-signal is-clear" }, h(CheckIcon, { size: 10 }), "All clear")
          )
        );
      }

      function AddyHistory({ model }) {
        if (model.receipts.length === 0) {
          return h("div", { className: "addy-empty" },
            h("strong", null, "No receipts yet"),
            h("span", null, "When the agent reports a stage, its note and time appear here.")
          );
        }
        const labels = { running: "In progress", done: "Done", skipped: "Skipped", blocked: "Blocked", approval: "Awaiting approval" };
        return h("ol", { className: "addy-receipts", "aria-label": "Addy pathway receipts" },
          model.receipts.map((receipt) => {
            const note = receipt.note !== "" ? (parseAddyNote(receipt.note).text || receipt.note) : "";
            return h("li", { key: receipt.key, className: `addy-receipt is-${receipt.state}${receipt.stale ? " is-stale" : ""}`, style: { "--phase": ADDY_PHASE_COLORS[receipt.phase] ?? "#99a3b0" } },
              h("div", { className: "addy-receipt-top" },
                h("span", { className: "addy-receipt-phase" }, receipt.label),
                h("span", { className: "addy-receipt-time" }, receipt.displayTime || "Time not recorded")
              ),
              h("div", { className: "addy-receipt-title-row" },
                h("h3", { className: "addy-receipt-title" }, receipt.title),
                h("span", { className: "addy-receipt-tags" },
                  receipt.attempt > 1 ? h("span", { className: "addy-attempt-badge" }, `Attempt ${receipt.attempt}`) : null,
                  h("span", { className: `addy-receipt-state is-${receipt.state}${receipt.stale ? " is-stale" : ""}` }, receipt.stale ? "Needs recheck" : labels[receipt.state] ?? receipt.state)
                )
              ),
              note !== "" ? h("p", { className: "addy-receipt-note" }, note) : null,
              receipt.command ? h("span", { className: "addy-command" }, receipt.command) : null
            );
          })
        );
      }

      function AddyDeck(props) {
        const { sessionId, readPathway, closeDeck } = props;
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState(null);
        const [tab, setTab] = useState("run");
        const [expandedKey, setExpandedKey] = useState(null);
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
          return () => { alive.current = false; };
        }, [fetchSnapshot, sessionId]);

        useEffect(() => {
          const tick = () => {
            if (document.visibilityState === "visible") fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          return () => {
            clearInterval(timer);
            window.removeEventListener("focus", tick);
          };
        }, [fetchSnapshot]);

        const model = buildAddyDeck(snapshot);
        const activeKey = model?.stages.find((stage) => stage.state === "active")?.key ?? null;
        useEffect(() => {
          if (activeKey) setExpandedKey(activeKey);
        }, [activeKey]);

        function renderBody() {
          if (loading && !snapshot) return h("div", { className: "addy-loading" }, "Loading Addy's deck…");
          if (error && !snapshot) {
            return h("div", { className: "addy-empty", role: "alert" },
              h("strong", null, "Could not load the deck"),
              h("span", null, error),
              h(RetryButton, { onRetry: () => fetchSnapshot(), className: "addy-retry" })
            );
          }
          if (!model) {
            return h("div", { className: "addy-empty" },
              h("strong", null, "Addy is not on this pathway"),
              h("span", null, "Choose Addy Osmani in the Pathway menu to open a deck for this session."),
              h("button", { type: "button", className: "addy-retry", onClick: closeDeck }, "Close tab")
            );
          }
          if (tab === "history") return h(AddyHistory, { model });
          return h("div", { className: "addy-run" },
            h(AddySummary, { model }),
            h("ol", { className: "addy-stages", "aria-label": "Addy pathway phases" },
              model.stages.map((stage) => h(AddyStage, {
                key: stage.key, stage, expanded: expandedKey === stage.key,
                onToggle: () => setExpandedKey((value) => value === stage.key ? null : stage.key),
                onHistory: () => setTab("history")
              }))
            )
          );
        }

        const creator = model?.creator ?? CREATOR_BY_ID.get("addy");
        return h("div", { className: "dsh-addy-deck" },
          h("div", { className: "addy-shell" },
            h("header", { className: "addy-head" },
              h("div", { className: "addy-head-row" },
                h("span", { className: "addy-avatar", "aria-hidden": true }, creator?.initials ?? "AO"),
                h("div", { className: "addy-head-copy" },
                  h("span", { className: "addy-eyebrow" }, `${creator?.kind ?? "Engineering"} · Addy pathway`),
                  h("h1", { className: "addy-name" }, creator?.name ?? "Addy Osmani")
                ),
                h("button", { type: "button", className: "addy-close", "aria-label": "Close Addy deck", title: "Close Addy deck", onClick: closeDeck }, h(CloseIcon, { size: 16 }))
              ),
              h("p", { className: "addy-tagline" }, creator?.tagline ?? "Spec first, then build, test in a real browser, and ship.")
            ),
            h("div", { className: "addy-tabs", role: "tablist", "aria-label": "Addy deck views" },
              ["run", "history"].map((id) => h("button", {
                key: id, type: "button", role: "tab", "aria-selected": tab === id,
                className: `addy-tab${tab === id ? " is-active" : ""}`, onClick: () => setTab(id)
              }, id === "run" ? "Run" : "History"))
            ),
            h("div", { className: "addy-body", role: "tabpanel" },
              error && snapshot ? h("div", { className: "addy-inline-error", role: "alert" }, "Could not refresh. Showing the last report.") : null,
              renderBody()
            ),
            h("p", { className: "addy-foot" }, tab === "history"
              ? "Receipts are chronological agent-reported checkpoints, including re-runs. Times come from this session."
              : "Agent-reported progress. Nothing moves unless the agent records a checkpoint in chat.")
          )
        );
      }

      const PSTACK_KIND = "dsh-pathway-pstack";
      const PSTACK_NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
      const PSTACK_BOOKS = new Map((DATA.pstackPlaybooks ?? []).map((book) => [book.id, book]));
      const PSTACK_GREEN_FOOTER = "Green is not safe. Every PR gets an independent verdict before anything is armed; only the contiguous verified run from the root lands.";
      const PSTACK_EVIDENCE_DETAIL = "The panel attacked the patch. Only claims with a failing proof stay on the board.";
      const PSTACK_EVIDENCE_FOOTER = "pstack treats a finding as noise until a run proves it. Adversaries challenge the work through /interrogate; the evidence decides what stays open.";
      const PSTACK_GENERAL_FOOTER = "A playbook, not a production line.";

      function pstackWord(n) {
        return PSTACK_NUMBER_WORDS[n] ?? String(n);
      }

      function pstackName(label) {
        return `${label.charAt(0)}${label.slice(1).toLowerCase()}`;
      }

      function pstackPrList(lanes) {
        const prs = lanes.map((lane) => lane.pr);
        if (prs.length <= 1) return prs[0] ?? "";
        if (prs.length === 2) return `${prs[0]} and ${prs[1]}`;
        return `${prs.slice(0, -1).join(", ")}, and ${prs[prs.length - 1]}`;
      }

      function buildPstackEvidence(playbookId, raw) {
        const source = raw && typeof raw === "object" ? raw : {};
        const list = Array.isArray(source.findings) ? source.findings : [];
        const findings = list
          .filter((item) => item && typeof item === "object" && (item.verdict === "kept" || item.verdict === "dismissed"))
          .map((item) => ({
            verdict: item.verdict,
            label: item.verdict === "kept" ? "PROVEN · KEPT" : "DISMISSED · NO REPRO",
            proof: typeof item.proof === "string" ? item.proof : "",
            title: typeof item.title === "string" ? item.title : "",
            detail: typeof item.detail === "string" ? item.detail : ""
          }));
        const keptCount = findings.filter((item) => item.verdict === "kept").length;
        const dismissedCount = findings.filter((item) => item.verdict === "dismissed").length;
        const adversaries = Number.isInteger(source.adversaries) && source.adversaries >= 0 ? source.adversaries : 0;
        const reruns = Number.isInteger(source.reruns) && source.reruns >= 0 ? source.reruns : 0;
        const runId = typeof source.runId === "string" ? source.runId : "";
        let heading = "No proof ledger yet.";
        let detail = "No findings have been recorded yet. The agent records the proof ledger through the evidence action.";
        if (findings.length > 0) {
          heading = keptCount === 0 ? "No finding survives a rerun." : `${pstackWord(keptCount)} ${keptCount === 1 ? "finding survives" : "findings survive"} a rerun.`;
          detail = PSTACK_EVIDENCE_DETAIL;
        }
        const aside = findings.length === 0
          ? null
          : keptCount > 0
            ? { heading: "Back to Fix with the stronger repro.", detail: "The kept finding reopens the runbook. Dismissed claims leave no work behind." }
            : { heading: "No reopening needed.", detail: "Every dismissed claim leaves no work behind." };
        return {
          badge: keptCount > 0 ? "FIX NEEDED" : "NO PROOF",
          heading,
          detail,
          keptCount,
          dismissedCount,
          adversaries,
          reruns,
          counters: [{ label: "PROVEN", count: keptCount }, { label: "DISMISSED", count: dismissedCount }],
          metaLabel: `${adversaries} ${adversaries === 1 ? "adversary" : "adversaries"} · ${reruns} ${reruns === 1 ? "rerun" : "reruns"}`,
          ledgerLabel: `${playbookId ?? "pstack"} · run ${runId || "—"}`,
          findings,
          aside,
          footer: PSTACK_EVIDENCE_FOOTER
        };
      }

      function buildPstackRunbook(def, state, evidence) {
        const rawEvents = Array.isArray(state.run?.events) ? state.run.events : [];
        const events = rawEvents.filter((event) => event && typeof event === "object" && def.steps.some((step) => step.id === event.stage));
        const ticket = (event) => (typeof event.seq === "number" ? event.seq : 0);
        const latestFor = (id) => {
          let latest = null;
          for (const event of events) {
            if (event.stage !== id) continue;
            if (latest === null || ticket(event) >= ticket(latest)) latest = event;
          }
          return latest;
        };
        const base = def.steps.map((step, index) => {
          const mine = events.filter((event) => event.stage === step.id);
          const event = latestFor(step.id);
          const note = typeof event?.note === "string" ? event.note.trim() : "";
          const lines = note.split("\n");
          const firstLine = (lines[0] ?? "").trim();
          const rest = lines.slice(1).join("\n").trim();
          const runningCount = mine.filter((item) => item.state === "running").length;
          const attempt = Number.isInteger(event?.attempt) && event.attempt > 0 ? event.attempt : runningCount;
          let stage = "";
          if (event?.state === "done") stage = "done";
          else if (event?.state === "skipped") stage = "skipped";
          else if (event?.state === "blocked") stage = "blocked";
          else if (event?.state === "running") stage = attempt > 1 ? "reopened" : "running";
          return { step, index, note, firstLine, rest, attempt, stage };
        });
        const total = base.length;
        const resolved = base.filter((item) => item.stage === "done" || item.stage === "skipped").length;
        const active = base.find((item) => item.stage === "running" || item.stage === "reopened" || item.stage === "blocked") ?? null;
        const reopenedStep = base.find((item) => item.attempt > 1) ?? null;
        const firstPending = base.findIndex((item) => item.stage === "");
        const steps = base.map((item, index) => {
          const stage = item.stage || (index === firstPending ? "upcoming" : "pending");
          const pending = stage === "upcoming" || stage === "pending";
          const working = stage === "running" || stage === "reopened" || stage === "blocked";
          let statusText = "Pending";
          if (stage === "done") statusText = item.attempt > 1 ? "Done after reopen" : "Done";
          else if (stage === "skipped") statusText = "Skipped";
          else if (stage === "running") statusText = "In progress";
          else if (stage === "reopened") statusText = "Reopened by proof";
          else if (stage === "blocked") statusText = "Blocked";
          else if (stage === "upcoming") statusText = "Up next";
          return {
            id: item.step.id,
            index: String(index + 1).padStart(2, "0"),
            label: item.step.label,
            title: item.step.title,
            state: stage,
            statusText,
            summary: item.firstLine || (pending ? item.step.doneWhen : ""),
            paragraph: working ? item.rest || item.step.doneWhen : "",
            attempt: item.attempt,
            attemptLabel: item.attempt > 1 ? `ATTEMPT ${item.attempt}` : "",
            skills: Array.isArray(item.step.skills) ? [...item.step.skills] : [],
            doneWhen: item.step.doneWhen
          };
        });
        let stateName = "guidance";
        let badge = "READY";
        let tone = "idle";
        let heading = "The playbook is ready.";
        let detail = "Report progress as each step actually happens.";
        let signals = [];
        if (total > 0 && resolved === total) {
          stateName = "complete";
          badge = "COMPLETE";
          tone = "complete";
          heading = "Shipped on evidence.";
          detail = `${resolved} of ${total} steps done`;
          if (reopenedStep) detail += ` · A kept proof reopened ${pstackName(reopenedStep.step.label)} once. The stronger repro closes it.`;
          else detail += " · Every step is reported done.";
          signals = [{ label: "ALL CLEAR", tone: "complete" }];
        } else if (active?.stage === "blocked") {
          stateName = "blocked";
          badge = "BLOCKED";
          tone = "reopened";
          heading = `Blocked in ${pstackName(active.step.label)}.`;
          detail = active.firstLine || active.step.doneWhen;
          signals = [{ label: "BLOCKED", tone: "reopened" }];
        } else if (active?.stage === "reopened") {
          stateName = "reopened";
          badge = "REOPENED BY PROOF";
          tone = "reopened";
          const name = pstackName(active.step.label);
          heading = `Evidence reopened ${name}.`;
          detail = `Attempt ${active.attempt} · ${active.firstLine || active.rest || active.step.doneWhen}`;
          signals = [{ label: "REOPENED", tone: "reopened" }];
        } else if (active?.stage === "running") {
          stateName = "running";
          badge = "IN PROGRESS";
          tone = "running";
          heading = `Working through ${pstackName(active.step.label)}.`;
          detail = `${resolved} of ${total} steps done · Attempt ${Math.max(1, active.attempt)}`;
          signals = [{ label: "IN PROGRESS", tone: "running" }];
        } else if (resolved > 0) {
          const nextStep = steps.find((step) => step.state === "upcoming") ?? steps.find((step) => step.state === "pending");
          stateName = "running";
          badge = "IN PROGRESS";
          tone = "running";
          heading = nextStep ? `Working through ${pstackName(nextStep.label)}.` : "Playbook in progress.";
          detail = `${resolved} of ${total} steps done`;
          signals = [{ label: "IN PROGRESS", tone: "running" }];
        }
        let footer = PSTACK_GENERAL_FOOTER;
        if (reopenedStep) {
          const name = pstackName(reopenedStep.step.label);
          footer = stateName === "complete"
            ? `A playbook, not a production line. ${name} was reopened by a failing proof from /interrogate, then closed on evidence.`
            : `A playbook, not a production line. ${name} was reopened by a failing proof from /interrogate. Close it on evidence.`;
        } else if (evidence.keptCount > 0) {
          footer = "A playbook, not a production line. A kept proof from /interrogate can reopen Fix. Close it on evidence.";
        }
        let receipt = null;
        if (stateName === "complete") {
          const kept = evidence.keptCount;
          const dismissed = evidence.dismissedCount;
          const reopenedName = reopenedStep ? pstackName(reopenedStep.step.label) : "Fix";
          let receiptDetail;
          if (evidence.findings.length > 0) {
            receiptDetail = kept > 0
              ? `Interrogate kept ${pstackWord(kept).toLowerCase()} ${kept === 1 ? "finding" : "findings"} and dismissed ${pstackWord(dismissed).toLowerCase()} ${dismissed === 1 ? "finding" : "findings"}.`
              : "Interrogate dismissed every finding; no claim stayed open.";
            if (reopenedStep) receiptDetail += kept > 0
              ? ` The kept finding reopened ${reopenedName} once; the proof now passes on every recorded run.`
              : ` ${reopenedName} was reopened and is now closed on evidence.`;
            else receiptDetail += " The proof now passes on every recorded run.";
          } else {
            receiptDetail = reopenedStep
              ? `${reopenedName} was reopened and is now closed on evidence; every step is reported done.`
              : "Every step is reported done with the proof on the real surface.";
          }
          const stats = [`${resolved} steps done`, `${kept} proven`, `${dismissed} dismissed`];
          if (reopenedStep) stats.push("reopen closed");
          receipt = { title: "The proof trail ships with the fix.", detail: receiptDetail, stats };
        }
        return {
          state: stateName,
          badge,
          tone,
          heading,
          detail,
          progress: {
            total,
            resolved,
            percent: total === 0 ? 0 : Math.round((resolved / total) * 100),
            segments: steps.map((step) => ({ key: step.id, state: step.state === "upcoming" ? "pending" : step.state === "skipped" ? "done" : step.state }))
          },
          signals,
          countLabel: `${resolved} / ${total} done`,
          steps,
          receipt,
          stack: null,
          footer
        };
      }

      function buildPstackStack(def, state) {
        const source = Array.isArray(state.lanes) ? state.lanes : [];
        const lanes = source
          .filter((lane) => lane && typeof lane === "object" && typeof lane.pr === "string" && lane.pr !== "")
          .map((lane) => {
            const laneState = lane.state === "verified" || lane.state === "held" ? lane.state : "queued";
            return {
              pr: lane.pr,
              state: laneState,
              stateLabel: laneState.toUpperCase(),
              title: typeof lane.title === "string" ? lane.title : "",
              detail: typeof lane.detail === "string" ? lane.detail : "",
              meta: typeof lane.meta === "string" ? lane.meta : ""
            };
          });
        const total = lanes.length;
        const verifiedLanes = lanes.filter((lane) => lane.state === "verified");
        const heldLanes = lanes.filter((lane) => lane.state === "held");
        const queuedLanes = lanes.filter((lane) => lane.state === "queued");
        const verifiedCount = verifiedLanes.length;
        const firstHeld = heldLanes[0] ?? null;
        let stateName = "stack-waiting";
        let badge = "STACK WAITING";
        let tone = "pending";
        let heading = "No PRs in the stack yet.";
        let detail = "Report each PR lane with its independent verdict.";
        let signals = [];
        if (total > 0 && firstHeld) {
          stateName = "stack-held";
          badge = `HELD ON ${firstHeld.pr}`;
          tone = "held";
          if (verifiedCount > 0) {
            heading = `${pstackWord(verifiedCount)} ${verifiedCount === 1 ? "PR" : "PRs"} cleared. The stack holds on ${firstHeld.pr}.`;
            detail = `Independent verification is green for ${pstackPrList(verifiedLanes)}. ${firstHeld.pr} failed its own check, so nothing lands yet.`;
          } else {
            heading = `The stack holds on ${firstHeld.pr}.`;
            detail = `${firstHeld.pr} failed its own check, so nothing lands yet.`;
          }
          signals = [{ label: `${heldLanes.length} HELD`, tone: "held" }];
          if (queuedLanes.length > 0) signals.push({ label: `${queuedLanes.length} PENDING`, tone: "pending" });
        } else if (total > 0 && queuedLanes.length > 0) {
          stateName = "in-progress";
          badge = "STACK IN PROGRESS";
          tone = "running";
          const pendingWord = `${queuedLanes.length} ${queuedLanes.length === 1 ? "lane" : "lanes"}`;
          heading = verifiedCount > 0
            ? `${pstackWord(verifiedCount)} ${verifiedCount === 1 ? "PR" : "PRs"} cleared. Waiting on ${pendingWord}.`
            : "Independent verdicts are still coming in.";
          detail = verifiedCount > 0
            ? `Independent verification is green for ${pstackPrList(verifiedLanes)}. No verdict yet for ${pendingWord}; nothing lands until the full run passes from the root.`
            : `No verdict yet for ${pendingWord}. Nothing lands until the full run passes from the root.`;
          signals = [{ label: `${queuedLanes.length} PENDING`, tone: "pending" }];
        } else if (total > 0) {
          stateName = "stack-verified";
          badge = "STACK VERIFIED";
          tone = "complete";
          heading = "Every PR carries its own verdict.";
          detail = verifiedCount === 1
            ? `Independent verification is green for ${pstackPrList(verifiedLanes)}; the single verified run lands from the root.`
            : `Independent verification is green for ${pstackPrList(verifiedLanes)}; the full run passes from the root.`;
          signals = [{ label: "ALL CLEAR", tone: "complete" }];
        }
        return {
          state: stateName,
          badge,
          tone,
          heading,
          detail,
          progress: {
            total,
            resolved: verifiedCount,
            percent: total === 0 ? 0 : Math.round((verifiedCount / total) * 100),
            segments: lanes.map((lane) => ({ key: lane.pr, state: lane.state }))
          },
          signals,
          countLabel: `${verifiedCount} / ${total} verified`,
          steps: [],
          receipt: null,
          stack: {
            heading: "STACK · LAND FROM ROOT",
            countLabel: `${verifiedCount} / ${total} VERIFIED`,
            lanes
          },
          footer: PSTACK_GREEN_FOOTER
        };
      }

      function buildPstackDeck(snapshot) {
        if (!snapshot?.selected?.includes("pstack")) return null;
        const state = snapshot.pstack && typeof snapshot.pstack === "object" ? snapshot.pstack : {};
        const def = PSTACK_BOOKS.get(state.playbook) ?? null;
        if (!def) {
          return {
            playbook: null,
            state: "guidance",
            kicker: "PSTACK PLAYBOOK",
            badge: "CHOOSE A PLAYBOOK",
            tone: "idle",
            heading: "Pick the playbook that fits the task.",
            detail: "The agent chooses bug-fix or autopilot-stack through the pathway playbook action, then reports what actually happens.",
            doneWhen: "",
            progress: { total: 0, resolved: 0, percent: 0, segments: [] },
            signals: [],
            countLabel: "",
            steps: [],
            receipt: null,
            stack: null,
            evidence: buildPstackEvidence(null, {}),
            footer: PSTACK_GENERAL_FOOTER
          };
        }
        const doneWhen = typeof state.doneWhen === "string" && state.doneWhen.trim() !== "" ? state.doneWhen.trim() : def.doneWhen;
        const playbook = { id: def.id, label: def.label, name: def.name, view: def.view };
        const evidence = buildPstackEvidence(def.id, state.evidence);
        if (def.view === "stack") {
          return { playbook, kicker: `PLAYBOOK · ${def.label}`, doneWhen, evidence, ...buildPstackStack(def, state) };
        }
        return { playbook, kicker: `PLAYBOOK · ${def.label}`, doneWhen, evidence, ...buildPstackRunbook(def, state, evidence) };
      }

      function PstackInfoIcon() {
        return h(Icon, { size: 13 }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M12 11v5M12 7.5h.01" }));
      }

      function PstackFooter({ text }) {
        return h("p", { className: "ps-foot" }, h(PstackInfoIcon), h("span", null, text));
      }

      function PstackSummary({ status }) {
        const { kicker, badge, tone, heading, detail, doneWhen, progress, signals, countLabel } = status;
        return h("section", { className: "ps-status", "data-tone": tone, "aria-label": "Playbook status" },
          h("div", { className: "ps-status-head" },
            h("span", { className: "ps-kicker" }, kicker),
            h("span", { className: "ps-badge" }, badge)
          ),
          h("h2", null, heading),
          detail ? h("p", { className: "ps-detail" }, detail) : null,
          doneWhen ? h("div", { className: "ps-donewhen" }, h("span", { className: "ps-donewhen-label" }, "DONE WHEN"), h("span", null, doneWhen)) : null,
          progress && progress.segments.length > 0
            ? h("div", { className: "ps-segs", "aria-hidden": true }, progress.segments.map((seg, index) => h("span", { key: `${seg.key}-${index}`, className: "ps-seg", "data-key": seg.key, "data-state": seg.state })))
            : null,
          h("div", { className: "ps-status-foot" },
            h("div", { className: "ps-signals" },
              signals.length > 0 ? h("span", { className: "ps-micro" }, "OPEN SIGNALS") : null,
              signals.map((sig, index) => h("span", { key: `${sig.label}-${index}`, className: "ps-pill", "data-tone": sig.tone }, sig.label))
            ),
            countLabel ? h("span", { className: "ps-count" }, countLabel) : null
          )
        );
      }

      function PstackStep({ step }) {
        const { id, index, label, title, state, statusText, summary, paragraph, attemptLabel, skills } = step;
        const active = state === "running" || state === "reopened" || state === "blocked";
        let mark = h("span", null, index);
        if (state === "done") mark = h(CheckIcon, { size: 13 });
        else if (state === "reopened") mark = h("span", { className: "ps-mark-glyph", "aria-hidden": true }, "↺");
        else if (state === "skipped") mark = h("span", { className: "ps-mark-glyph", "aria-hidden": true }, "–");
        else if (state === "blocked") mark = h("span", { className: "ps-mark-glyph", "aria-hidden": true }, "!");
        else if (state === "running") mark = null;
        return h("li", { className: "ps-step", "data-step": id, "data-state": state },
          h("div", { className: "ps-rail", "aria-hidden": true }, h("span", { className: "ps-mark" }, mark)),
          h("article", { className: "ps-card" },
            h("div", { className: "ps-card-top" },
              h("span", { className: "ps-step-label" }, label),
              h("div", { className: "ps-card-meta" },
                attemptLabel ? h("span", { className: "ps-attempt" }, attemptLabel) : null,
                statusText ? h("span", { className: "ps-step-status" }, statusText) : null
              )
            ),
            h("h3", { className: "ps-step-title" }, title),
            summary ? h("p", { className: "ps-step-summary" }, summary) : null,
            active && paragraph ? h("p", { className: "ps-para" }, paragraph) : null,
            active && skills.length > 0
              ? h("div", { className: "ps-skills" },
                  h("span", { className: "ps-skills-label" }, "FIRED FOR THIS STEP"),
                  skills.map((skill) => h("span", { key: skill, className: "ps-skill" }, skill))
                )
              : null
          )
        );
      }

      function PstackRunbook({ model }) {
        return h(React.Fragment, null,
          h(PstackSummary, { status: model }),
          h("ol", { className: "ps-runbook", "aria-label": `${model.playbook.name} playbook steps` },
            model.steps.map((step) => h(PstackStep, { key: step.id, step }))
          ),
          model.receipt
            ? h("section", { className: "ps-receipt", "aria-label": "Release receipt" },
                h("span", { className: "ps-receipt-mark", "aria-hidden": true }, h(CheckIcon, { size: 14 })),
                h("div", { className: "ps-receipt-body" },
                  h("span", { className: "ps-receipt-kicker" }, "RELEASE RECEIPT"),
                  h("h2", null, model.receipt.title),
                  h("p", null, model.receipt.detail),
                  model.receipt.stats.length > 0
                    ? h("div", { className: "ps-chips" }, model.receipt.stats.map((stat, index) => h("span", { key: `${stat}-${index}`, className: `ps-chip${index === 0 ? " is-ok" : ""}` }, stat)))
                    : null
                )
              )
            : null,
          h(PstackFooter, { text: model.footer })
        );
      }

      function PstackEvidenceView({ model }) {
        const evidence = model.evidence;
        const tone = evidence.keptCount > 0 ? "reopened" : evidence.findings.length > 0 ? "complete" : "pending";
        return h(React.Fragment, null,
          h("section", { className: "ps-status", "data-tone": tone, "aria-label": "Evidence status" },
            h("div", { className: "ps-status-head" },
              h("span", { className: "ps-kicker" }, "EVIDENCE · INTERROGATE"),
              h("span", { className: "ps-badge" }, evidence.badge)
            ),
            h("h2", null, evidence.heading),
            h("p", { className: "ps-detail" }, evidence.detail),
            h("div", { className: "ps-status-foot" },
              h("div", { className: "ps-signals" },
                evidence.counters.map((counter) => h("span", { key: counter.label, className: "ps-pill", "data-tone": counter.label === "PROVEN" ? "verify" : "pending" }, `${counter.label} ${counter.count}`))
              ),
              h("span", { className: "ps-count" }, evidence.metaLabel)
            )
          ),
          h("div", { className: "ps-ledger" },
            h("div", { className: "ps-ledger-head" },
              h("span", { className: "ps-micro" }, "PROOF LEDGER"),
              h("span", { className: "ps-ledger-label" }, evidence.ledgerLabel)
            ),
            evidence.findings.length === 0
              ? h("div", { className: "ps-empty-box" }, h("strong", null, "No proof ledger yet."), "The agent records findings from /interrogate through the evidence action.")
              : evidence.findings.map((finding, index) => h("article", { key: index, className: "ps-finding", "data-verdict": finding.verdict },
                  h("div", { className: "ps-finding-top" },
                    h("span", { className: "ps-finding-label" }, finding.label),
                    finding.proof ? h("span", { className: "ps-finding-proof" }, finding.proof) : null
                  ),
                  h("h3", null, finding.title),
                  finding.detail ? h("p", null, finding.detail) : null
                ))
          ),
          evidence.aside
            ? h("div", { className: "ps-aside" },
                h("span", { className: "ps-aside-arrow", "aria-hidden": true }, "→"),
                h("div", null, h("strong", null, evidence.aside.heading), h("p", null, evidence.aside.detail))
              )
            : null,
          h(PstackFooter, { text: evidence.footer })
        );
      }

      function PstackStackView({ model }) {
        const stack = model.stack;
        return h(React.Fragment, null,
          h(PstackSummary, { status: model }),
          h("section", { className: "ps-stack", "aria-label": "Autopilot stack lanes" },
            h("div", { className: "ps-ledger-head" },
              h("span", { className: "ps-micro" }, stack.heading),
              h("span", { className: "ps-count" }, stack.countLabel)
            ),
            stack.lanes.length === 0
              ? h("div", { className: "ps-empty-box" }, h("strong", null, "No PRs in the stack yet."), "Report each PR lane with its independent verdict.")
              : h("ul", { className: "ps-lanes" },
                  stack.lanes.map((lane, index) => h("li", { key: `${lane.pr}-${index}`, className: "ps-lane", "data-state": lane.state },
                    h("div", { className: "ps-lane-top" },
                      h("span", { className: "ps-lane-pr" }, lane.pr),
                      h("span", { className: "ps-lane-badge" }, lane.stateLabel)
                    ),
                    h("h3", { className: "ps-lane-title" }, lane.title),
                    lane.detail ? h("p", { className: "ps-lane-detail" }, lane.detail) : null,
                    lane.meta ? h("p", { className: "ps-lane-meta" }, lane.meta) : null
                  ))
                )
          ),
          h(PstackFooter, { text: model.footer })
        );
      }

      function PstackGuidance({ model }) {
        return h(React.Fragment, null,
          h(PstackSummary, { status: model }),
          h("div", { className: "ps-choices", "aria-label": "Available PStack playbooks" },
            (DATA.pstackPlaybooks ?? []).map((book) => h("div", { key: book.id, className: "ps-choice" },
              h("strong", null, book.name),
              h("code", null, book.id),
              h("span", null, book.description)
            ))
          ),
          h(PstackFooter, { text: model.footer })
        );
      }

      function PStackDeck(props) {
        const { sessionId, readPathway, closePstackDeck } = props;
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState(null);
        const [tab, setTab] = useState("runbook");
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
          return () => { alive.current = false; };
        }, [fetchSnapshot, sessionId]);

        useEffect(() => {
          const tick = () => {
            if (document.visibilityState === "visible") fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          return () => {
            clearInterval(timer);
            window.removeEventListener("focus", tick);
          };
        }, [fetchSnapshot]);

        const model = buildPstackDeck(snapshot);

        function renderBody() {
          if (loading && !snapshot) return h("div", { className: "ps-loading" }, "Loading the PStack deck…");
          if (error && !snapshot) {
            return h("div", { className: "ps-empty", role: "alert" },
              h("strong", null, "Could not load the deck"),
              h("span", null, error),
              h(RetryButton, { onRetry: () => fetchSnapshot(), className: "ps-retry" })
            );
          }
          if (!model) {
            return h("div", { className: "ps-empty" },
              h("strong", null, "pstack is not on this pathway"),
              h("span", null, "Choose pstack in the Pathway menu to open the playbook deck for this session."),
              h("button", { type: "button", className: "ps-retry", onClick: closePstackDeck }, "Close tab")
            );
          }
          if (!model.playbook) return h(PstackGuidance, { model });
          if (model.playbook.view === "stack") return h(PstackStackView, { model });
          if (tab === "evidence") return h(PstackEvidenceView, { model });
          return h(PstackRunbook, { model });
        }

        const hasTabs = model?.playbook?.view === "runbook";
        return h("div", { className: "dsh-pstack-deck" },
          h("div", { className: "ps-shell" },
            h("header", { className: "ps-head" },
              h("div", { className: "ps-who" },
                h("span", { className: "ps-avatar" }, h("img", { src: DATA.pstackLogo, alt: "PStack blue mascot eating fries" })),
                h("div", null,
                  h("p", { className: "ps-eyebrow" }, "POTETO METHOD · PLAYBOOK DECK"),
                  h("h1", { className: "ps-title" }, "PStack")
                )
              ),
              h("button", { type: "button", className: "ps-close", "aria-label": "Close PStack deck", title: "Close PStack deck", onClick: closePstackDeck }, h(CloseIcon, { size: 16 }))
            ),
            h("p", { className: "ps-tagline" }, "A playbook that fits the work. Evidence that proves it."),
            hasTabs
              ? h("div", { className: "ps-tabs", role: "tablist", "aria-label": "PStack deck views" },
                  [["runbook", "Runbook"], ["evidence", "Evidence"]].map(([id, label]) => h("button", {
                    key: id, id: `ps-tab-${id}`, type: "button", role: "tab", "aria-selected": tab === id, "aria-controls": "ps-panel",
                    className: "ps-tab", "data-kind": id, onClick: () => setTab(id)
                  }, label))
                )
              : null,
            h("div", { className: "ps-body", id: "ps-panel", role: "tabpanel", "aria-labelledby": hasTabs ? `ps-tab-${tab}` : undefined },
              error && snapshot ? h("div", { className: "ps-inline-error", role: "alert" }, "Could not refresh. Showing the last report.") : null,
              renderBody()
            )
          )
        );
      }

      const MATT_KIND = "dsh-pathway-matt";
      const MATT_SUBTITLE = "Small, composable skills. Each output feeds the next.";
      const MATT_TONES = { plan: "#a499c4", build: "#7cb2a6", test: "#c395a9", maintain: "#d9966b" };
      const MATT_FOOTERS = {
        ready: "A spine, not a cage. Branch into /prototype, /research, or /diagnosing-bugs when the work calls for it.",
        running: "Picked for this work, not every task. Shaping and engineering skills branch in only when they help.",
        complete: "A chain, not a checklist. Each skill's output becomes the next one's input, and /retro feeds the next idea.",
        guide: "Composable, not ceremonial. Branch in when the situation calls for it; the main flow stays intact."
      };
      const MATT_RUNNING_COPY = {
        grill: ["Grilling the rough idea.", "Step 1 of 6 · /grill-with-docs is grilling you one question at a time, documenting as it goes."],
        spec: ["Writing the spec from the decisions.", "Step 2 of 6 · /to-spec is turning the agreed decisions into a written spec with acceptance criteria."],
        tickets: ["Slicing the spec into tickets.", "Step 3 of 6 · /to-tickets is slicing the spec into small tickets with clear blocking edges."],
        implement: ["Building from the tickets.", "Step 4 of 6 · /implement is turning small slices into tested code, one ticket at a time."],
        review: ["Reviewing the diff.", "Step 5 of 6 · /code-review is checking the diff against the repo's standards and the spec."],
        retro: ["Looking back over the session.", "Step 6 of 6 · /retro is looking back over the session for concrete repo improvements."]
      };
      const MATT_GUIDE_GROUPS = [
        { flow: "shaping", name: "Shaping", note: "Explore an open question" },
        { flow: "engineering", name: "Engineering", note: "Keep the codebase healthy" }
      ];

      function buildMattFieldGuide() {
        const raw = DATA.mattFieldGuide ?? { branches: [], anytime: [] };
        const rawBranches = Array.isArray(raw.branches) ? raw.branches : [];
        const branches = rawBranches
          .filter((branch) => branch && typeof branch === "object")
          .map((branch) => {
            const flow = branch.flow === "engineering" ? "engineering" : "shaping";
            const returns = typeof branch.returns === "string" ? branch.returns.trim() : "";
            return {
              flow,
              kind: flow,
              command: typeof branch.command === "string" ? branch.command : "",
              when: typeof branch.when === "string" ? branch.when : "",
              returns: returns === "" ? "" : `→ ${returns}`,
              back: typeof branch.back === "string" ? branch.back : ""
            };
          });
        const groups = MATT_GUIDE_GROUPS.map((group) => ({
          flow: group.flow,
          kind: group.flow,
          name: group.name,
          note: group.note,
          branches: branches.filter((branch) => branch.flow === group.flow)
        })).filter((group) => group.branches.length > 0);
        const anytime = Array.isArray(raw.anytime)
          ? raw.anytime.filter((item) => typeof item === "string" && item !== "")
          : [];
        return {
          kicker: "Field guide · Branch in",
          badge: "Optional",
          heading: "Off the spine, on purpose.",
          detail: "Not every task walks the straight line. When one question blocks the work, reach for the skill that answers it and carry the result back.",
          signal: "Branch in · Rejoin",
          signalKind: "guide",
          countLabel: `${branches.length} branches`,
          footer: MATT_FOOTERS.guide,
          groups,
          anytime
        };
      }

      function buildMattDeck(snapshot) {
        if (!snapshot?.selected?.includes("matt")) return null;
        const creator = CREATOR_BY_ID.get("matt") ?? null;
        const fieldGuide = buildMattFieldGuide();
        if (!creator || !Array.isArray(creator.stages)) return { fieldGuide };
        const entries = runEntries(snapshot);
        const stages = creator.stages.map((stage, position) => {
          const key = stage.key ?? `${creator.id}:${stage.id}`;
          const record = entries && typeof entries === "object" && !Array.isArray(entries) ? entries[key] : null;
          const entry = record && typeof record === "object" ? record : {};
          const raw = PROGRESS_STATES.includes(entry.state) ? entry.state : "pending";
          const stale = entry.stale === true && (raw === "done" || raw === "skipped");
          const state = stale ? "stale" : raw === "running" ? "active" : raw === "done" ? "done" : raw === "blocked" ? "blocked" : raw === "skipped" ? "skipped" : "upcoming";
          const note = typeof entry.note === "string" ? entry.note.trim() : "";
          const attempt = Number.isFinite(entry.attempt) && entry.attempt > 0 ? Math.trunc(entry.attempt) : 0;
          const tone = typeof stage.tone === "string" && stage.tone !== "" ? stage.tone : "plan";
          const label = typeof stage.label === "string" && stage.label !== "" ? stage.label : String(tone).toUpperCase();
          const command = typeof stage.command === "string" ? stage.command : "";
          const summary = typeof stage.summary === "string" ? stage.summary : "";
          return {
            index: position + 1,
            key,
            id: stage.id,
            phase: stage.phase ?? "",
            phaseLabel: DATA.phases.find((phase) => phase.id === stage.phase)?.label ?? stage.phase ?? "",
            tone,
            label,
            command,
            title: stage.title ?? "",
            summary,
            detail: typeof stage.detail === "string" && stage.detail !== "" ? stage.detail : typeof stage.directive === "string" ? stage.directive : "",
            directive: stage.directive ?? "",
            doneWhen: stage.doneWhen ?? "",
            input: typeof stage.input === "string" ? stage.input : "",
            output: typeof stage.output === "string" ? stage.output : "",
            pairs: typeof stage.pairs === "string" ? stage.pairs : "",
            skills: Array.isArray(stage.skills) ? [...stage.skills] : [],
            state,
            stale,
            note,
            meta: note !== "" ? note : summary,
            attempt,
            attemptLabel: attempt > 1 ? `ATTEMPT ${attempt}` : "",
            retrying: attempt > 1 && state === "active",
            statusText: state === "done" ? "Done" : state === "active" ? "Running" : state === "blocked" ? "Blocked" : state === "stale" ? "Recheck" : state === "skipped" ? "Skipped" : state === "ready" ? "Start here" : "Pending",
            isNext: false
          };
        });
        const total = stages.length;
        const doneCount = stages.filter((stage) => stage.state === "done" || stage.state === "skipped").length;
        const complete = total > 0 && doneCount === total;
        const active = stages.find((stage) => stage.state === "active") ?? null;
        const blocked = stages.find((stage) => stage.state === "blocked") ?? null;
        const staleStage = stages.find((stage) => stage.state === "stale") ?? null;
        const status = complete ? "complete" : active ? "running" : blocked ? "blocked" : staleStage ? "stale" : doneCount > 0 ? "progress" : "ready";
        const next = stages.find((stage) => stage.state === "upcoming") ?? null;
        if (next && (status === "ready" || status === "progress" || status === "running")) {
          next.isNext = true;
          if (status === "ready") {
            next.state = "ready";
            next.statusText = "Start here";
          } else {
            next.statusText = "Up next";
          }
        }
        const current = status === "running" ? active : status === "blocked" ? blocked : status === "stale" ? staleStage : next;
        const stepOf = current ? `Step ${current.index} of ${total}` : "";
        const segments = stages.map((stage) => ({
          key: stage.key,
          id: stage.id,
          tone: stage.tone,
          state: stage.state === "done" || stage.state === "skipped" ? "done" : stage.state === "active" ? "active" : stage.state === "blocked" ? "blocked" : stage.state === "stale" ? "stale" : stage.state === "ready" || stage.isNext ? "next" : "upcoming"
        }));
        let kicker = "Main flow · Idea → Ship";
        let badge = "Ready";
        let heading = "Start with the rough idea.";
        let detail = "Six small commands. Each hands the next a sharper artifact, from a recorded decision to a reviewed change.";
        let signal = current ? `Next · ${current.command}` : "";
        let signalKind = "ready";
        let footer = MATT_FOOTERS.ready;
        let loop = null;
        if (status === "complete") {
          kicker = "Main flow · Complete";
          badge = "Complete";
          heading = "Reviewed, then sharpened.";
          detail = "All six handoffs are reported done. Review the notes below for the standards check and the retro improvements.";
          signal = "Loop closed";
          signalKind = "done";
          footer = MATT_FOOTERS.complete;
          loop = {
            kicker: "Retro · The loop closes",
            title: "The next session starts sharper.",
            body: "Retro closes the loop: it turns what slowed this run into concrete repo improvements for the next session.",
            tags: ["6 / 6 reported", "agent-reported notes"]
          };
        } else if (status === "running" && active) {
          const copy = MATT_RUNNING_COPY[active.id] ?? ["Working through the chain.", `${stepOf} · ${active.command} is running.`];
          kicker = "Main flow · In progress";
          badge = "In progress";
          heading = copy[0];
          detail = copy[1];
          signal = `Running · ${active.command}`;
          signalKind = "run";
          footer = MATT_FOOTERS.running;
        } else if (status === "blocked" && blocked) {
          kicker = "Main flow · Blocked";
          badge = "Blocked";
          heading = `Blocked at ${blocked.command}.`;
          detail = `${stepOf} · ${blocked.command} reported a blocker. Clear it, then retry the step.`;
          signal = `Blocked · ${blocked.command}`;
          signalKind = "blocked";
          footer = MATT_FOOTERS.running;
        } else if (status === "stale" && staleStage) {
          kicker = "Main flow · Needs recheck";
          badge = "Recheck needed";
          heading = "One step needs a recheck.";
          detail = `${stepOf} · ${staleStage.command} was marked stale. Rerun it before the chain moves on.`;
          signal = `Recheck · ${staleStage.command}`;
          signalKind = "stale";
          footer = MATT_FOOTERS.running;
        } else if (status === "progress" && current) {
          kicker = "Main flow · In progress";
          badge = "In progress";
          heading = "Keep the chain moving.";
          detail = `${stepOf} · ${current.command} is next. The earlier stages are already on record.`;
          signal = `Next · ${current.command}`;
          signalKind = "ready";
          footer = MATT_FOOTERS.running;
        }
        return {
          creator: { id: creator.id, name: creator.name, shortName: creator.shortName ?? creator.name, initials: creator.initials ?? "MP", kind: creator.kind ?? "", tagline: creator.tagline ?? "" },
          state: status,
          kicker,
          badge,
          heading,
          detail,
          signal,
          signalKind,
          countLabel: `${doneCount} / ${total} done`,
          progress: { total, done: doneCount, percent: total > 0 ? Math.round((doneCount / total) * 100) : 0, segments },
          footer,
          stages,
          activeKey: current?.key ?? null,
          loop,
          fieldGuide
        };
      }

      function MattInfoIcon() {
        return h("span", { className: "mt-info", "aria-hidden": true }, "i");
      }

      function MattFooter({ text }) {
        return h("footer", { className: "mt-footer" }, h(MattInfoIcon), h("span", null, text));
      }

      function MattSummary({ summary, state, guide }) {
        const { kicker, badge, heading, detail, signal, signalKind, countLabel, progress } = summary;
        return h("section", {
          className: "mt-summary",
          "data-state": state,
          "aria-label": guide ? "Field guide overview" : "Main flow status"
        },
          h("div", { className: "mt-s-top" }, h("span", { className: "mt-kicker" }, kicker), h("span", { className: "mt-badge" }, badge)),
          h("h2", { className: "mt-heading" }, heading),
          h("p", { className: "mt-detail" }, detail),
          !guide && progress && progress.segments.length > 0
            ? h("div", { className: "mt-progress", "aria-hidden": true },
                progress.segments.map((seg) => h("span", { key: seg.key, className: `is-${seg.state}`, style: { "--seg": MATT_TONES[seg.tone] ?? MATT_TONES.plan } }))
              )
            : null,
          h("div", { className: "mt-s-foot" },
            h("span", { className: "mt-signal", "data-kind": signalKind }, h("i", { "aria-hidden": true }), h("span", null, signal)),
            countLabel ? h("span", { className: "mt-count" }, countLabel) : null
          )
        );
      }

      function MattStep({ stage }) {
        const expanded = stage.state === "active" || stage.state === "blocked" || stage.state === "stale";
        return h("div", { className: "ms-step", "data-tone": stage.tone, "data-state": stage.state, role: "listitem" },
          h("div", { className: "ms-rail", "aria-hidden": true },
            h("span", { className: "ms-mark" },
              h("svg", { className: "ms-check", viewBox: "0 0 12 12", fill: "none", "aria-hidden": true }, h("path", { d: "M2.5 6.2 5 8.6l4.5-5", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" })),
              h("span", { className: "ms-num" }, String(stage.index).padStart(2, "0"))
            )
          ),
          h("div", { className: "ms-card" },
            h("div", { className: "ms-top" },
              h("span", { className: "ms-label" }, stage.label),
              h("span", { className: "ms-state" },
                stage.attemptLabel ? h("span", { className: "ms-attempt" }, stage.attemptLabel) : null,
                h("span", { className: "ms-status" }, stage.statusText)
              )
            ),
            h("div", { className: "ms-cmd" }, h("span", { className: "ms-caret", "aria-hidden": true }, "›"), h("span", { className: "ms-command" }, stage.command)),
            h("h3", { className: "ms-title" }, stage.title),
            h("p", { className: "ms-meta" }, stage.meta),
            expanded
              ? h("div", { className: "ms-more" },
                  stage.detail ? h("p", { className: "ms-detail" }, stage.detail) : null,
                  stage.detail && (stage.input || stage.output)
                    ? h("div", { className: "ms-contract" },
                        h("div", { className: "ms-port" }, h("span", { className: "ms-port-label" }, "IN"), h("p", null, stage.input)),
                        h("span", { className: "ms-arrow", "aria-hidden": true }, "→"),
                        h("div", { className: "ms-port ms-port-out" }, h("span", { className: "ms-port-label" }, "OUT"), h("p", null, stage.output))
                      )
                    : null,
                  stage.detail && stage.pairs ? h("p", { className: "ms-pairs" }, stage.pairs) : null
                )
              : null
          )
        );
      }

      function MattLoop({ loop }) {
        return h("aside", { className: "mt-loop", "aria-label": "Retro loop" },
          h("div", { className: "mt-loop-mark", "aria-hidden": true }, "↻"),
          h("div", { className: "mt-loop-copy" },
            h("span", { className: "mt-loop-kicker" }, loop.kicker),
            h("h3", null, loop.title),
            h("p", null, loop.body),
            h("div", { className: "mt-loop-tags" }, loop.tags.map((tag) => h("span", { key: tag }, tag)))
          )
        );
      }

      function MattBranch({ branch }) {
        return h("article", { className: "mb-card", "data-kind": branch.flow },
          h("div", { className: "mb-when" }, h("span", { className: "mb-tag" }, "WHEN"), h("p", null, branch.when)),
          h("div", { className: "mb-do" },
            h("span", { className: "mb-caret", "aria-hidden": true }, "›"),
            h("code", null, branch.command),
            h("span", { className: "mb-returns" }, branch.returns)
          ),
          h("div", { className: "mb-join" }, h("span", null, "REJOINS"), h("b", null, branch.back))
        );
      }

      function MattGuideView({ guide }) {
        return h("div", { className: "mt-guide" },
          guide.groups.map((group) => h("section", { key: group.flow, className: "mt-group", "data-kind": group.flow, "aria-label": `${group.name} branches` },
            h("div", { className: "mt-group-head" },
              h("span", { className: "mt-group-name" }, group.name),
              h("span", { className: "mt-group-note" }, group.note),
              h("span", { className: "mt-group-line", "aria-hidden": true })
            ),
            group.branches.map((branch) => h(MattBranch, { key: branch.command, branch }))
          )),
          guide.anytime.length > 0
            ? h("section", { className: "mt-anytime", "aria-label": "Anytime skills" },
                h("span", { className: "mt-anytime-label" }, "ANYTIME"),
                h("div", { className: "mt-chips" }, guide.anytime.map((command) => h("code", { key: command, className: "mt-chip" }, command)))
              )
            : null
        );
      }

      function MattDeck(props) {
        const { sessionId, readPathway, closeMattDeck } = props;
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState(null);
        const [tab, setTab] = useState("flow");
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
          return () => { alive.current = false; };
        }, [fetchSnapshot]);

        useEffect(() => {
          const tick = () => {
            if (document.visibilityState === "visible") fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          return () => {
            clearInterval(timer);
            window.removeEventListener("focus", tick);
          };
        }, [fetchSnapshot]);

        const model = buildMattDeck(snapshot);
        const renderBody = () => {
          if (loading && !snapshot) return h("div", { className: "mt-loading" }, "Reading Matt's skill chain…");
          if (error && !snapshot) {
            return h("div", { className: "mt-empty", role: "alert" },
              h("p", null, error),
              h(RetryButton, { onRetry: () => fetchSnapshot(), className: "mt-retry" })
            );
          }
          if (!model) {
            return h("div", { className: "mt-empty" },
              h("p", null, "Select Matt Pocock to open this deck."),
              h("button", { type: "button", className: "mt-retry", onClick: closeMattDeck }, "Close tab")
            );
          }
          if (tab === "guide") {
            const guide = model.fieldGuide;
            return h(React.Fragment, null,
              h(MattSummary, { summary: guide, state: "guide", guide: true }),
              h(MattGuideView, { guide }),
              h(MattFooter, { text: guide.footer })
            );
          }
          return h(React.Fragment, null,
            h(MattSummary, { summary: model, state: model.state, guide: false }),
            h("div", { className: "mt-flow", role: "list", "aria-label": "Matt Pocock main flow commands" },
              model.stages.map((stage) => h(MattStep, { key: stage.key, stage }))
            ),
            model.loop ? h(MattLoop, { loop: model.loop }) : null,
            h(MattFooter, { text: model.footer })
          );
        };

        return h("div", { className: "dsh-matt-deck" },
          h("div", { className: "mt-shell" },
            h("header", { className: "mt-head" },
              h("div", { className: "mt-brand", "aria-hidden": true }, "MP"),
              h("div", { className: "mt-identity" },
                h("div", { className: "mt-eyebrow" }, "MATT POCOCK · SKILL CHAIN"),
                h("h1", { className: "mt-title" }, "Matt Pocock")
              ),
              h("button", { type: "button", className: "mt-close", "aria-label": "Close Matt Pocock deck", title: "Close Matt Pocock deck", onClick: closeMattDeck }, h(CloseIcon, { size: 16 }))
            ),
            h("p", { className: "mt-subtitle" }, MATT_SUBTITLE),
            h("div", { className: "mt-tabs", "data-active": tab, role: "tablist", "aria-label": "Matt Pocock views" },
              h("button", { type: "button", id: "mt-tab-flow", role: "tab", "aria-selected": tab === "flow", "aria-controls": "mt-panel", className: "mt-tab mt-tab-flow", onClick: () => setTab("flow") }, "Main flow"),
              h("button", { type: "button", id: "mt-tab-guide", role: "tab", "aria-selected": tab === "guide", "aria-controls": "mt-panel", className: "mt-tab mt-tab-guide", onClick: () => setTab("guide") }, "Field guide")
            ),
            h("div", { className: "mt-body", id: "mt-panel", role: "tabpanel", "aria-labelledby": `mt-tab-${tab}` },
              error && snapshot ? h("div", { className: "mt-inline-error", role: "alert" }, "Could not refresh. Showing the last report.") : null,
              renderBody()
            )
          )
        );
      }

      const SUPERPOWERS_KIND = "dsh-pathway-superpowers";
      const SUPERPOWERS_ACCENT = "#a371f7";
      const SUPERPOWERS_FOOTERS = {
        ready: "A discipline, not a ceremony. Skip a stage only when you can say why.",
        running: "Agent-reported progress. Nothing moves unless the agent records a checkpoint.",
        complete: "Seven stages reported. The next branch starts from the same discipline."
      };
      const SUPERPOWERS_SKILL_GROUPS = [
        { id: "collaboration", name: "Collaboration", note: "Explore, plan, isolate, review, land" },
        { id: "testing", name: "Testing", note: "Red, green, refactor against a real check" },
        { id: "debugging", name: "Debugging", note: "Find the root cause before claiming done" },
        { id: "meta", name: "Meta", note: "Reserve skills for shaping the workflow itself" }
      ];

      function buildSuperpowersSkillLibrary() {
        const raw = Array.isArray(DATA.superpowersSkills) ? DATA.superpowersSkills : [];
        const known = new Set(SUPERPOWERS_SKILL_GROUPS.map((group) => group.id));
        const skills = raw
          .filter((skill) => skill && typeof skill === "object" && typeof skill.id === "string" && skill.id !== "")
          .map((skill) => {
            const role = skill.role === "reserve" ? "reserve" : "route";
            return {
              id: skill.id,
              name: typeof skill.name === "string" && skill.name !== "" ? skill.name : skill.id,
              role,
              tag: role === "reserve" ? "RESERVE" : "ROUTE",
              group: known.has(skill.group) ? skill.group : "collaboration"
            };
          });
        const groups = SUPERPOWERS_SKILL_GROUPS.map((group) => ({
          id: group.id,
          name: group.name,
          note: group.note,
          skills: skills.filter((skill) => skill.group === group.id).map(({ id, name, role, tag }) => ({ id, name, role, tag }))
        })).filter((group) => group.skills.length > 0);
        return {
          total: skills.length,
          counts: {
            route: skills.filter((skill) => skill.role === "route").length,
            reserve: skills.filter((skill) => skill.role === "reserve").length
          },
          groups
        };
      }

      function buildSuperpowersDeck(snapshot) {
        if (!snapshot?.selected?.includes("superpowers")) return null;
        const creator = CREATOR_BY_ID.get("superpowers") ?? null;
        if (!creator || !Array.isArray(creator.stages)) return null;
        const entries = runEntries(snapshot);
        const doneWhenMap = DATA.doneWhen && typeof DATA.doneWhen === "object" ? DATA.doneWhen : {};
        const stages = creator.stages.map((stage, position) => {
          const key = stage.key ?? `${creator.id}:${stage.id}`;
          const record = entries && typeof entries === "object" && !Array.isArray(entries) ? entries[key] : null;
          const entry = record && typeof record === "object" ? record : {};
          const raw = PROGRESS_STATES.includes(entry.state) ? entry.state : "pending";
          const stale = entry.stale === true && (raw === "done" || raw === "skipped");
          const state = stale ? "stale" : raw === "running" ? "active" : raw === "done" ? "done" : raw === "blocked" ? "blocked" : raw === "skipped" ? "skipped" : "upcoming";
          const note = typeof entry.note === "string" ? entry.note.trim() : "";
          const attempt = Number.isFinite(entry.attempt) && entry.attempt > 0 ? Math.trunc(entry.attempt) : 0;
          const directive = typeof stage.directive === "string" ? stage.directive : "";
          const phase = stage.phase ?? "";
          return {
            index: position + 1,
            key,
            id: stage.id,
            phase,
            phaseLabel: DATA.phases.find((item) => item.id === phase)?.label ?? phase,
            tone: phase,
            label: String(phase).toUpperCase(),
            command: "",
            title: stage.title ?? "",
            summary: "",
            detail: directive,
            directive,
            doneWhen: doneWhenMap[key] ?? "",
            skills: Array.isArray(stage.skills) ? [...stage.skills] : [],
            state,
            stale,
            note,
            meta: note !== "" ? note : directive,
            attempt,
            attemptLabel: attempt > 1 ? `ATTEMPT ${attempt}` : "",
            statusText: state === "done" ? "Done" : state === "active" ? "Running" : state === "blocked" ? "Blocked" : state === "stale" ? "Recheck" : state === "skipped" ? "Skipped" : state === "ready" ? "Start here" : "Pending",
            isNext: false
          };
        });
        const total = stages.length;
        const doneCount = stages.filter((stage) => stage.state === "done" || stage.state === "skipped").length;
        const complete = total > 0 && doneCount === total;
        const active = stages.find((stage) => stage.state === "active") ?? null;
        const blocked = stages.find((stage) => stage.state === "blocked") ?? null;
        const staleStage = stages.find((stage) => stage.state === "stale") ?? null;
        const status = complete ? "complete" : active ? "running" : blocked ? "blocked" : staleStage ? "stale" : doneCount > 0 ? "progress" : "ready";
        const next = stages.find((stage) => stage.state === "upcoming") ?? null;
        if (next && (status === "ready" || status === "progress" || status === "running")) {
          next.isNext = true;
          if (status === "ready") {
            next.statusText = "Start here";
          } else {
            next.statusText = "Up next";
          }
        }
        const current = status === "running" ? active : status === "blocked" ? blocked : status === "stale" ? staleStage : next;
        const stepOf = current ? `Stage ${current.index} of ${total}` : "";
        const segments = stages.map((stage) => ({
          key: stage.key,
          id: stage.id,
          tone: stage.tone,
          state: stage.state === "done" || stage.state === "skipped" ? "done" : stage.state === "active" ? "active" : stage.state === "blocked" ? "blocked" : stage.state === "stale" ? "stale" : stage.state === "ready" || stage.isNext ? "next" : "upcoming"
        }));
        let kicker = "Route · Idea → Branch";
        let badge = "Ready";
        let heading = "Start with a rough idea.";
        let detail = "Seven stages. Brainstorm the design before any code, then plan, isolate, test-drive, verify, review, and finish.";
        let signal = "Next · Brainstorm the design";
        let signalKind = "ready";
        let footer = SUPERPOWERS_FOOTERS.ready;
        if (status === "complete") {
          kicker = "Route · Complete";
          badge = "Complete";
          heading = "Branch finished.";
          detail = "Seven of seven stages reported. Merge, PR, or hand off.";
          signal = "Route closed";
          signalKind = "done";
          footer = SUPERPOWERS_FOOTERS.complete;
        } else if (status === "running" && active) {
          kicker = "Route · In progress";
          badge = "In progress";
          heading = active.title;
          detail = `Stage ${active.index} of ${total} · ${doneCount} done`;
          signal = `Running · ${active.title}`;
          signalKind = "run";
          footer = SUPERPOWERS_FOOTERS.running;
        } else if (status === "blocked" && blocked) {
          kicker = "Route · Blocked";
          badge = "Blocked";
          heading = `Blocked at stage ${blocked.index}.`;
          detail = `${stepOf} · ${blocked.title} reported a blocker. Clear it, then retry the stage.`;
          signal = `Blocked · ${blocked.title}`;
          signalKind = "blocked";
          footer = SUPERPOWERS_FOOTERS.running;
        } else if (status === "stale" && staleStage) {
          kicker = "Route · Needs recheck";
          badge = "Recheck needed";
          heading = "One stage needs a recheck.";
          detail = `${stepOf} · ${staleStage.title} was marked stale. Rerun it before the route moves on.`;
          signal = `Recheck · ${staleStage.title}`;
          signalKind = "stale";
          footer = SUPERPOWERS_FOOTERS.running;
        } else if (status === "progress" && current) {
          kicker = "Route · In progress";
          badge = "In progress";
          heading = "Keep the route moving.";
          detail = `${stepOf} · ${current.title} is next. The earlier stages are already on record.`;
          signal = `Next · ${current.title}`;
          signalKind = "ready";
          footer = SUPERPOWERS_FOOTERS.running;
        }
        const events = Array.isArray(snapshot?.run?.events) ? snapshot.run.events : [];
        const latestSeq = {};
        for (const event of events) {
          if (!event || typeof event.seq !== "number" || typeof event.stage !== "string") continue;
          if (!(event.stage in latestSeq) || event.seq > latestSeq[event.stage]) latestSeq[event.stage] = event.seq;
        }
        const staleKeys = new Set(stages.filter((stage) => stage.stale).map((stage) => stage.key));
        const stageByKey = new Map(stages.map((stage) => [stage.key, stage]));
        const receipts = events
          .flatMap((event) => {
            if (!event || typeof event.seq !== "number") return [];
            const stage = stageByKey.get(event.stage);
            if (stage === undefined) return [];
            const note = typeof event.note === "string" ? event.note : "";
            return [{
              key: String(event.seq),
              seq: event.seq,
              phase: stage.phase,
              label: stage.label,
              title: stage.title,
              state: event.state === "running" ? "running" : event.state === "done" ? "done" : event.state === "skipped" ? "skipped" : "blocked",
              note,
              displayTime: formatReceiptTime(event.at),
              attempt: Number.isInteger(event.attempt) && event.attempt > 0 ? event.attempt : 0,
              stale: staleKeys.has(event.stage) && latestSeq[event.stage] === event.seq
            }];
          })
          .sort((a, b) => b.seq - a.seq);
        return {
          creator: {
            id: creator.id,
            name: creator.name,
            initials: creator.initials ?? "SP",
            kind: creator.kind ?? "",
            tagline: creator.tagline ?? ""
          },
          status,
          state: status,
          kicker,
          badge,
          heading,
          detail,
          signal,
          signalKind,
          countLabel: `${doneCount} / ${total} done`,
          footer,
          stages,
          segments,
          skills: buildSuperpowersSkillLibrary(),
          receipts,
          activeKey: current?.key ?? null
        };
      }

      function SpFooter({ text }) {
        return h("footer", { className: "sp-footer" }, h("span", { className: "sp-info", "aria-hidden": true }, "i"), h("span", null, text));
      }

      function SpSummary({ model }) {
        return h("section", { className: "sp-summary", "data-state": model.state, "aria-label": "Superpowers route status" },
          h("div", { className: "sp-s-top" }, h("span", { className: "sp-kicker" }, model.kicker), h("span", { className: "sp-badge" }, model.badge)),
          h("h2", { className: "sp-heading" }, model.heading),
          h("p", { className: "sp-detail" }, model.detail),
          model.segments.length > 0
            ? h("div", { className: "sp-progress", "aria-hidden": true },
                model.segments.map((seg) => h("span", { key: seg.key, className: `is-${seg.state}`, style: { "--seg": ADDY_PHASE_COLORS[seg.tone] ?? SUPERPOWERS_ACCENT } }))
              )
            : null,
          h("div", { className: "sp-s-foot" },
            h("span", { className: "sp-signal", "data-kind": model.signalKind }, h("i", { "aria-hidden": true }), h("span", null, model.signal)),
            h("span", { className: "sp-count" }, model.countLabel)
          )
        );
      }

      function SpStep({ stage }) {
        const expanded = stage.state === "active" || stage.state === "blocked" || stage.state === "stale";
        return h("li", { className: "sp-step", "data-tone": stage.tone, "data-state": stage.state },
          h("div", { className: "sp-rail", "aria-hidden": true },
            h("span", { className: "sp-mark" },
              h("svg", { className: "sp-check", viewBox: "0 0 12 12", fill: "none", "aria-hidden": true }, h("path", { d: "M2.5 6.2 5 8.6l4.5-5", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" })),
              h("span", { className: "sp-num" }, String(stage.index).padStart(2, "0"))
            )
          ),
          h("div", { className: "sp-card" },
            h("div", { className: "sp-top" },
              h("span", { className: "sp-label" }, stage.label),
              h("span", { className: "sp-state" },
                stage.attemptLabel ? h("span", { className: "sp-attempt" }, stage.attemptLabel) : null,
                h("span", { className: "sp-status" }, stage.statusText)
              )
            ),
            h("h3", { className: "sp-title" }, stage.title),
            h("p", { className: "sp-meta" }, stage.meta),
            expanded
              ? h("div", { className: "sp-more" },
                  stage.detail ? h("p", { className: "sp-detail-line" }, stage.detail) : null,
                  stage.doneWhen
                    ? h("div", { className: "sp-done" }, h("span", { className: "sp-done-label" }, "DONE WHEN"), h("p", null, stage.doneWhen))
                    : null,
                  stage.skills.length > 0
                    ? h("div", { className: "sp-skills" }, h("span", { className: "sp-skills-label" }, "SKILLS"),
                        stage.skills.map((skill) => h("code", { key: skill, className: "sp-skill" }, skill)))
                    : null
                )
              : null
          )
        );
      }

      function SpSkillsView({ skills }) {
        return h("div", { className: "sp-library" },
          h("p", { className: "sp-library-note" }, `${skills.total} skills · ${skills.counts.route} route · ${skills.counts.reserve} reserve`),
          skills.groups.map((group) => h("section", { key: group.id, className: "sp-group", "data-group": group.id, "aria-label": `${group.name} skills` },
            h("div", { className: "sp-group-head" },
              h("span", { className: "sp-group-name" }, group.name),
              h("span", { className: "sp-group-count" }, String(group.skills.length)),
              h("span", { className: "sp-group-note" }, group.note)
            ),
            h("ul", { className: "sp-skill-list" },
              group.skills.map((skill) => h("li", { key: skill.id, className: "sp-skill-row", "data-role": skill.role },
                h("span", { className: "sp-skill-name" }, skill.name),
                h("span", { className: "sp-skill-tag" }, skill.tag)
              ))
            )
          ))
        );
      }

      function SpHistory({ model }) {
        if (model.receipts.length === 0) {
          return h("div", { className: "sp-empty" },
            h("strong", null, "No checkpoints recorded yet."),
            h("span", null, "When the agent reports a stage, its note and time appear here.")
          );
        }
        const labels = { running: "In progress", done: "Done", skipped: "Skipped", blocked: "Blocked" };
        return h("ol", { className: "sp-receipts", "aria-label": "Superpowers route receipts" },
          model.receipts.map((receipt) => h("li", { key: receipt.key, className: `sp-receipt is-${receipt.state}${receipt.stale ? " is-stale" : ""}`, style: { "--phase": ADDY_PHASE_COLORS[receipt.phase] ?? SUPERPOWERS_ACCENT } },
            h("div", { className: "sp-receipt-top" },
              h("span", { className: "sp-receipt-phase" }, receipt.label),
              h("span", { className: "sp-receipt-time" }, receipt.displayTime || "Time not recorded")
            ),
            h("div", { className: "sp-receipt-title-row" },
              h("h3", { className: "sp-receipt-title" }, receipt.title),
              h("span", { className: "sp-receipt-tags" },
                receipt.attempt > 1 ? h("span", { className: "sp-attempt" }, `Attempt ${receipt.attempt}`) : null,
                h("span", { className: `sp-receipt-state is-${receipt.state}` }, receipt.stale ? "Needs recheck" : labels[receipt.state] ?? receipt.state)
              )
            ),
            receipt.note !== "" ? h("p", { className: "sp-receipt-note" }, receipt.note) : null
          ))
        );
      }

      function SuperpowersDeck(props) {
        const { sessionId, readPathway, closeSuperpowersDeck } = props;
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState(null);
        const [tab, setTab] = useState("route");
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
          return () => { alive.current = false; };
        }, [fetchSnapshot, sessionId]);

        useEffect(() => {
          const tick = () => {
            if (document.visibilityState === "visible") fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          return () => {
            clearInterval(timer);
            window.removeEventListener("focus", tick);
          };
        }, [fetchSnapshot]);

        const model = buildSuperpowersDeck(snapshot);
        const creator = model?.creator ?? CREATOR_BY_ID.get("superpowers");
        const tabs = [["route", "Route"], ["skills", "Skills"], ["history", "History"]];

        function renderBody() {
          if (loading && !snapshot) return h("div", { className: "sp-loading" }, "Loading Superpowers deck…");
          if (error && !snapshot) {
            return h("div", { className: "sp-empty", role: "alert" },
              h("strong", null, "Could not load the deck"),
              h("span", null, error),
              h(RetryButton, { onRetry: () => fetchSnapshot(), className: "sp-retry" })
            );
          }
          if (!model) {
            return h("div", { className: "sp-empty" },
              h("strong", null, "Superpowers is not on this pathway"),
              h("span", null, "Choose Superpowers in the Pathway menu to open a deck for this session."),
              h("button", { type: "button", className: "sp-retry", onClick: closeSuperpowersDeck }, "Close tab")
            );
          }
          if (tab === "skills") {
            return h(React.Fragment, null,
              h("div", { className: "sp-library-head" },
                h("span", { className: "sp-kicker" }, "Skills · Discipline library"),
                h("h2", { className: "sp-heading-sm" }, "Fifteen skills, two in reserve."),
                h("p", { className: "sp-detail" }, "Route skills carry a stage. Reserve skills shape the workflow itself when it stalls.")
              ),
              h(SpSkillsView, { skills: model.skills }),
              h(SpFooter, { text: "Every stage names the skills that carry it. Reserve skills stay off the route on purpose." })
            );
          }
          if (tab === "history") {
            return h(React.Fragment, null,
              h(SpHistory, { model }),
              h(SpFooter, { text: "Receipts are chronological agent-reported checkpoints, including re-runs. Times come from this session." })
            );
          }
          return h(React.Fragment, null,
            h(SpSummary, { model }),
            h("ol", { className: "sp-route", "aria-label": "Superpowers route stages" },
              model.stages.map((stage) => h(SpStep, { key: stage.key, stage }))
            ),
            h(SpFooter, { text: model.footer })
          );
        }

        return h("div", { className: "dsh-superpowers-deck" },
          h("div", { className: "sp-shell" },
            h("header", { className: "sp-head" },
              h("div", { className: "sp-brand", "aria-hidden": true }, creator?.initials ?? "SP"),
              h("div", { className: "sp-identity" },
                h("div", { className: "sp-eyebrow" }, "SUPERPOWERS · DISCIPLINED DELIVERY"),
                h("h1", { className: "sp-title-main" }, "Superpowers")
              ),
              h("button", { type: "button", className: "sp-close", "aria-label": "Close Superpowers deck", title: "Close Superpowers deck", onClick: closeSuperpowersDeck }, h(CloseIcon, { size: 16 }))
            ),
            h("p", { className: "sp-subtitle" }, creator?.tagline ?? "Brainstorm, plan, isolate, test-drive, review, finish."),
            h("div", { className: "sp-tabs", "data-active": tab, role: "tablist", "aria-label": "Superpowers views" },
              tabs.map(([id, label]) => h("button", {
                key: id, type: "button", role: "tab", "aria-selected": tab === id,
                "aria-label": label, id: `sp-tab-${id}`, "aria-controls": "sp-panel",
                className: `sp-tab sp-tab-${id}`, onClick: () => setTab(id)
              }, label))
            ),
            h("div", { className: "sp-body", id: "sp-panel", role: "tabpanel", "aria-labelledby": `sp-tab-${tab}` },
              error && snapshot ? h("div", { className: "sp-inline-error", role: "alert" }, "Could not refresh. Showing the last report.") : null,
              renderBody()
            )
          )
        );
      }

      const EMIL_KIND = "dsh-pathway-emil";
      const EMIL_ACCENT = "#e3b341";
      const EMIL_PHASE_COLORS = {
        discover: "#829cc0", shape: "#a499c4", build: "#7cb2a6",
        motion: "#d8ab5e", verify: "#c8ad7c", review: "#c395a9"
      };
      const EMIL_FOOTERS = {
        ready: "Six stages, one direction. Skip a stage only when you can say why.",
        running: "Agent-reported progress. Nothing moves unless the agent records a checkpoint.",
        complete: "Six stages reported. The next screen starts from the same craft."
      };
      const EMIL_SKILL_GROUPS = Array.isArray(DATA.emilSkillGroups) && DATA.emilSkillGroups.length > 0
        ? DATA.emilSkillGroups.map((group) => ({ id: group.id, name: group.name, note: group.note }))
        : [
            { id: "research", name: "Before you build", note: "Research the pattern, the library, the words" },
            { id: "craft", name: "Building the interface", note: "Hierarchy, spacing, states, platform feel" },
            { id: "motion", name: "Motion", note: "Purpose, choreography, and frame budget" },
            { id: "review", name: "Refine and review", note: "Break it, interrupt it, then judge it" }
          ];

      function buildEmilSkillLibrary() {
        const raw = Array.isArray(DATA.emilSkills) ? DATA.emilSkills : [];
        const known = new Set(EMIL_SKILL_GROUPS.map((group) => group.id));
        const fallbackGroup = EMIL_SKILL_GROUPS[0]?.id ?? "research";
        const skills = raw
          .filter((skill) => skill && typeof skill === "object" && typeof skill.id === "string" && skill.id !== "")
          .map((skill) => {
            const role = skill.role === "reserve" ? "reserve" : "route";
            return {
              id: skill.id,
              name: typeof skill.name === "string" && skill.name !== "" ? skill.name : skill.id,
              role,
              tag: role === "reserve" ? "RESERVE" : "ROUTE",
              group: known.has(skill.group) ? skill.group : fallbackGroup
            };
          });
        const groups = EMIL_SKILL_GROUPS.map((group) => ({
          id: group.id,
          name: group.name,
          note: group.note,
          skills: skills.filter((skill) => skill.group === group.id).map(({ id, name, role, tag }) => ({ id, name, role, tag }))
        })).filter((group) => group.skills.length > 0);
        return {
          total: skills.length,
          counts: {
            route: skills.filter((skill) => skill.role === "route").length,
            reserve: skills.filter((skill) => skill.role === "reserve").length
          },
          groups
        };
      }

      function buildEmilDeck(snapshot) {
        if (!snapshot?.selected?.includes("emil")) return null;
        const creator = CREATOR_BY_ID.get("emil") ?? null;
        if (!creator || !Array.isArray(creator.stages)) return null;
        const entries = runEntries(snapshot);
        const doneWhenMap = DATA.doneWhen && typeof DATA.doneWhen === "object" ? DATA.doneWhen : {};
        const stages = creator.stages.map((stage, position) => {
          const key = stage.key ?? `${creator.id}:${stage.id}`;
          const record = entries && typeof entries === "object" && !Array.isArray(entries) ? entries[key] : null;
          const entry = record && typeof record === "object" ? record : {};
          const raw = PROGRESS_STATES.includes(entry.state) ? entry.state : "pending";
          const stale = entry.stale === true && (raw === "done" || raw === "skipped");
          const state = stale ? "stale" : raw === "running" ? "active" : raw === "done" ? "done" : raw === "blocked" ? "blocked" : raw === "skipped" ? "skipped" : "upcoming";
          const note = typeof entry.note === "string" ? entry.note.trim() : "";
          const attempt = Number.isFinite(entry.attempt) && entry.attempt > 0 ? Math.trunc(entry.attempt) : 0;
          const directive = typeof stage.directive === "string" ? stage.directive : "";
          const phase = stage.phase ?? "";
          return {
            index: position + 1,
            key,
            id: stage.id,
            phase,
            phaseLabel: DATA.phases.find((item) => item.id === phase)?.label ?? phase,
            tone: phase,
            label: String(phase).toUpperCase(),
            command: "",
            title: stage.title ?? "",
            summary: "",
            detail: directive,
            directive,
            doneWhen: doneWhenMap[key] ?? "",
            skills: Array.isArray(stage.skills) ? [...stage.skills] : [],
            state,
            stale,
            note,
            meta: note !== "" ? note : directive,
            attempt,
            attemptLabel: attempt > 1 ? `ATTEMPT ${attempt}` : "",
            statusText: state === "done" ? "Done" : state === "active" ? "Running" : state === "blocked" ? "Blocked" : state === "stale" ? "Recheck" : state === "skipped" ? "Skipped" : state === "ready" ? "Start here" : "Pending",
            isNext: false
          };
        });
        const total = stages.length;
        const doneCount = stages.filter((stage) => stage.state === "done" || stage.state === "skipped").length;
        const complete = total > 0 && doneCount === total;
        const active = stages.find((stage) => stage.state === "active") ?? null;
        const blocked = stages.find((stage) => stage.state === "blocked") ?? null;
        const staleStage = stages.find((stage) => stage.state === "stale") ?? null;
        const status = complete ? "complete" : active ? "running" : blocked ? "blocked" : staleStage ? "stale" : doneCount > 0 ? "progress" : "ready";
        const next = stages.find((stage) => stage.state === "upcoming") ?? null;
        if (next && (status === "ready" || status === "progress" || status === "running")) {
          next.isNext = true;
          if (status === "ready") {
            next.statusText = "Start here";
          } else {
            next.statusText = "Up next";
          }
        }
        const current = status === "running" ? active : status === "blocked" ? blocked : status === "stale" ? staleStage : next;
        const stepOf = current ? `Stage ${current.index} of ${total}` : "";
        const segments = stages.map((stage) => ({
          key: stage.key,
          id: stage.id,
          tone: stage.tone,
          state: stage.state === "done" || stage.state === "skipped" ? "done" : stage.state === "active" ? "active" : stage.state === "blocked" ? "blocked" : stage.state === "stale" ? "stale" : stage.state === "ready" || stage.isNext ? "next" : "upcoming"
        }));
        let kicker = "Route · Reference → Polish";
        let badge = "Ready";
        let heading = "Start from a reference.";
        let detail = "Six stages. Research the pattern before any pixels, then set direction, build, choreograph motion, stress it, and polish.";
        let signal = "Next · Research the interface";
        let signalKind = "ready";
        let footer = EMIL_FOOTERS.ready;
        if (status === "complete") {
          kicker = "Route · Complete";
          badge = "Complete";
          heading = "Branch finished.";
          detail = "Six of six stages reported. Ship it, or hand it to a second pair of eyes.";
          signal = "Route closed";
          signalKind = "done";
          footer = EMIL_FOOTERS.complete;
        } else if (status === "running" && active) {
          kicker = "Route · In progress";
          badge = "In progress";
          heading = active.title;
          detail = `Stage ${active.index} of ${total} · ${doneCount} done`;
          signal = `Running · ${active.title}`;
          signalKind = "run";
          footer = EMIL_FOOTERS.running;
        } else if (status === "blocked" && blocked) {
          kicker = "Route · Blocked";
          badge = "Blocked";
          heading = `Blocked at stage ${blocked.index}.`;
          detail = `${stepOf} · ${blocked.title} reported a blocker. Clear it, then retry the stage.`;
          signal = `Blocked · ${blocked.title}`;
          signalKind = "blocked";
          footer = EMIL_FOOTERS.running;
        } else if (status === "stale" && staleStage) {
          kicker = "Route · Needs recheck";
          badge = "Recheck needed";
          heading = "One stage needs a recheck.";
          detail = `${stepOf} · ${staleStage.title} was marked stale. Rerun it before the route moves on.`;
          signal = `Recheck · ${staleStage.title}`;
          signalKind = "stale";
          footer = EMIL_FOOTERS.running;
        } else if (status === "progress" && current) {
          kicker = "Route · In progress";
          badge = "In progress";
          heading = "Keep the route moving.";
          detail = `${stepOf} · ${current.title} is next. The earlier stages are already on record.`;
          signal = `Next · ${current.title}`;
          signalKind = "ready";
          footer = EMIL_FOOTERS.running;
        }
        const events = Array.isArray(snapshot?.run?.events) ? snapshot.run.events : [];
        const latestSeq = {};
        for (const event of events) {
          if (!event || typeof event.seq !== "number" || typeof event.stage !== "string") continue;
          if (!(event.stage in latestSeq) || event.seq > latestSeq[event.stage]) latestSeq[event.stage] = event.seq;
        }
        const staleKeys = new Set(stages.filter((stage) => stage.stale).map((stage) => stage.key));
        const stageByKey = new Map(stages.map((stage) => [stage.key, stage]));
        const receipts = events
          .flatMap((event) => {
            if (!event || typeof event.seq !== "number") return [];
            const stage = stageByKey.get(event.stage);
            if (stage === undefined) return [];
            const note = typeof event.note === "string" ? event.note : "";
            return [{
              key: String(event.seq),
              seq: event.seq,
              phase: stage.phase,
              label: stage.label,
              title: stage.title,
              state: event.state === "running" ? "running" : event.state === "done" ? "done" : event.state === "skipped" ? "skipped" : "blocked",
              note,
              displayTime: formatReceiptTime(event.at),
              attempt: Number.isInteger(event.attempt) && event.attempt > 0 ? event.attempt : 0,
              stale: staleKeys.has(event.stage) && latestSeq[event.stage] === event.seq
            }];
          })
          .sort((a, b) => b.seq - a.seq);
        return {
          creator: {
            id: creator.id,
            name: creator.name,
            initials: creator.initials ?? "EK",
            kind: creator.kind ?? "",
            tagline: creator.tagline ?? ""
          },
          status,
          state: status,
          kicker,
          badge,
          heading,
          detail,
          signal,
          signalKind,
          countLabel: `${doneCount} / ${total} done`,
          footer,
          stages,
          segments,
          skills: buildEmilSkillLibrary(),
          receipts,
          activeKey: current?.key ?? null
        };
      }

      function EmFooter({ text }) {
        return h("footer", { className: "em-footer" }, h("span", { className: "em-info", "aria-hidden": true }, "i"), h("span", null, text));
      }

      function EmSummary({ model }) {
        return h("section", { className: "em-summary", "data-state": model.state, "aria-label": "Emil route status" },
          h("div", { className: "em-s-top" }, h("span", { className: "em-kicker" }, model.kicker), h("span", { className: "em-badge" }, model.badge)),
          h("h2", { className: "em-heading" }, model.heading),
          h("p", { className: "em-detail" }, model.detail),
          model.segments.length > 0
            ? h("div", { className: "em-progress", "aria-hidden": true },
                model.segments.map((seg) => h("span", { key: seg.key, className: `is-${seg.state}`, style: { "--seg": EMIL_PHASE_COLORS[seg.tone] ?? EMIL_ACCENT } }))
              )
            : null,
          h("div", { className: "em-s-foot" },
            h("span", { className: "em-signal", "data-kind": model.signalKind }, h("i", { "aria-hidden": true }), h("span", null, model.signal)),
            h("span", { className: "em-count" }, model.countLabel)
          )
        );
      }

      function EmStep({ stage }) {
        const expanded = stage.state === "active" || stage.state === "blocked" || stage.state === "stale";
        return h("li", { className: "em-step", "data-tone": stage.tone, "data-state": stage.state },
          h("div", { className: "em-rail", "aria-hidden": true },
            h("span", { className: "em-mark" },
              h("svg", { className: "em-check", viewBox: "0 0 12 12", fill: "none", "aria-hidden": true }, h("path", { d: "M2.5 6.2 5 8.6l4.5-5", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" })),
              h("span", { className: "em-num" }, String(stage.index).padStart(2, "0"))
            )
          ),
          h("div", { className: "em-card" },
            h("div", { className: "em-top" },
              h("span", { className: "em-label" }, stage.label),
              h("span", { className: "em-state" },
                stage.attemptLabel ? h("span", { className: "em-attempt" }, stage.attemptLabel) : null,
                h("span", { className: "em-status" }, stage.statusText)
              )
            ),
            h("h3", { className: "em-title" }, stage.title),
            h("p", { className: "em-meta" }, stage.meta),
            expanded
              ? h("div", { className: "em-more" },
                  stage.detail ? h("p", { className: "em-detail-line" }, stage.detail) : null,
                  stage.doneWhen
                    ? h("div", { className: "em-done" }, h("span", { className: "em-done-label" }, "DONE WHEN"), h("p", null, stage.doneWhen))
                    : null,
                  stage.skills.length > 0
                    ? h("div", { className: "em-skills" }, h("span", { className: "em-skills-label" }, "SKILLS"),
                        stage.skills.map((skill) => h("code", { key: skill, className: "em-skill" }, skill)))
                    : null
                )
              : null
          )
        );
      }

      function EmSkillsView({ skills }) {
        return h("div", { className: "em-library" },
          h("p", { className: "em-library-note" }, `${skills.total} skills · ${skills.counts.route} route · ${skills.counts.reserve} reserve`),
          skills.groups.map((group) => h("section", { key: group.id, className: "em-group", "data-group": group.id, "aria-label": `${group.name} skills` },
            h("div", { className: "em-group-head" },
              h("span", { className: "em-group-name" }, group.name),
              h("span", { className: "em-group-count" }, String(group.skills.length)),
              h("span", { className: "em-group-note" }, group.note)
            ),
            h("ul", { className: "em-skill-list" },
              group.skills.map((skill) => h("li", { key: skill.id, className: "em-skill-row", "data-role": skill.role },
                h("span", { className: "em-skill-name" }, skill.name),
                h("span", { className: "em-skill-tag" }, skill.tag)
              ))
            )
          ))
        );
      }

      function EmHistory({ model }) {
        if (model.receipts.length === 0) {
          return h("div", { className: "em-empty" },
            h("strong", null, "No checkpoints recorded yet."),
            h("span", null, "When the agent reports a stage, its note and time appear here.")
          );
        }
        const labels = { running: "In progress", done: "Done", skipped: "Skipped", blocked: "Blocked" };
        return h("ol", { className: "em-receipts", "aria-label": "Emil route receipts" },
          model.receipts.map((receipt) => h("li", { key: receipt.key, className: `em-receipt is-${receipt.state}${receipt.stale ? " is-stale" : ""}`, style: { "--phase": EMIL_PHASE_COLORS[receipt.phase] ?? EMIL_ACCENT } },
            h("div", { className: "em-receipt-top" },
              h("span", { className: "em-receipt-phase" }, receipt.label),
              h("span", { className: "em-receipt-time" }, receipt.displayTime || "Time not recorded")
            ),
            h("div", { className: "em-receipt-title-row" },
              h("h3", { className: "em-receipt-title" }, receipt.title),
              h("span", { className: "em-receipt-tags" },
                receipt.attempt > 1 ? h("span", { className: "em-attempt" }, `Attempt ${receipt.attempt}`) : null,
                h("span", { className: `em-receipt-state is-${receipt.state}` }, receipt.stale ? "Needs recheck" : labels[receipt.state] ?? receipt.state)
              )
            ),
            receipt.note !== "" ? h("p", { className: "em-receipt-note" }, receipt.note) : null
          ))
        );
      }

      function EmilDeck(props) {
        const { sessionId, readPathway, closeEmilDeck } = props;
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState(null);
        const [tab, setTab] = useState("route");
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
          return () => { alive.current = false; };
        }, [fetchSnapshot, sessionId]);

        useEffect(() => {
          const tick = () => {
            if (document.visibilityState === "visible") fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          return () => {
            clearInterval(timer);
            window.removeEventListener("focus", tick);
          };
        }, [fetchSnapshot]);

        const model = buildEmilDeck(snapshot);
        const creator = model?.creator ?? CREATOR_BY_ID.get("emil");
        const tabs = [["route", "Route"], ["skills", "Skills"], ["history", "History"]];

        function renderBody() {
          if (loading && !snapshot) return h("div", { className: "em-loading" }, "Loading Emil deck…");
          if (error && !snapshot) {
            return h("div", { className: "em-empty", role: "alert" },
              h("strong", null, "Could not load the deck"),
              h("span", null, error),
              h(RetryButton, { onRetry: () => fetchSnapshot(), className: "em-retry" })
            );
          }
          if (!model) {
            return h("div", { className: "em-empty" },
              h("strong", null, "Emil is not on this pathway"),
              h("span", null, "Choose Emil Kowalski in the Pathway menu to open a deck for this session."),
              h("button", { type: "button", className: "em-retry", onClick: closeEmilDeck }, "Close tab")
            );
          }
          if (tab === "skills") {
            return h(React.Fragment, null,
              h("div", { className: "em-library-head" },
                h("span", { className: "em-kicker" }, "Skills · Discipline library"),
                h("h2", { className: "em-heading-sm" }, "Twenty-three skills, two in reserve."),
                h("p", { className: "em-detail" }, "Route skills carry a stage. Reserve skills shape the workflow itself when it stalls.")
              ),
              h(EmSkillsView, { skills: model.skills }),
              h(EmFooter, { text: "Every stage names the skills that carry it. Reserve skills stay off the route on purpose." })
            );
          }
          if (tab === "history") {
            return h(React.Fragment, null,
              h(EmHistory, { model }),
              h(EmFooter, { text: "Receipts are chronological agent-reported checkpoints, including re-runs. Times come from this session." })
            );
          }
          return h(React.Fragment, null,
            h(EmSummary, { model }),
            h("ol", { className: "em-route", "aria-label": "Emil route stages" },
              model.stages.map((stage) => h(EmStep, { key: stage.key, stage }))
            ),
            h(EmFooter, { text: model.footer })
          );
        }

        return h("div", { className: "dsh-emil-deck" },
          h("div", { className: "em-shell" },
            h("header", { className: "em-head" },
              h("div", { className: "em-brand", "aria-hidden": true }, creator?.initials ?? "EK"),
              h("div", { className: "em-identity" },
                h("div", { className: "em-eyebrow" }, "EMIL KOWALSKI · DESIGN ENGINEERING"),
                h("h1", { className: "em-title-main" }, "Emil")
              ),
              h("button", { type: "button", className: "em-close", "aria-label": "Close Emil deck", title: "Close Emil deck", onClick: closeEmilDeck }, h(CloseIcon, { size: 16 }))
            ),
            h("p", { className: "em-subtitle" }, creator?.tagline ?? "Brainstorm, plan, isolate, test-drive, review, finish."),
            h("div", { className: "em-tabs", "data-active": tab, role: "tablist", "aria-label": "Emil views" },
              tabs.map(([id, label]) => h("button", {
                key: id, type: "button", role: "tab", "aria-selected": tab === id,
                "aria-label": label, id: `em-tab-${id}`, "aria-controls": "em-panel",
                className: `em-tab em-tab-${id}`, onClick: () => setTab(id)
              }, label))
            ),
            h("div", { className: "em-body", id: "em-panel", role: "tabpanel", "aria-labelledby": `em-tab-${tab}` },
              error && snapshot ? h("div", { className: "em-inline-error", role: "alert" }, "Could not refresh. Showing the last report.") : null,
              renderBody()
            )
          )
        );
      }


      const CSS = `
.dsh-pathway-picker-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 28px; padding: 0 8px;
  border: 1px solid transparent; border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
  font-family: var(--dsw-font-family, inherit); font-size: 12px; font-weight: 550; line-height: 1;
  white-space: nowrap; cursor: pointer;
  transition: background .12s ease, color .12s ease;
}
.dsh-pathway-picker-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1)); color: var(--dsw-alias-label-primary); }
.dsh-pathway-picker-icon { display: inline-flex; color: var(--dsw-alias-state-business-primary, currentColor); }
.dsh-pathway-picker-chevron { display: inline-flex; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dsh-pathway-picker-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }

.dsh-pathway-root {
  width: 100%; max-width: 860px; margin: 0 auto 8px; padding: 0 2px;
  font-family: var(--dsw-font-family, inherit); font-size: 12.5px; line-height: 1.4;
  color: var(--dsw-alias-label-primary); box-sizing: border-box;
}
.dsh-pathway-root *, .dsh-pathway-root *::before, .dsh-pathway-root *::after { box-sizing: border-box; }
.dsh-pathway-root button { font-family: inherit; margin: 0; text-transform: none; letter-spacing: normal; }
.pw-bar {
  display: flex; align-items: center; gap: 4px;
  min-height: 44px; padding: 4px 6px 4px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.24));
  border-radius: 18px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, Canvas));
  box-shadow: 0 2px 10px rgba(0,0,0,.14);
}
.pw-bar-main {
  display: flex; align-items: center; gap: 13px; flex: 1 1 auto; min-width: 0;
  padding: 4px 2px; border: 0; border-radius: 12px; background: transparent;
  color: var(--dsw-alias-label-primary); cursor: pointer; text-align: left; overflow: hidden;
}
.pw-bar-main:hover .pw-bar-brand { color: var(--dsw-alias-label-primary); }
.pw-bar-main:focus-visible, .pw-bar-clear:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.pw-bar-brand { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; font-size: 12.5px; font-weight: 650; color: var(--dsw-alias-label-primary); }
.pw-bar-brand svg { color: var(--dsw-alias-state-business-primary, currentColor); }
.pw-bar-item { display: inline-flex; align-items: center; gap: 5px; flex: 0 0 auto; white-space: nowrap; font-weight: 600; }
.pw-bar-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex: 0 0 auto; }
.pw-bar-creator { color: var(--pw-accent); }
.pw-bar-count { font-size: 10px; font-weight: 600; opacity: .68; font-variant-numeric: tabular-nums; }
.pw-bar-state.is-guidance, .pw-bar-state.is-progress { color: var(--dsw-alias-state-business-primary, #58a6ff); }
.pw-bar-state.is-running { color: var(--dsw-alias-state-warn-primary, #e3b341); }
.pw-bar-state.is-complete { color: var(--dsw-alias-state-success-primary, #3fb950); }
.pw-bar-state.is-blocked { color: var(--dsw-alias-state-error-primary, #f85149); }
.pw-bar-state.is-stale { color: var(--dsw-alias-state-warn-primary, #e3b341); }
.pw-bar-state.is-running .pw-bar-dot { animation: pw-pulse 1.3s ease-in-out infinite; }
.pw-bar-progress { color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); font-variant-numeric: tabular-nums; }
.pw-bar-updated { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); font-size: 10.5px; font-weight: 500; font-variant-numeric: tabular-nums; margin-left: auto; }
.pw-bar-clear {
  display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px;
  background: transparent; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); cursor: pointer;
}
.pw-bar-clear:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1)); color: var(--dsw-alias-label-primary); }
.pw-bar-clear:disabled { opacity: .45; cursor: default; }
.pw-bar-deck {
  flex: 0 0 auto; margin: 0; padding: 5px 10px; border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.24));
  border-radius: 9px; background: transparent; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
  font-family: inherit; font-size: 11px; font-weight: 600; line-height: 1.2; white-space: nowrap; cursor: pointer;
}
.pw-bar-deck:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1)); color: var(--dsw-alias-label-primary); }
.pw-bar-deck:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }

.dsh-pathway-popover {
  position: fixed; z-index: 2147483000;
  display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.24));
  border-radius: 16px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, #1c1d1f));
  box-shadow: 0 22px 60px rgba(0,0,0,.46), 0 2px 10px rgba(0,0,0,.24);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family, inherit); font-size: 13px; line-height: 1.4;
  animation: pw-pop-in .14s ease-out;
}
.dsh-pathway-popover *, .dsh-pathway-popover *::before, .dsh-pathway-popover *::after { box-sizing: border-box; }
.dsh-pathway-popover button { font-family: inherit; margin: 0; text-transform: none; letter-spacing: normal; }
.pw-menu-search { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; padding: 14px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2)); }
.pw-search-icon { display: inline-flex; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-search-input {
  flex: 1 1 auto; min-width: 0; padding: 0; border: 0; outline: none; background: transparent;
  color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 14px; line-height: 1.4;
}
.pw-search-input::placeholder { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); opacity: 1; }
.pw-search-input::-webkit-search-cancel-button { -webkit-appearance: none; display: none; }
.pw-icon-btn {
  display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px;
  background: transparent; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); cursor: pointer;
}
.pw-icon-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1)); color: var(--dsw-alias-label-primary); }
.pw-icon-btn:focus-visible, .pw-choice:focus-visible, .pw-stage-head:focus-visible, .pw-text-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.pw-menu-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 4px 8px 10px; scrollbar-width: thin; }
.pw-section { padding-top: 4px; }
.pw-group-label { padding: 9px 10px 6px; font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-choice-list { display: flex; flex-direction: column; gap: 2px; }
.pw-choice {
  display: grid; grid-template-columns: 28px minmax(132px, auto) minmax(0, 1fr) 18px; align-items: center; gap: 10px;
  width: 100%; padding: 7px 10px;
  border: 1px solid transparent; border-radius: 10px;
  background: transparent; color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer;
  transition: background .12s ease, border-color .12s ease;
}
.pw-choice:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1)); }
.pw-choice:disabled { opacity: .65; cursor: default; }
.pw-choice.is-selected { background: color-mix(in srgb, var(--pw-accent) 9%, transparent); border-color: color-mix(in srgb, var(--pw-accent) 40%, transparent); }
.pw-choice-avatar {
  display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 8px;
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2, rgba(127,127,127,.12)));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22));
  font-size: 9px; font-weight: 750; letter-spacing: .03em; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
}
.pw-choice.is-selected .pw-choice-avatar { background: var(--pw-accent); border-color: transparent; color: #0b0d0f; }
.pw-choice-body { display: flex; flex-direction: column; min-width: 0; }
.pw-choice-name-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.pw-coming-badge { flex: none; padding: 1px 6px; border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.26)); border-radius: 999px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); font-size: 9px; font-weight: 650; letter-spacing: .03em; text-transform: uppercase; }
.pw-choice.is-coming-soon { cursor: default; opacity: .68; }
.pw-choice.is-coming-soon:hover { background: transparent; }
.pw-choice-name { font-size: 12.5px; font-weight: 650; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-choice-kind { font-size: 10.5px; font-weight: 550; line-height: 1.35; color: var(--pw-accent); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-choice-tag { min-width: 0; font-size: 11.5px; line-height: 1.4; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-choice-check {
  display: inline-flex; align-items: center; justify-content: center; width: 17px; height: 17px;
  border: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l1, rgba(127,127,127,.34)));
  border-radius: 50%; color: #0b0d0f;
}
.pw-choice.is-selected .pw-choice-check { background: var(--pw-accent); border-color: transparent; }

.pw-route-section { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.18)); }
.pw-route { padding-top: 6px; }
.pw-route-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding: 2px 8px 0; }
.pw-route-heading { min-width: 0; }
.pw-route-eyebrow { font-size: 10px; font-weight: 650; letter-spacing: .07em; text-transform: uppercase; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-route-title { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; margin-top: 2px; font-size: 14px; font-weight: 650; line-height: 1.35; color: var(--dsw-alias-label-primary); }
.pw-route-meta { font-size: 10.5px; font-weight: 500; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-route-blend { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary, #58a6ff) 35%, transparent); color: var(--dsw-alias-state-business-primary, #58a6ff); font-size: 9.5px; font-weight: 650; letter-spacing: .02em; }
.pw-route-status { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; max-width: 48%; margin-top: 2px; font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex: 0 0 auto; }
.pw-route-status.is-guidance, .pw-route-status.is-progress { color: var(--dsw-alias-state-business-primary, #58a6ff); }
.pw-route-status.is-running { color: var(--dsw-alias-state-warn-primary, #e3b341); }
.pw-route-status.is-complete { color: var(--dsw-alias-state-success-primary, #3fb950); }
.pw-route-status.is-blocked { color: var(--dsw-alias-state-error-primary, #f85149); }
.pw-route-status.is-stale { color: var(--dsw-alias-state-warn-primary, #e3b341); }
.pw-route-status.is-running .pw-status-dot { animation: pw-pulse 1.3s ease-in-out infinite; }
.pw-route-note { margin: 5px 8px 2px; font-size: 11px; line-height: 1.45; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); }
.pw-phase { margin-top: 10px; }
.pw-phase-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 10px 5px; }
.pw-phase-label { font-size: 9.5px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-phase-count { font-size: 9.5px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-stage-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1px; }
.pw-stage { border: 1px solid transparent; border-radius: 10px; transition: background .12s ease, border-color .12s ease; }
.pw-stage:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.08)); }
.pw-stage.is-expanded { background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.05)); border-color: var(--dsw-alias-border-l1, rgba(127,127,127,.2)); }
.pw-stage-head { display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 8px 9px; border: 0; border-radius: 10px; background: transparent; color: inherit; text-align: left; cursor: pointer; }
.pw-mark {
  display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 20px; height: 20px; margin-top: 1px; border-radius: 50%;
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2, rgba(127,127,127,.12)));
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
  font-size: 9.5px; font-weight: 700; line-height: 1;
}
.pw-mark.is-done { color: var(--dsw-alias-state-success-primary, #3fb950); background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #3fb950) 16%, transparent); }
.pw-mark.is-running { color: var(--dsw-alias-state-warn-primary, #e3b341); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 16%, transparent); }
.pw-mark.is-skipped { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-mark.is-blocked { color: var(--dsw-alias-state-error-primary, #f85149); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #f85149) 16%, transparent); }
.pw-spinner { width: 12px; height: 12px; border: 2px solid color-mix(in srgb, currentColor 28%, transparent); border-top-color: currentColor; border-radius: 50%; animation: pw-spin .9s linear infinite; }
.pw-stage-copy { display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; min-width: 0; }
.pw-stage-topline { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 7px; min-width: 0; }
.pw-stage-title { font-size: 12.5px; font-weight: 600; line-height: 1.35; color: var(--dsw-alias-label-primary); }
.pw-stage-owner {
  display: inline-flex; align-items: center; gap: 4px; padding: 1px 6px; border-radius: 999px;
  background: color-mix(in srgb, var(--pw-accent) 13%, transparent);
  color: var(--pw-accent); font-size: 9.5px; font-weight: 650; line-height: 1.5;
}
.pw-stage-owner::before { content: ""; width: 4px; height: 4px; border-radius: 50%; background: currentColor; }
.pw-state-label { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px; font-size: 9px; font-weight: 650; letter-spacing: .03em; text-transform: uppercase; line-height: 1.5; }
.pw-state-label.is-running { color: var(--dsw-alias-state-warn-primary, #e3b341); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 14%, transparent); }
.pw-state-label.is-done { color: var(--dsw-alias-state-success-primary, #3fb950); background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #3fb950) 14%, transparent); }
.pw-state-label.is-skipped { color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); background: var(--dsw-alias-bg-layer-3, rgba(127,127,127,.12)); }
.pw-state-label.is-blocked { color: var(--dsw-alias-state-error-primary, #f85149); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #f85149) 14%, transparent); }
.pw-stage-directive { font-size: 11.5px; line-height: 1.48; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.pw-stage-side { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; padding-top: 2px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-stage-skills-count { font-size: 10px; white-space: nowrap; }
.pw-stage-chevron { display: inline-flex; }
.pw-stage-detail { display: flex; flex-direction: column; gap: 10px; margin: 0 10px 10px 39px; padding: 10px 12px 12px; border-radius: 9px; background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, rgba(127,127,127,.06))); border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.14)); }
.pw-detail-block { min-width: 0; }
.pw-detail-label { display: block; margin-bottom: 3px; font-size: 9.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.pw-detail-directive, .pw-detail-text { margin: 0; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-primary); }
.pw-detail-text { color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); }
.pw-stage-report { display: flex; align-items: baseline; gap: 9px; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2)); }
.pw-stage-report .pw-detail-label { flex: 0 0 auto; margin: 0; }
.pw-stage-report-text { margin: 0; font-size: 11.5px; line-height: 1.45; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.pw-stage-report.is-done { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #3fb950) 30%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #3fb950) 8%, transparent); }
.pw-stage-report.is-done .pw-detail-label { color: var(--dsw-alias-state-success-primary, #3fb950); }
.pw-stage-report.is-running { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 30%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 8%, transparent); }
.pw-stage-report.is-running .pw-detail-label { color: var(--dsw-alias-state-warn-primary, #e3b341); }
.pw-stage-report.is-blocked { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #f85149) 30%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #f85149) 8%, transparent); }
.pw-stage-report.is-blocked .pw-detail-label { color: var(--dsw-alias-state-error-primary, #f85149); }
.pw-stage.is-stale { border-style: dashed; border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 38%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 6%, transparent); }
.pw-mark.is-stale { color: var(--dsw-alias-state-warn-primary, #e3b341); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 12%, transparent); border: 1px dashed currentColor; }
.pw-state-label.is-stale { color: var(--dsw-alias-state-warn-primary, #e3b341); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 12%, transparent); }
.pw-stage-report.is-stale { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 32%, transparent); border-style: dashed; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e3b341) 8%, transparent); }
.pw-stage-report.is-stale .pw-detail-label { color: var(--dsw-alias-state-warn-primary, #e3b341); }
.pw-attempt-badge {
  display: inline-flex; align-items: center; padding: 0 5px; border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.28));
  border-radius: 999px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
  font-size: 9px; font-weight: 600; line-height: 1.55; white-space: nowrap;
}
.pw-skill-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.pw-skill-row { display: grid; grid-template-columns: minmax(170px, 280px) minmax(0, 1fr); gap: 12px; align-items: baseline; padding: 4px 0; }
.pw-skill-row + .pw-skill-row { border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.12)); }
.pw-skill-name { font-size: 10.5px; font-weight: 600; line-height: 1.45; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.pw-skill-purpose { font-size: 11px; line-height: 1.45; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); text-align: right; overflow-wrap: anywhere; }
.pw-text-btn { padding: 5px 9px; border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.24)); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); font-size: 11px; font-weight: 550; line-height: 1.2; cursor: pointer; }
.pw-text-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1)); color: var(--dsw-alias-label-primary); }
.pw-text-btn:disabled { opacity: .5; cursor: default; }
.pw-menu-empty { margin: 8px 10px; padding: 12px; border: 1px dashed var(--dsw-alias-border-l2, var(--dsw-alias-border-l1, rgba(127,127,127,.3))); border-radius: 10px; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); text-align: center; }
.pw-menu-loading { padding: 34px 12px; text-align: center; font-size: 12px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); }
.pw-menu-error { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 8px 2px; padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary, #f85149) 35%, transparent); border-radius: 9px; color: var(--dsw-alias-state-error-primary, #f85149); font-size: 11px; overflow-wrap: anywhere; }
.pw-menu-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex: 0 0 auto; padding: 10px 16px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2)); background: color-mix(in srgb, var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2, transparent)) 30%, transparent); font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); }
.pw-menu-hint { min-width: 0; }
.pw-menu-foot-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
@keyframes pw-pop-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
@keyframes pw-spin { to { transform: rotate(360deg); } }
@keyframes pw-pulse { 0%, 100% { opacity: .45; transform: scale(.82); } 50% { opacity: 1; transform: scale(1); } }
@media (max-width: 640px) {
  .pw-choice { grid-template-columns: 28px minmax(0, 1fr) 18px; }
  .pw-choice-tag { display: none; }
  .pw-skill-row { grid-template-columns: 1fr; gap: 1px; }
  .pw-skill-purpose { text-align: left; }
  .pw-stage-skills-count { display: none; }
  .pw-stage-detail { margin-left: 10px; }
  .pw-bar-updated { display: none; }
  .pw-bar-main { gap: 10px; }
}
@media (max-width: 520px) {
  .pw-bar-progress { display: none; }
  .pw-bar-brand span { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-pathway-popover { animation: none; }
  .pw-spinner { animation: none; border-top-color: currentColor; }
  .pw-bar-state.is-running .pw-bar-dot, .pw-route-status.is-running .pw-status-dot { animation: none; }
  .dsh-pathway-picker-btn, .pw-choice, .pw-stage { transition: none; }
}

.dsh-addy-deck {
  height: 100%; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  background: #0a0c10; color: #e8edf3; font-family: var(--dsw-font-family, inherit);
  font-size: 12px; line-height: 1.5; text-align: left; box-sizing: border-box;
}
.dsh-addy-deck *, .dsh-addy-deck *::before, .dsh-addy-deck *::after { box-sizing: border-box; }
.dsh-addy-deck button { font-family: inherit; margin: 0; text-transform: none; letter-spacing: normal; }
.dsh-addy-deck button:focus-visible { outline: 2px solid #9db7d8; outline-offset: 2px; }
.addy-shell { width: 100%; max-width: 460px; min-height: 100%; margin: 0 auto; padding: 16px 14px 20px; }
.addy-head-row { display: flex; align-items: center; gap: 10px; }
.addy-avatar {
  display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 34px; height: 34px; border-radius: 10px; border: 1px solid #2b3542;
  background: #1a222c; color: #b9c6d8; font-size: 11px; font-weight: 650; letter-spacing: .02em;
}
.addy-head-copy { min-width: 0; flex: 1; }
.addy-eyebrow {
  display: block; color: #a7b5c5; font-size: 9.5px; font-weight: 600;
  line-height: 1.4; letter-spacing: .1em; text-transform: uppercase;
}
.addy-name { margin: 2px 0 0; color: #e8edf3; font-size: 21px; font-weight: 650; line-height: 1.2; letter-spacing: -.01em; }
.addy-close {
  display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px;
  background: transparent; color: #8a96a5; cursor: pointer;
}
.addy-close:hover { background: #161c25; color: #e8edf3; }
.addy-tagline { margin: 10px 0 0; color: #99a3b0; font-size: 12px; line-height: 1.55; }
.addy-tabs { display: flex; gap: 20px; margin: 10px 0 14px; border-bottom: 1px solid #222a34; }
.addy-tab {
  margin: 0 0 -1px; padding: 4px 0 9px; border: 0; border-bottom: 2px solid transparent;
  background: transparent; color: #8792a1; font-size: 11.5px; font-weight: 600; cursor: pointer;
}
.addy-tab:hover { color: #c6d0db; }
.addy-tab.is-active { color: #e8edf3; border-bottom-color: #d7dce3; }
.addy-body { min-height: 0; }
.addy-loading { padding: 36px 12px; text-align: center; color: #8b96a5; font-size: 12px; }
.addy-empty {
  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 30px 18px;
  border: 1px dashed #2a3340; border-radius: 12px; color: #8c98a8;
  font-size: 12px; line-height: 1.55; text-align: center;
}
.addy-empty strong { color: #d8dfe8; font-size: 13px; font-weight: 600; }
.addy-retry {
  margin-top: 4px; padding: 6px 10px; border: 1px solid #36414e; border-radius: 8px;
  background: #161c24; color: #d7dee8; font-size: 11px; font-weight: 600; cursor: pointer;
}
.addy-retry:hover { background: #1c2530; }
.addy-inline-error { margin-bottom: 10px; padding: 7px 10px; border: 1px solid #5a3c33; border-radius: 8px; color: #d78072; font-size: 11px; }
.addy-summary {
  margin: 0 0 14px; padding: 14px; border: 1px solid #242b35; border-radius: 12px;
  background: #101419; transition: border-color .15s ease, background .15s ease;
}
.addy-summary.is-active { border-color: #2c3a40; background: #11161b; }
.addy-summary.is-blocked { border-color: #5a3c33; background: #161416; }
.addy-summary.is-approval { border-color: #5c4a2e; background: #17160f; }
.addy-summary.is-complete { border-color: #2a5645; background: #101817; }
.addy-summary-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.addy-summary-top .addy-eyebrow { color: #8f9dad; letter-spacing: .09em; }
.addy-percent {
  display: inline-flex; align-items: center; padding: 2px 7px; border: 1px solid #2a3440;
  border-radius: 6px; background: #151b23; color: #aab6c5; font-size: 10px; font-weight: 600;
  line-height: 1.45; font-variant-numeric: tabular-nums;
}
.addy-summary.is-complete .addy-percent { border-color: #2d5a47; background: #101b17; color: #85ad92; }
.addy-summary.is-blocked .addy-percent, .addy-summary.is-approval .addy-percent { border-color: #54462f; background: #1b1810; color: #c7aa70; }
.addy-summary-heading { margin: 8px 0 0; color: #e8edf3; font-size: 16px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.addy-summary-detail { margin: 4px 0 0; color: #909baa; font-size: 10.5px; line-height: 1.5; }
.addy-progress { display: flex; gap: 4px; margin-top: 13px; }
.addy-progress-seg {
  flex: 1 1 0; height: 3px; border-radius: 3px;
  background: color-mix(in srgb, var(--phase) 20%, #111419);
}
.addy-progress-seg.is-done { background: var(--phase); }
.addy-progress-seg.is-active { background: var(--phase); box-shadow: 0 0 0 1px color-mix(in srgb, var(--phase) 35%, transparent); }
.addy-progress-seg.is-skipped { background: var(--phase); opacity: .35; }
.addy-progress-seg.is-blocked { background: #d78072; }
.addy-progress-seg.is-approval { background: #c7aa70; }
.addy-progress-seg.is-stale { background: transparent; border: 1px dashed #c8ad7c; }
.addy-signals { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.addy-signals-label { margin-right: 3px; color: #7e8a99; font-size: 9px; font-weight: 600; letter-spacing: .09em; text-transform: uppercase; }
.addy-signal {
  display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border: 1px solid #2c3642;
  border-radius: 999px; background: #141a22; color: #aab5c3; font-size: 9px; font-weight: 650;
  line-height: 1.5; letter-spacing: .05em; text-transform: uppercase;
}
.addy-signal-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.addy-signal.is-bug { border-color: #4b3034; background: #191419; color: #cc8893; }
.addy-signal.is-blocker { border-color: #5a3c33; background: #1a1515; color: #d78072; }
.addy-signal.is-question { border-color: #334657; background: #12171e; color: #82a8c2; }
.addy-signal.is-approval { border-color: #54462f; background: #1b1810; color: #c7aa70; }
.addy-signal.is-clear { border-color: #243b31; background: #101916; color: #85ad92; }
.addy-stages, .addy-receipts { list-style: none; margin: 0; padding: 0; }
.addy-stage { position: relative; display: grid; grid-template-columns: 30px minmax(0, 1fr); column-gap: 10px; padding-bottom: 12px; }
.addy-stage:not(:last-child)::before { content: ""; position: absolute; left: 13px; top: 30px; bottom: -6px; width: 1px; background: #222a35; }
.addy-stage-rail { grid-column: 1; padding-top: 13px; position: relative; z-index: 1; display: flex; justify-content: center; }
.addy-stage-mark {
  display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px;
  border: 1px solid #2a323e; border-radius: 50%; background: #0d1117; color: #7a8797;
  font-size: 9.5px; font-weight: 650; line-height: 1; font-variant-numeric: tabular-nums;
}
.addy-stage.is-done .addy-stage-mark { border-color: color-mix(in srgb, var(--phase) 42%, #2a323e); background: #10161b; color: var(--phase); }
.addy-stage.is-active .addy-stage-mark { border-color: var(--phase); color: var(--phase); box-shadow: 0 0 0 3px color-mix(in srgb, var(--phase) 12%, transparent); }
.addy-stage.is-blocked .addy-stage-mark, .addy-stage.is-approval .addy-stage-mark { border-color: #c8ad7c; color: #e0c48d; }
.addy-stage.is-skipped .addy-stage-mark { border-color: #3a4350; color: #7f8b99; }
.addy-stage-card { grid-column: 2; min-width: 0; border: 1px solid #242b35; border-radius: 12px; background: #111419; transition: border-color .15s ease, background .15s ease; }
.addy-stage.is-active .addy-stage-card { border-color: color-mix(in srgb, var(--phase) 48%, #242b35); background: #12171d; }
.addy-stage.is-blocked .addy-stage-card, .addy-stage.is-approval .addy-stage-card { border-color: #57482f; background: #14151a; }
.addy-stage.is-upcoming .addy-stage-card { background: #0e1217; }
.addy-stage.is-upcoming .addy-stage-title { color: color-mix(in srgb, var(--phase) 78%, #8b95a2); }
.addy-stage.is-skipped .addy-stage-card { opacity: .68; }
.addy-stage.is-stale .addy-stage-card { border: 1px dashed #8a6d3a; background: #14130f; }
.addy-stage.is-stale .addy-stage-mark { border: 1px dashed #c8ad7c; color: #e0c48d; }
.addy-stage.is-stale .addy-stage-title { color: #c8ad7c; }
.addy-stage-head {
  display: block; width: 100%; padding: 12px 14px; border: 0; border-radius: 12px;
  background: transparent; color: inherit; text-align: left; cursor: pointer;
}
.addy-stage-head:hover .addy-stage-title { filter: brightness(1.12); }
.addy-stage-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.addy-stage-phase { color: var(--phase); font-size: 9.5px; font-weight: 650; line-height: 1.4; letter-spacing: .1em; text-transform: uppercase; }
.addy-stage-state { color: #7e8a99; font-size: 9.5px; font-weight: 500; line-height: 1.4; white-space: nowrap; }
.addy-stage-state.is-active { color: #9aabba; }
.addy-stage-state.is-blocked { color: #c8ad7c; }
.addy-stage-state.is-approval { color: #c7aa70; }
.addy-stage-state.is-stale { color: #e0c48d; }
.addy-stage-tags { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.addy-attempt-badge {
  display: inline-flex; align-items: center; padding: 1px 6px; border: 1px solid #33414e;
  border-radius: 999px; background: #121820; color: #9aabba;
  font-size: 9px; font-weight: 600; line-height: 1.5; white-space: nowrap;
}
.addy-stage-title { display: block; margin-top: 5px; color: var(--phase); font-size: 14.5px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
.addy-stage-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; }
.addy-command {
  display: inline-flex; align-items: center; padding: 2px 8px; border: 1px solid color-mix(in srgb, var(--phase) 28%, #2a3340);
  border-radius: 6px; background: #0d1116; color: var(--phase); font-size: 10px; font-weight: 600; line-height: 1.5;
}
.addy-stage-count { color: #7d8896; font-size: 10.5px; line-height: 1.4; white-space: nowrap; }
.addy-stage-detail { margin: 0 12px 12px; padding: 12px; border: 1px solid #222a34; border-radius: 9px; background: #0c1015; }
.addy-stage-detail-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 11px; }
.addy-stage-reported { color: #7c8897; font-size: 10px; line-height: 1.4; text-align: right; }
.addy-detail-block { margin-top: 10px; }
.addy-detail-block:first-of-type { margin-top: 0; }
.addy-detail-label { display: block; color: #8f9cab; font-size: 9px; font-weight: 650; line-height: 1.4; letter-spacing: .09em; text-transform: uppercase; }
.addy-detail-block p { margin: 4px 0 0; color: #b3bdca; font-size: 11.5px; line-height: 1.55; overflow-wrap: anywhere; }
.addy-detail-block:first-of-type p { color: #dbe2ea; }
.addy-evidence { margin-top: 12px; padding: 10px 11px; border: 1px solid #222d36; border-radius: 8px; background: #121820; }
.addy-evidence p { margin: 5px 0 0; color: #d1d9e3; font-size: 11px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
.addy-attention {
  grid-column: 2; display: flex; gap: 10px; margin-top: 8px; padding: 12px;
  border: 1px solid #5a3c33; border-radius: 10px; background: #171416;
}
.addy-attention.is-question { border-color: #33414e; background: #12151b; --signal: #82a8c2; }
.addy-attention.is-bug, .addy-attention.is-blocker { --signal: #d78072; }
.addy-attention.is-approval { --signal: #c7aa70; border-color: #574629; background: #17160f; }
.addy-attention-icon {
  display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 30px; height: 30px; border: 1px solid color-mix(in srgb, var(--signal) 26%, transparent);
  border-radius: 8px; background: color-mix(in srgb, var(--signal) 12%, transparent); color: var(--signal);
}
.addy-attention-body { min-width: 0; flex: 1; }
.addy-attention-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: #7c8796; font-size: 9.5px; line-height: 1.4; }
.addy-attention-label { color: var(--signal); font-weight: 700; letter-spacing: .07em; text-transform: uppercase; }
.addy-attention-title { margin: 5px 0 0; color: #e8edf3; font-size: 12.5px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.addy-attention-text { margin: 5px 0 0; color: #aab4c1; font-size: 11px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
.addy-attention-hint { margin: 8px 0 0; color: #8792a0; font-size: 10px; line-height: 1.45; }
.addy-attention-action { margin: 8px 0 0; padding: 0; border: 0; background: transparent; color: var(--signal); font-size: 10.5px; font-weight: 600; line-height: 1.4; cursor: pointer; }
.addy-attention-action:hover { text-decoration: underline; }
.addy-receipts { display: flex; flex-direction: column; gap: 8px; }
.addy-receipt { padding: 11px 12px; border: 1px solid #242b35; border-left: 2px solid var(--phase); border-radius: 10px; background: #11151b; }
.addy-receipt-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.addy-receipt-phase { color: var(--phase); font-size: 9px; font-weight: 650; line-height: 1.4; letter-spacing: .09em; text-transform: uppercase; }
.addy-receipt-time { color: #788493; font-size: 10px; line-height: 1.4; white-space: nowrap; }
.addy-receipt-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-top: 5px; }
.addy-receipt-title { margin: 0; color: #e4eaf1; font-size: 12.5px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.addy-receipt-state { flex: 0 0 auto; padding: 1px 7px; border: 1px solid #2c3642; border-radius: 999px; background: #141a22; color: #95a1b0; font-size: 9px; font-weight: 600; line-height: 1.55; white-space: nowrap; }
.addy-receipt-state.is-done { border-color: #283d35; color: #85ad92; }
.addy-receipt-state.is-blocked { border-color: #4b3034; color: #d78072; }
.addy-receipt-state.is-approval { border-color: #54462f; color: #c7aa70; }
.addy-receipt-state.is-running { border-color: #2f4353; color: #82a8c2; }
.addy-receipt.is-stale { border-style: dashed; border-color: #8a6d3a; border-left-color: #c8ad7c; background: #14130f; }
.addy-receipt-state.is-stale { border-style: dashed; border-color: #8a6d3a; color: #e0c48d; }
.addy-receipt-tags { display: inline-flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 5px; flex: 0 0 auto; }
.addy-receipt-note { margin: 7px 0 0; color: #aab4c1; font-size: 11px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
.addy-receipt .addy-command { margin-top: 8px; }
.addy-foot { margin: 14px 2px 0; color: #6c7684; font-size: 10px; line-height: 1.5; }
.dsh-pstack-deck {
  height: 100%; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  background: #0a0c10; color: #e8edf3;
  font-family: var(--dsw-font-family, "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif);
  font-size: 12px; line-height: 1.5; text-align: left; box-sizing: border-box;
}
.dsh-pstack-deck *, .dsh-pstack-deck *::before, .dsh-pstack-deck *::after { box-sizing: border-box; }
.dsh-pstack-deck button { font-family: inherit; margin: 0; text-transform: none; letter-spacing: normal; }
.dsh-pstack-deck button:focus-visible { outline: 2px solid #79a9e6; outline-offset: 2px; }
.ps-shell {
  width: 100%; max-width: 460px; min-height: 100%; margin: 0 auto; padding: 20px 20px 26px;
  display: flex; flex-direction: column; gap: 15px;
  background: linear-gradient(180deg, color-mix(in srgb, #79a9e6 5%, #0a0c10) 0, #0a0c10 280px);
}
.ps-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.ps-who { display: flex; align-items: center; gap: 11px; min-width: 0; }
.ps-avatar {
  width: 38px; height: 38px; flex: none; border-radius: 10px; overflow: hidden;
  border: 1px solid color-mix(in srgb, #79a9e6 44%, #242b35); background: #161a21;
}
.ps-avatar img { display: block; width: 100%; height: 100%; object-fit: cover; }
.ps-eyebrow {
  margin: 0 0 4px; font: 600 10px/1.2 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .12em; color: #79a9e6;
}
.ps-title {
  margin: 0; font: 600 20px/1.15 var(--dsw-font-family, "Geist", ui-sans-serif, system-ui, sans-serif);
  letter-spacing: -.01em; color: #e8edf3;
}
.ps-close {
  appearance: none; border: 0; background: transparent; color: #6c7684;
  padding: 4px; margin: 1px -4px 0 0; cursor: pointer; line-height: 0; border-radius: 6px;
}
.ps-close:hover { color: #e8edf3; }
.ps-tagline { margin: -3px 0 0; font-size: 12px; line-height: 1.55; color: #99a3b0; max-width: 370px; }
.ps-tabs { display: flex; gap: 24px; margin-bottom: -2px; border-bottom: 1px solid #242b35; }
.ps-tab {
  position: relative; padding: 0 0 11px; border: 0; background: transparent;
  color: #6c7684; font-size: 11.5px; font-weight: 600; cursor: pointer;
}
.ps-tab:hover { color: #c3ccd8; }
.ps-tab[aria-selected="true"] { color: #79a9e6; }
.ps-tab[aria-selected="true"]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: #79a9e6; }
.ps-body { display: flex; flex-direction: column; gap: 15px; min-height: 0; }
.ps-loading { padding: 36px 12px; text-align: center; color: #8b96a5; font-size: 12px; }
.ps-empty {
  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 30px 18px;
  border: 1px dashed #2a3340; border-radius: 12px; color: #8c98a8; font-size: 12px; line-height: 1.55; text-align: center;
}
.ps-empty strong { color: #d8dfe8; font-size: 13px; font-weight: 600; }
.ps-retry {
  margin-top: 4px; padding: 6px 10px; border: 1px solid #36414e; border-radius: 8px;
  background: #161c24; color: #d7dee8; font-size: 11px; font-weight: 600; cursor: pointer;
}
.ps-retry:hover { background: #1c2530; }
.ps-inline-error { padding: 7px 10px; border: 1px solid #5a3c33; border-radius: 8px; color: #d78072; font-size: 11px; }

.ps-status {
  --tone: #79a9e6;
  border: 1px solid color-mix(in srgb, var(--tone) 28%, #242b35); border-radius: 14px;
  padding: 14px 15px 13px; background: color-mix(in srgb, var(--tone) 3.5%, #161a21);
  display: flex; flex-direction: column; gap: 11px;
}
.ps-status[data-tone="reopened"], .ps-status[data-tone="held"] { --tone: #c7aa70; }
.ps-status[data-tone="complete"] { --tone: #85ad92; }
.ps-status[data-tone="running"] { --tone: #79a9e6; }
.ps-status[data-tone="pending"], .ps-status[data-tone="idle"] { --tone: #6c7684; }
.ps-status-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ps-kicker {
  font: 600 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .12em; color: var(--tone); text-transform: uppercase;
}
.ps-badge {
  font: 500 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace; padding: 5px 8px; border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--tone) 34%, transparent); color: var(--tone);
  background: color-mix(in srgb, var(--tone) 8%, transparent); letter-spacing: .03em; white-space: nowrap;
}
.ps-status h2 {
  margin: 0; font: 600 18px/1.25 var(--dsw-font-family, "Geist", ui-sans-serif, system-ui, sans-serif);
  color: #e8edf3; letter-spacing: -.01em;
}
.ps-detail { margin: 0; font-size: 12px; line-height: 1.5; color: #99a3b0; }
.ps-donewhen {
  border: 1px solid #242b35; border-radius: 8px; background: #111419; padding: 9px 11px 10px;
  display: flex; flex-direction: column; gap: 5px;
}
.ps-donewhen-label {
  font: 600 9px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .1em; color: #79a9e6;
}
.ps-donewhen span:last-child { font-size: 11px; line-height: 1.5; color: #99a3b0; }
.ps-segs { display: flex; gap: 5px; }
.ps-seg { height: 4px; flex: 1; border-radius: 999px; background: #242b35; }
.ps-seg[data-state="done"], .ps-seg[data-state="running"] { background: var(--seg, #79a9e6); }
.ps-seg[data-state="running"] { opacity: .65; }
.ps-seg[data-key="investigate"] { --seg: #a499c4; }
.ps-seg[data-key="fix"] { --seg: #85ad92; }
.ps-seg[data-key="verify"] { --seg: #c8ad7c; }
.ps-seg[data-key="ship"] { --seg: #85ad92; }
.ps-seg[data-state="verified"] { background: #85ad92; }
.ps-seg[data-state="reopened"], .ps-seg[data-state="held"] { background: #c7aa70; }
.ps-seg[data-state="blocked"] { background: #c98a7a; }
.ps-status-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.ps-signals { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ps-micro {
  font: 500 9px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .12em; color: #6c7684;
}
.ps-pill {
  --pill: #6c7684;
  display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; padding: 5px 8px;
  font: 600 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace; letter-spacing: .03em;
  border: 1px solid color-mix(in srgb, var(--pill) 22%, transparent);
  background: color-mix(in srgb, var(--pill) 8%, transparent); color: var(--pill); white-space: nowrap;
}
.ps-pill::before { content: ""; width: 5px; height: 5px; border-radius: 999px; background: currentColor; }
.ps-pill[data-tone="complete"] { --pill: #85ad92; }
.ps-pill[data-tone="reopened"], .ps-pill[data-tone="held"], .ps-pill[data-tone="verify"] { --pill: #c7aa70; }
.ps-pill[data-tone="running"] { --pill: #79a9e6; }
.ps-pill[data-tone="pending"], .ps-pill[data-tone="idle"] { --pill: #6c7684; }
.ps-count {
  font: 500 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  color: #6c7684; letter-spacing: .02em; white-space: nowrap;
}

.ps-runbook { display: flex; flex-direction: column; gap: 12px; margin: 0; padding: 0; list-style: none; }
.ps-step { --phase: #79a9e6; display: grid; grid-template-columns: 24px minmax(0, 1fr); column-gap: 12px; position: relative; }
.ps-step[data-step="investigate"] { --phase: #a499c4; }
.ps-step[data-step="fix"] { --phase: #85ad92; }
.ps-step[data-step="verify"] { --phase: #c8ad7c; }
.ps-step[data-step="ship"] { --phase: #85ad92; }
.ps-step[data-state="reopened"], .ps-step[data-state="blocked"] { --phase: #c7aa70; }
.ps-step[data-state="upcoming"], .ps-step[data-state="pending"] { --phase: #6c7684; }
.ps-rail { display: flex; flex-direction: column; align-items: center; }
.ps-step:not(:last-child) .ps-rail::after { content: ""; flex: 1; width: 1px; margin-top: 4px; min-height: 8px; background: #242b35; }
.ps-mark {
  width: 24px; height: 24px; flex: none; border-radius: 999px; display: flex; align-items: center; justify-content: center;
  border: 1px solid color-mix(in srgb, var(--phase) 36%, #242b35);
  background: color-mix(in srgb, var(--phase) 11%, #111419); color: var(--phase);
  font: 600 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace; z-index: 1;
}
.ps-step[data-state="upcoming"] .ps-mark, .ps-step[data-state="pending"] .ps-mark { border-style: dashed; background: #111419; color: #6c7684; border-color: #323b48; }
.ps-step[data-state="running"] .ps-mark::before { content: ""; width: 6px; height: 6px; border-radius: 999px; background: currentColor; }
.ps-step[data-state="reopened"] .ps-mark, .ps-step[data-state="blocked"] .ps-mark { box-shadow: 0 0 0 3px color-mix(in srgb, #c7aa70 16%, transparent); }
.ps-mark-glyph { font-size: 13px; line-height: 1; }
.ps-card {
  min-width: 0; padding: 11px 14px 12px; border: 1px solid #242b35; border-radius: 12px;
  background: #161a21; display: flex; flex-direction: column; gap: 7px;
}
.ps-step[data-state="done"] .ps-card, .ps-step[data-state="skipped"] .ps-card { background: color-mix(in srgb, var(--phase) 3%, #161a21); border-color: color-mix(in srgb, var(--phase) 18%, #242b35); }
.ps-step[data-state="running"] .ps-card { border-color: color-mix(in srgb, var(--phase) 48%, #242b35); background: color-mix(in srgb, var(--phase) 4%, #161a21); }
.ps-step[data-state="reopened"] .ps-card, .ps-step[data-state="blocked"] .ps-card { border-color: color-mix(in srgb, #c7aa70 48%, #242b35); background: color-mix(in srgb, #c7aa70 4%, #161a21); }
.ps-step[data-state="upcoming"] .ps-card, .ps-step[data-state="pending"] .ps-card { background: color-mix(in srgb, #161a21 60%, #111419); border-style: dashed; }
.ps-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ps-step-label {
  font: 600 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .12em; color: var(--phase); text-transform: uppercase;
}
.ps-step-status { font: 500 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace; color: #6c7684; white-space: nowrap; }
.ps-step[data-state="reopened"] .ps-step-status, .ps-step[data-state="blocked"] .ps-step-status { color: #c7aa70; }
.ps-step[data-state="running"] .ps-step-status { color: #79a9e6; }
.ps-card-meta { display: flex; align-items: center; gap: 6px; flex: none; }
.ps-attempt {
  font: 600 9px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .05em; color: #99a3b0; border: 1px solid #323b48; border-radius: 999px; padding: 3px 6px; white-space: nowrap;
}
.ps-step[data-state="reopened"] .ps-attempt { color: #c7aa70; border-color: color-mix(in srgb, #c7aa70 40%, #323b48); background: color-mix(in srgb, #c7aa70 8%, transparent); }
.ps-step-title { margin: 0; font-size: 14px; font-weight: 500; line-height: 1.35; color: #e8edf3; overflow-wrap: anywhere; }
.ps-step[data-state="upcoming"] .ps-step-title, .ps-step[data-state="pending"] .ps-step-title { color: #99a3b0; }
.ps-step[data-state="done"] .ps-step-title { color: color-mix(in srgb, var(--phase) 55%, #e8edf3); }
.ps-step[data-state="blocked"] .ps-step-title { color: color-mix(in srgb, #c7aa70 55%, #e8edf3); }
.ps-step-summary {
  margin: 0; font: 400 11px/1.45 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  color: #99a3b0; overflow-wrap: anywhere;
}
.ps-step[data-state="upcoming"] .ps-step-summary, .ps-step[data-state="pending"] .ps-step-summary { color: #6c7684; }
.ps-para {
  margin: 2px 0 0; padding: 11px 12px; border: 1px solid #242b35; border-radius: 8px; background: #111419;
  font-size: 11px; line-height: 1.55; color: #99a3b0; white-space: pre-wrap; overflow-wrap: anywhere;
}
.ps-skills {
  display: flex; flex-wrap: wrap; align-items: center; gap: 5px; padding: 8px 10px 9px;
  border: 1px dashed color-mix(in srgb, #79a9e6 34%, #242b35); border-radius: 8px;
}
.ps-skills-label {
  width: 100%; font: 600 9px/1.4 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .1em; color: #6c7684;
}
.ps-skill { font: 500 10px/1.3 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace; color: #79a9e6; }
.ps-skill + .ps-skill::before { content: "·"; margin-right: 5px; color: #6c7684; }

.ps-receipt {
  display: flex; align-items: flex-start; gap: 11px;
  border: 1px solid color-mix(in srgb, #85ad92 26%, #242b35); border-radius: 14px;
  padding: 13px 14px 14px; background: color-mix(in srgb, #85ad92 4%, #161a21);
}
.ps-receipt-mark {
  width: 28px; height: 28px; flex: none; border-radius: 8px; display: flex; align-items: center; justify-content: center;
  color: #85ad92; background: color-mix(in srgb, #85ad92 11%, transparent);
  border: 1px solid color-mix(in srgb, #85ad92 28%, transparent);
}
.ps-receipt-body { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ps-receipt-kicker {
  font: 600 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .12em; color: #85ad92;
}
.ps-receipt h2 { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.35; color: #e8edf3; }
.ps-receipt p { margin: 0; font-size: 12px; line-height: 1.55; color: #99a3b0; }
.ps-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 3px; }
.ps-chip {
  font: 500 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  color: #99a3b0; padding: 4px 7px; border: 1px solid #242b35; border-radius: 6px; background: #111419;
}
.ps-chip.is-ok { color: #85ad92; border-color: color-mix(in srgb, #85ad92 24%, #242b35); }

.ps-foot { display: flex; align-items: flex-start; gap: 7px; margin: 1px 0 0; font-size: 11px; line-height: 1.5; color: #6c7684; }
.ps-foot svg { flex: none; margin-top: 2px; }

.ps-ledger { display: flex; flex-direction: column; gap: 10px; }
.ps-ledger-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ps-ledger-label {
  font: 500 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  color: #6c7684; letter-spacing: .02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ps-finding {
  border: 1px solid color-mix(in srgb, #c8ad7c 34%, #242b35); border-radius: 12px;
  background: color-mix(in srgb, #c8ad7c 6%, #161a21); padding: 12px 13px;
  display: flex; flex-direction: column; gap: 6px;
}
.ps-finding[data-verdict="dismissed"] { border-style: dashed; border-color: #242b35; background: transparent; }
.ps-finding-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ps-finding-label {
  font: 600 9.5px/1.3 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .1em; color: #c8ad7c;
}
.ps-finding[data-verdict="dismissed"] .ps-finding-label { color: #6c7684; }
.ps-finding-proof {
  font: 500 10px/1.3 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  color: #6c7684; text-align: right; overflow-wrap: anywhere;
}
.ps-finding h3 { margin: 0; font-size: 14px; font-weight: 500; line-height: 1.4; color: #e8edf3; overflow-wrap: anywhere; }
.ps-finding[data-verdict="dismissed"] h3 { color: #99a3b0; }
.ps-finding p { margin: 0; font-size: 11px; line-height: 1.55; color: #99a3b0; overflow-wrap: anywhere; }
.ps-finding[data-verdict="dismissed"] p { color: #6c7684; }
.ps-aside {
  display: flex; align-items: flex-start; gap: 10px; border: 1px solid color-mix(in srgb, #79a9e6 26%, #242b35);
  border-radius: 12px; background: color-mix(in srgb, #79a9e6 5%, #161a21); padding: 12px 14px;
}
.ps-aside-arrow {
  color: #79a9e6; font: 500 14px/1.3 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
}
.ps-aside strong { display: block; font-size: 12px; font-weight: 500; color: #e8edf3; }
.ps-aside p { margin: 4px 0 0; font-size: 11px; line-height: 1.55; color: #99a3b0; }
.ps-empty-box { border: 1px dashed #242b35; border-radius: 12px; padding: 16px 14px; color: #99a3b0; font-size: 12px; line-height: 1.55; }
.ps-empty-box strong { display: block; margin-bottom: 3px; color: #e8edf3; font-weight: 500; }

.ps-stack { display: flex; flex-direction: column; gap: 10px; }
.ps-lanes { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
.ps-lane {
  position: relative; overflow: hidden; border: 1px solid #242b35; border-radius: 12px; background: #161a21;
  padding: 11px 14px 11px 16px; display: flex; flex-direction: column; gap: 6px;
}
.ps-lane::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--lane, #323b48); }
.ps-lane[data-state="verified"] { --lane: #85ad92; border-color: color-mix(in srgb, #85ad92 28%, #242b35); background: color-mix(in srgb, #85ad92 4%, #161a21); }
.ps-lane[data-state="held"] { --lane: #c7aa70; border-color: color-mix(in srgb, #c7aa70 38%, #242b35); background: color-mix(in srgb, #c7aa70 5%, #161a21); }
.ps-lane-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ps-lane-pr {
  font: 600 10px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  letter-spacing: .08em; color: #79a9e6; text-transform: uppercase;
}
.ps-lane-badge {
  font: 600 9px/1 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace; letter-spacing: .08em;
  color: var(--lane); border: 1px solid color-mix(in srgb, var(--lane) 36%, transparent);
  background: color-mix(in srgb, var(--lane) 9%, transparent); border-radius: 999px; padding: 4px 7px; white-space: nowrap;
}
.ps-lane-title { margin: 0; font-size: 14px; font-weight: 500; line-height: 1.35; color: #e8edf3; overflow-wrap: anywhere; }
.ps-lane-detail { margin: 0; font-size: 11px; line-height: 1.5; color: #99a3b0; overflow-wrap: anywhere; }
.ps-lane[data-state="held"] .ps-lane-detail { color: color-mix(in srgb, #c7aa70 16%, #99a3b0); }
.ps-lane-meta {
  margin: 1px 0 0; font: 400 10px/1.45 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  color: #6c7684; overflow-wrap: anywhere;
}
.ps-lane[data-state="held"] .ps-lane-meta { color: color-mix(in srgb, #c7aa70 26%, #6c7684); }

.ps-choices { display: flex; flex-direction: column; gap: 8px; }
.ps-choice { border: 1px solid #242b35; border-radius: 12px; background: #161a21; padding: 11px 13px; display: flex; flex-direction: column; gap: 4px; }
.ps-choice strong { font-size: 12px; font-weight: 600; line-height: 1.3; color: #e8edf3; }
.ps-choice code { font: 500 10px/1.4 ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace; color: #79a9e6; }
.ps-choice span { font-size: 11px; line-height: 1.5; color: #99a3b0; }
.dsh-matt-deck {
  --color-matt: #d9966b; --color-plan: #a499c4; --color-build: #7cb2a6; --color-review: #c395a9; --color-success: #85ad92;
  --color-ink: #e8edf3; --color-ink-muted: #99a3b0; --color-ink-faint: #6c7684;
  --color-panel: #111419; --color-panel-raised: #161a21; --color-ground: #0a0c10;
  --color-border: #242b35; --color-border-strong: #323b48;
  --radius-full: 999px; --radius-md: 12px; --radius-sm: 8px;
  --font-sans: var(--dsw-font-family, "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif);
  --font-mono: ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  --font-weight-regular: 400; --font-weight-medium: 500; --font-weight-semibold: 600; --font-weight-bold: 700;
  --tracking-wide: .08em; --tracking-wider: .12em;
  --text-2xs: 10px; --text-xs: 11px; --text-sm: 12px;
  height: 100%; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  background: var(--color-ground); color: var(--color-ink); font-family: var(--font-sans); font-size: 12px; line-height: 1.5; text-align: left; -webkit-font-smoothing: antialiased;
}
.dsh-matt-deck *, .dsh-matt-deck *::before, .dsh-matt-deck *::after { box-sizing: border-box; }
.dsh-matt-deck button { font-family: inherit; }
.dsh-matt-deck button:focus-visible { outline: 2px solid var(--color-matt); outline-offset: 2px; }
.mt-shell { width: 100%; max-width: 460px; min-height: 100%; margin: 0 auto; padding: 20px 20px 16px; display: flex; flex-direction: column; gap: 14px; }
.mt-head { display: flex; align-items: flex-start; gap: 11px; }
.mt-brand { width: 38px; height: 38px; flex: none; border-radius: 11px; display: grid; place-items: center; background: linear-gradient(145deg, color-mix(in srgb, var(--color-matt) 86%, #fff), color-mix(in srgb, var(--color-matt) 58%, var(--color-panel))); border: 1px solid color-mix(in srgb, var(--color-matt) 58%, var(--color-border)); color: #1B120D; font: var(--font-weight-bold) 13px/1 var(--font-sans); letter-spacing: .01em; box-shadow: inset 0 1px 0 rgba(255,255,255,.22); }
.mt-identity { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.mt-eyebrow { font: var(--font-weight-semibold) 9px/1.2 var(--font-mono); letter-spacing: .19em; text-transform: uppercase; color: var(--color-matt); }
.mt-title { margin: 0; font: var(--font-weight-semibold) 20px/1.1 var(--font-sans); letter-spacing: -.015em; color: var(--color-ink); }
.mt-close { appearance: none; background: transparent; border: 0; color: var(--color-ink-faint); width: 24px; height: 24px; margin: -2px -4px 0 0; padding: 0; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 6px; }
.mt-close:hover { color: var(--color-ink); }
.mt-subtitle { margin: 0; color: var(--color-ink-muted); font: var(--font-weight-regular) 12px/1.5 var(--font-sans); }
.mt-tabs { display: flex; align-items: center; gap: 24px; width: 100%; border-bottom: 1px solid var(--color-border); }
.mt-tab { appearance: none; border: 0; background: transparent; padding: 0 0 11px; position: relative; color: var(--color-ink-muted); font: var(--font-weight-medium) var(--text-sm)/1 var(--font-sans); cursor: pointer; }
.mt-tab::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--color-matt); opacity: 0; }
.mt-tabs[data-active="flow"] .mt-tab-flow, .mt-tabs[data-active="guide"] .mt-tab-guide { color: var(--color-ink); }
.mt-tabs[data-active="flow"] .mt-tab-flow::after, .mt-tabs[data-active="guide"] .mt-tab-guide::after { opacity: 1; }
.mt-body { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.mt-loading { padding: 36px 12px; text-align: center; color: #8b96a5; font-size: 11px; }
.mt-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 28px 16px; border: 1px dashed #2a3340; border-radius: 12px; background: var(--color-panel); color: var(--color-ink-muted); font-size: 12px; text-align: center; }
.mt-empty p { margin: 0; }
.mt-retry { appearance: none; border: 1px solid #2f3947; background: var(--color-panel-raised); color: var(--color-ink); border-radius: 8px; padding: 6px 12px; font: 500 11px/1.4 var(--font-sans); cursor: pointer; }
.mt-retry:hover { border-color: #3a4656; }
.mt-inline-error { padding: 8px 11px; border: 1px solid #5a3c33; border-radius: 8px; background: #241815; color: #d78072; font-size: 11px; line-height: 1.4; }
.mt-summary { position: relative; padding: 15px 16px 14px; border-radius: 16px; border: 1px solid color-mix(in srgb, var(--color-matt) 27%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, var(--color-matt) 8%, var(--color-panel-raised)) 0%, var(--color-panel) 56%, var(--color-panel) 100%); display: flex; flex-direction: column; gap: 9px; overflow: hidden; }
.mt-summary::after { content: ""; position: absolute; right: -32px; top: -44px; width: 120px; height: 120px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--color-matt) 14%, transparent), transparent 68%); pointer-events: none; }
.mt-summary > * { position: relative; z-index: 1; }
.mt-summary[data-state="complete"] { border-color: color-mix(in srgb, var(--color-success) 30%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, var(--color-success) 7%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.mt-summary[data-state="complete"]::after { background: radial-gradient(circle, color-mix(in srgb, var(--color-success) 13%, transparent), transparent 68%); }
.mt-summary[data-state="blocked"] { border-color: color-mix(in srgb, #d78072 34%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, #d78072 8%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.mt-summary[data-state="blocked"]::after { background: radial-gradient(circle, color-mix(in srgb, #d78072 13%, transparent), transparent 68%); }
.mt-summary[data-state="stale"] { border-color: color-mix(in srgb, #c7aa70 34%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, #c7aa70 8%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.mt-summary[data-state="stale"]::after { background: radial-gradient(circle, color-mix(in srgb, #c7aa70 13%, transparent), transparent 68%); }
.mt-s-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.mt-kicker { font: var(--font-weight-semibold) 9px/1.25 var(--font-mono); letter-spacing: .12em; color: var(--color-matt); text-transform: uppercase; }
.mt-badge { font: var(--font-weight-semibold) 9px/1 var(--font-mono); letter-spacing: .08em; padding: 4px 7px; border-radius: var(--radius-full); color: var(--color-matt); border: 1px solid color-mix(in srgb, var(--color-matt) 38%, transparent); background: color-mix(in srgb, var(--color-matt) 9%, transparent); white-space: nowrap; }
.mt-summary[data-state="complete"] .mt-badge { color: var(--color-success); border-color: color-mix(in srgb, var(--color-success) 40%, transparent); background: color-mix(in srgb, var(--color-success) 9%, transparent); }
.mt-summary[data-state="blocked"] .mt-badge { color: #d78072; border-color: color-mix(in srgb, #d78072 40%, transparent); background: color-mix(in srgb, #d78072 9%, transparent); }
.mt-summary[data-state="stale"] .mt-badge { color: #c7aa70; border-color: color-mix(in srgb, #c7aa70 40%, transparent); background: color-mix(in srgb, #c7aa70 9%, transparent); }
.mt-heading { margin: 0; font: var(--font-weight-semibold) 19px/1.25 var(--font-sans); letter-spacing: -.012em; color: var(--color-ink); }
.mt-detail { margin: 0; max-width: 372px; font: var(--font-weight-regular) 12px/1.55 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.mt-progress { display: flex; gap: 5px; margin-top: 3px; }
.mt-progress span { height: 4px; flex: 1; border-radius: var(--radius-full); background: var(--color-border); }
.mt-progress .is-done { background: var(--seg); }
.mt-progress .is-active { background: linear-gradient(90deg, var(--seg) 0 58%, var(--color-border) 58% 100%); }
.mt-progress .is-next { background: color-mix(in srgb, var(--seg) 28%, var(--color-ground)); }
.mt-progress .is-blocked { background: #d78072; }
.mt-progress .is-stale { background: #c7aa70; }
.mt-s-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 1px; }
.mt-signal { --sig: var(--color-matt); display: inline-flex; align-items: center; gap: 6px; font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .055em; color: var(--sig); text-transform: uppercase; }
.mt-signal i { width: 5px; height: 5px; border-radius: 50%; background: var(--sig); box-shadow: 0 0 0 3px color-mix(in srgb, var(--sig) 14%, transparent); }
.mt-signal[data-kind="ready"] { --sig: var(--color-matt); }
.mt-signal[data-kind="run"] { --sig: var(--color-build); }
.mt-signal[data-kind="done"] { --sig: var(--color-success); }
.mt-signal[data-kind="guide"] { --sig: var(--color-plan); }
.mt-signal[data-kind="blocked"] { --sig: #d78072; }
.mt-signal[data-kind="stale"] { --sig: #c7aa70; }
.mt-count { font: var(--font-weight-medium) 10px/1.2 var(--font-mono); color: var(--color-ink-faint); white-space: nowrap; }
.mt-flow { display: flex; flex-direction: column; gap: 10px; }
.mt-footer { display: flex; gap: 7px; align-items: flex-start; color: var(--color-ink-faint); font: var(--font-weight-regular) 11px/1.5 var(--font-sans); padding-top: 1px; margin: 0; }
.mt-info { flex: none; width: 13px; height: 13px; margin-top: 2px; border-radius: 50%; border: 1px solid currentColor; display: inline-flex; align-items: center; justify-content: center; font: var(--font-weight-semibold) 8px/1 var(--font-mono); font-style: normal; }
.ms-step { display: grid; grid-template-columns: 24px minmax(0, 1fr); column-gap: 12px; --tone: var(--color-plan); color: var(--color-ink); }
.ms-step[data-tone="build"] { --tone: var(--color-build); }
.ms-step[data-tone="test"] { --tone: var(--color-review); }
.ms-step[data-tone="maintain"] { --tone: var(--color-matt); }
.ms-rail { position: relative; display: flex; justify-content: center; }
.ms-rail::before { content: ""; position: absolute; top: 26px; bottom: -16px; left: 50%; width: 1px; background: var(--color-border); }
.ms-step:last-child .ms-rail::before { display: none; }
.ms-mark { position: relative; z-index: 1; width: 24px; height: 24px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--color-border-strong); background: var(--color-panel); color: var(--tone); margin-top: 1px; }
.ms-check { width: 16px; height: 16px; display: none; }
.ms-num { font: var(--font-weight-medium) 10px/1 var(--font-mono); color: var(--color-ink-faint); }
.ms-step[data-state="done"] .ms-mark { border-color: color-mix(in srgb, var(--tone) 42%, var(--color-border)); background: color-mix(in srgb, var(--tone) 12%, var(--color-panel)); }
.ms-step[data-state="done"] .ms-check { display: block; }
.ms-step[data-state="done"] .ms-num { display: none; }
.ms-step[data-state="upcoming"] .ms-mark { border-style: dashed; }
.ms-step[data-state="ready"] .ms-mark, .ms-step[data-state="active"] .ms-mark { border-color: color-mix(in srgb, var(--tone) 55%, var(--color-border)); background: color-mix(in srgb, var(--tone) 11%, var(--color-panel)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 15%, transparent); }
.ms-step[data-state="ready"] .ms-num, .ms-step[data-state="active"] .ms-num { color: var(--tone); font-weight: var(--font-weight-semibold); }
.ms-step[data-state="blocked"] .ms-mark { border-color: color-mix(in srgb, #d78072 55%, var(--color-border)); background: color-mix(in srgb, #d78072 11%, var(--color-panel)); box-shadow: 0 0 0 3px color-mix(in srgb, #d78072 15%, transparent); }
.ms-step[data-state="blocked"] .ms-num { color: #d78072; font-weight: var(--font-weight-semibold); }
.ms-step[data-state="stale"] .ms-mark { border-style: dashed; border-color: color-mix(in srgb, #c7aa70 55%, var(--color-border)); background: color-mix(in srgb, #c7aa70 11%, var(--color-panel)); }
.ms-step[data-state="stale"] .ms-num { color: #c7aa70; font-weight: var(--font-weight-semibold); }
.ms-card { min-width: 0; padding: 11px 14px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-panel-raised); display: flex; flex-direction: column; gap: 6px; }
.ms-step[data-state="upcoming"] .ms-card { background: color-mix(in srgb, var(--color-panel-raised) 68%, var(--color-ground)); border-color: color-mix(in srgb, var(--color-border) 82%, transparent); }
.ms-step[data-state="ready"] .ms-card { border-color: color-mix(in srgb, var(--tone) 44%, var(--color-border)); background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 8%, var(--color-panel-raised)), var(--color-panel-raised)); }
.ms-step[data-state="active"] .ms-card { border-color: color-mix(in srgb, var(--tone) 54%, var(--color-border)); background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 9%, var(--color-panel-raised)), var(--color-panel-raised)); box-shadow: inset 0 1px 0 rgba(255,255,255,.03); }
.ms-step[data-state="blocked"] .ms-card { border-color: color-mix(in srgb, #d78072 50%, var(--color-border)); background: linear-gradient(180deg, color-mix(in srgb, #d78072 7%, var(--color-panel-raised)), var(--color-panel-raised)); }
.ms-step[data-state="stale"] .ms-card { border-color: color-mix(in srgb, #c7aa70 45%, var(--color-border)); border-style: dashed; background: linear-gradient(180deg, color-mix(in srgb, #c7aa70 6%, var(--color-panel-raised)), var(--color-panel-raised)); }
.ms-step[data-state="skipped"] .ms-mark { border-style: dashed; }
.ms-step[data-state="skipped"] .ms-num, .ms-step[data-state="skipped"] .ms-title { color: var(--color-ink-faint); }
.ms-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ms-state { display: inline-flex; align-items: center; gap: 7px; min-width: 0; }
.ms-attempt { font: var(--font-weight-semibold) 8px/1 var(--font-mono); letter-spacing: .05em; color: var(--tone); border: 1px solid color-mix(in srgb, var(--tone) 34%, transparent); background: color-mix(in srgb, var(--tone) 7%, transparent); border-radius: 999px; padding: 2px 5px; white-space: nowrap; }
.ms-label { font: var(--font-weight-semibold) var(--text-2xs)/1 var(--font-mono); letter-spacing: var(--tracking-wider); text-transform: uppercase; color: var(--tone); }
.ms-step[data-state="upcoming"] .ms-label { color: color-mix(in srgb, var(--tone) 48%, var(--color-ink-faint)); }
.ms-status { font: var(--font-weight-medium) var(--text-2xs)/1 var(--font-mono); letter-spacing: .02em; color: var(--color-ink-faint); white-space: nowrap; }
.ms-step[data-state="active"] .ms-status { color: var(--tone); font-weight: var(--font-weight-semibold); }
.ms-step[data-state="ready"] .ms-status { color: var(--tone); }
.ms-step[data-state="blocked"] .ms-status { color: #d78072; font-weight: var(--font-weight-semibold); }
.ms-step[data-state="stale"] .ms-status { color: #c7aa70; font-weight: var(--font-weight-semibold); }
.ms-cmd { display: inline-flex; align-items: center; gap: 5px; margin-top: 2px; font: var(--font-weight-semibold) var(--text-sm)/1.2 var(--font-mono); letter-spacing: .005em; color: var(--tone); }
.ms-step[data-state="upcoming"] .ms-cmd { color: color-mix(in srgb, var(--tone) 52%, var(--color-ink-faint)); }
.ms-caret { color: var(--color-ink-faint); font-weight: var(--font-weight-regular); }
.ms-title { margin: 0; font: var(--font-weight-semibold) 16px/1.3 var(--font-sans); color: color-mix(in srgb, var(--tone) 68%, var(--color-ink)); overflow-wrap: anywhere; }
.ms-step[data-state="upcoming"] .ms-title { color: color-mix(in srgb, var(--tone) 34%, var(--color-ink-muted)); font-weight: var(--font-weight-medium); }
.ms-step[data-state="active"] .ms-title { color: color-mix(in srgb, var(--tone) 86%, var(--color-ink)); }
.ms-meta { margin: 0; font: var(--font-weight-regular) var(--text-sm)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; white-space: pre-wrap; }
.ms-step[data-state="upcoming"] .ms-meta { color: var(--color-ink-faint); }
.ms-step[data-state="blocked"] .ms-meta { color: color-mix(in srgb, #d78072 26%, var(--color-ink-muted)); }
.ms-step[data-state="stale"] .ms-meta { color: color-mix(in srgb, #c7aa70 24%, var(--color-ink-muted)); }
.ms-more { display: flex; flex-direction: column; gap: 9px; }
.ms-detail { margin: 3px 0 0; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-panel); color: var(--color-ink-muted); font: var(--font-weight-regular) var(--text-xs)/1.55 var(--font-sans); overflow-wrap: anywhere; }
.ms-contract { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); align-items: stretch; gap: 7px; }
.ms-port { min-width: 0; padding: 8px 9px 9px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-ground); display: flex; flex-direction: column; gap: 4px; }
.ms-port-out { border-color: color-mix(in srgb, var(--tone) 28%, var(--color-border)); background: color-mix(in srgb, var(--tone) 5%, var(--color-ground)); }
.ms-port-label { font: var(--font-weight-semibold) 8px/1 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--color-ink-faint); }
.ms-port-out .ms-port-label { color: var(--tone); }
.ms-port p { margin: 0; font: var(--font-weight-regular) var(--text-2xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.ms-arrow { align-self: center; color: var(--tone); font: var(--font-weight-medium) 14px/1 var(--font-mono); }
.ms-pairs { margin: 0; padding: 8px 10px 9px; border: 1px dashed color-mix(in srgb, var(--tone) 32%, var(--color-border)); border-radius: var(--radius-sm); color: var(--tone); font: var(--font-weight-medium) var(--text-2xs)/1.55 var(--font-mono); letter-spacing: .02em; overflow-wrap: anywhere; }
.ms-pairs::before { content: "PAIRS WITH"; display: block; margin-bottom: 3px; color: var(--color-ink-faint); font-size: 9px; letter-spacing: var(--tracking-wide); }
.mt-loop { display: flex; gap: 12px; padding: 14px 15px; border-radius: 16px; border: 1px solid color-mix(in srgb, var(--color-matt) 34%, var(--color-border)); background: linear-gradient(135deg, color-mix(in srgb, var(--color-matt) 8%, var(--color-panel-raised)), var(--color-panel) 74%); }
.mt-loop-mark { flex: none; width: 28px; height: 28px; border-radius: 9px; display: grid; place-items: center; background: color-mix(in srgb, var(--color-matt) 12%, var(--color-panel)); border: 1px solid color-mix(in srgb, var(--color-matt) 30%, var(--color-border)); color: var(--color-matt); font: var(--font-weight-semibold) 16px/1 var(--font-sans); }
.mt-loop-copy { min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.mt-loop-kicker { font: var(--font-weight-semibold) 9px/1.2 var(--font-mono); letter-spacing: .14em; color: var(--color-matt); text-transform: uppercase; }
.mt-loop h3 { margin: 0; font: var(--font-weight-semibold) 14px/1.35 var(--font-sans); color: var(--color-ink); }
.mt-loop p { margin: 0; font: var(--font-weight-regular) 11.5px/1.55 var(--font-sans); color: var(--color-ink-muted); }
.mt-loop-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
.mt-loop-tags span { font: var(--font-weight-medium) 9px/1 var(--font-mono); letter-spacing: .02em; color: var(--color-matt); border: 1px solid color-mix(in srgb, var(--color-matt) 30%, transparent); background: color-mix(in srgb, var(--color-matt) 7%, transparent); padding: 4px 6px; border-radius: 6px; }
.mt-guide { display: flex; flex-direction: column; gap: 14px; }
.mt-group { display: flex; flex-direction: column; gap: 9px; --tone: var(--color-plan); }
.mt-group[data-kind="engineering"] { --tone: var(--color-matt); }
.mt-group-head { display: flex; align-items: center; gap: 8px; padding: 2px 2px 0; }
.mt-group-name { font: var(--font-weight-semibold) 9px/1.2 var(--font-mono); letter-spacing: .15em; color: var(--tone); text-transform: uppercase; white-space: nowrap; }
.mt-group-note { font: var(--font-weight-regular) 11px/1.3 var(--font-sans); color: var(--color-ink-faint); white-space: nowrap; }
.mt-group-line { height: 1px; flex: 1; background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 30%, transparent), transparent); }
.mt-anytime { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 1px; }
.mt-anytime-label { font: var(--font-weight-semibold) 9px/1 var(--font-mono); letter-spacing: .14em; color: var(--color-ink-faint); margin-right: 2px; }
.mt-chips { display: flex; flex-wrap: wrap; gap: 6px; color: var(--color-ink-muted); }
.mt-chip { display: inline-flex; align-items: center; width: fit-content; padding: 5px 8px; border-radius: 6px; border: 1px solid color-mix(in srgb, currentColor 23%, transparent); background: color-mix(in srgb, currentColor 9%, transparent); color: inherit; font: var(--font-weight-medium) var(--text-2xs)/1 var(--font-mono); letter-spacing: 0.01em; white-space: nowrap; }
.mb-card { --tone: var(--color-plan); position: relative; padding: 13px 14px 12px 16px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-panel-raised); display: flex; flex-direction: column; gap: 7px; overflow: hidden; }
.mb-card::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--tone); opacity: .85; }
.mb-card[data-kind="engineering"] { --tone: var(--color-matt); }
.mb-when { display: flex; align-items: baseline; gap: 8px; }
.mb-tag { flex: none; font: var(--font-weight-semibold) 8px/1.4 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--color-ink-faint); }
.mb-when p { margin: 0; font: var(--font-weight-medium) 13px/1.4 var(--font-sans); color: var(--color-ink); overflow-wrap: anywhere; }
.mb-do { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 6px; }
.mb-caret { color: var(--color-ink-faint); font: var(--font-weight-regular) 12px/1.4 var(--font-mono); }
.mb-do code { font: var(--font-weight-semibold) 14px/1.4 var(--font-mono); color: var(--tone); overflow-wrap: anywhere; }
.mb-returns { margin-left: 2px; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.mb-join { display: flex; align-items: center; gap: 7px; padding-top: 8px; border-top: 1px solid var(--color-border); font-family: var(--font-mono); }
.mb-join > span { font: var(--font-weight-semibold) 8px/1 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--color-ink-faint); }
.mb-join b { font: var(--font-weight-medium) var(--text-2xs)/1.3 var(--font-mono); color: var(--tone); }
@media (max-width: 420px) {
  .mt-shell { padding: 16px 12px 22px; }
  .ms-card { padding: 10px 12px 11px; }
}
@media (max-width: 420px) {
  .ps-shell { padding: 16px 12px 22px; }
  .ps-card { padding: 10px 12px 11px; }
}
@media (max-width: 420px) {
  .addy-shell { padding: 13px 10px 18px; }
  .addy-stage { grid-template-columns: 28px minmax(0, 1fr); column-gap: 8px; }
  .addy-stage:not(:last-child)::before { left: 13px; }
  .addy-stage-head { padding: 11px 12px; }
  .addy-stage-detail { margin: 0 10px 10px; padding: 10px; }
  .addy-attention { padding: 10px; gap: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .addy-summary, .addy-stage-card, .addy-stage-head { transition: none; }
}

.dsh-superpowers-deck {
  --color-sp: #a371f7; --color-plan: #a499c4; --color-build: #7cb2a6; --color-review: #c395a9; --color-success: #85ad92;
  --color-ink: #e8edf3; --color-ink-muted: #99a3b0; --color-ink-faint: #6c7684;
  --color-panel: #111419; --color-panel-raised: #161a21; --color-ground: #0a0c10;
  --color-border: #242b35; --color-border-strong: #323b48;
  --radius-full: 999px; --radius-md: 12px; --radius-sm: 8px;
  --font-sans: var(--dsw-font-family, "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif);
  --font-mono: ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  --font-weight-regular: 400; --font-weight-medium: 500; --font-weight-semibold: 600; --font-weight-bold: 700;
  --tracking-wide: .08em; --tracking-wider: .12em;
  --text-2xs: 10px; --text-xs: 11px; --text-sm: 12px;
  height: 100%; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  background: var(--color-ground); color: var(--color-ink); font-family: var(--font-sans); font-size: 12px; line-height: 1.5; text-align: left; -webkit-font-smoothing: antialiased;
}
.dsh-superpowers-deck *, .dsh-superpowers-deck *::before, .dsh-superpowers-deck *::after { box-sizing: border-box; }
.dsh-superpowers-deck button { font-family: inherit; }
.dsh-superpowers-deck button:focus-visible { outline: 2px solid var(--color-sp); outline-offset: 2px; }
.sp-shell { width: 100%; max-width: 460px; min-height: 100%; margin: 0 auto; padding: 20px 20px 16px; display: flex; flex-direction: column; gap: 14px; }
.sp-head { display: flex; align-items: flex-start; gap: 11px; }
.sp-brand { width: 38px; height: 38px; flex: none; border-radius: 11px; display: grid; place-items: center; background: linear-gradient(145deg, color-mix(in srgb, var(--color-sp) 86%, #fff), color-mix(in srgb, var(--color-sp) 58%, var(--color-panel))); border: 1px solid color-mix(in srgb, var(--color-sp) 58%, var(--color-border)); color: #170F26; font: var(--font-weight-bold) 13px/1 var(--font-sans); letter-spacing: .01em; box-shadow: inset 0 1px 0 rgba(255,255,255,.22); }
.sp-identity { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.sp-eyebrow { font: var(--font-weight-semibold) 9px/1.2 var(--font-mono); letter-spacing: .19em; text-transform: uppercase; color: var(--color-sp); }
.sp-title-main { margin: 0; font: var(--font-weight-semibold) 20px/1.1 var(--font-sans); letter-spacing: -.015em; color: var(--color-ink); }
.sp-close { appearance: none; background: transparent; border: 0; color: var(--color-ink-faint); width: 24px; height: 24px; margin: -2px -4px 0 0; padding: 0; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 6px; }
.sp-close:hover { color: var(--color-ink); }
.sp-subtitle { margin: 0; color: var(--color-ink-muted); font: var(--font-weight-regular) 12px/1.5 var(--font-sans); }
.sp-tabs { display: flex; align-items: center; gap: 24px; width: 100%; border-bottom: 1px solid var(--color-border); }
.sp-tab { appearance: none; border: 0; background: transparent; padding: 0 0 11px; position: relative; color: var(--color-ink-muted); font: var(--font-weight-medium) var(--text-sm)/1 var(--font-sans); cursor: pointer; }
.sp-tab::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--color-sp); opacity: 0; }
.sp-tabs[data-active="route"] .sp-tab-route, .sp-tabs[data-active="skills"] .sp-tab-skills, .sp-tabs[data-active="history"] .sp-tab-history { color: var(--color-ink); }
.sp-tabs[data-active="route"] .sp-tab-route::after, .sp-tabs[data-active="skills"] .sp-tab-skills::after, .sp-tabs[data-active="history"] .sp-tab-history::after { opacity: 1; }
.sp-body { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.sp-loading { padding: 36px 12px; text-align: center; color: #8b96a5; font-size: 11px; }
.sp-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 28px 16px; border: 1px dashed #2a3340; border-radius: 12px; background: var(--color-panel); color: var(--color-ink-muted); font-size: 12px; text-align: center; }
.sp-empty p { margin: 0; }
.sp-retry { appearance: none; border: 1px solid #2f3947; background: var(--color-panel-raised); color: var(--color-ink); border-radius: 8px; padding: 6px 12px; font: 500 11px/1.4 var(--font-sans); cursor: pointer; }
.sp-retry:hover { border-color: #3a4656; }
.sp-inline-error { padding: 8px 11px; border: 1px solid #5a3c33; border-radius: 8px; background: #241815; color: #d78072; font-size: 11px; line-height: 1.4; }
.sp-summary { position: relative; padding: 15px 16px 14px; border-radius: 16px; border: 1px solid color-mix(in srgb, var(--color-sp) 27%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, var(--color-sp) 8%, var(--color-panel-raised)) 0%, var(--color-panel) 56%, var(--color-panel) 100%); display: flex; flex-direction: column; gap: 9px; overflow: hidden; }
.sp-summary::after { content: ""; position: absolute; right: -32px; top: -44px; width: 120px; height: 120px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--color-sp) 14%, transparent), transparent 68%); pointer-events: none; }
.sp-summary > * { position: relative; z-index: 1; }
.sp-summary[data-state="complete"] { border-color: color-mix(in srgb, var(--color-success) 30%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, var(--color-success) 7%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.sp-summary[data-state="complete"]::after { background: radial-gradient(circle, color-mix(in srgb, var(--color-success) 13%, transparent), transparent 68%); }
.sp-summary[data-state="blocked"] { border-color: color-mix(in srgb, #d78072 34%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, #d78072 8%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.sp-summary[data-state="blocked"]::after { background: radial-gradient(circle, color-mix(in srgb, #d78072 13%, transparent), transparent 68%); }
.sp-summary[data-state="stale"] { border-color: color-mix(in srgb, #c7aa70 34%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, #c7aa70 8%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.sp-summary[data-state="stale"]::after { background: radial-gradient(circle, color-mix(in srgb, #c7aa70 13%, transparent), transparent 68%); }
.sp-s-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.sp-kicker { font: var(--font-weight-semibold) 9px/1.25 var(--font-mono); letter-spacing: .12em; color: var(--color-sp); text-transform: uppercase; }
.sp-badge { font: var(--font-weight-semibold) 9px/1 var(--font-mono); letter-spacing: .08em; padding: 4px 7px; border-radius: var(--radius-full); color: var(--color-sp); border: 1px solid color-mix(in srgb, var(--color-sp) 38%, transparent); background: color-mix(in srgb, var(--color-sp) 9%, transparent); white-space: nowrap; }
.sp-summary[data-state="complete"] .sp-badge { color: var(--color-success); border-color: color-mix(in srgb, var(--color-success) 40%, transparent); background: color-mix(in srgb, var(--color-success) 9%, transparent); }
.sp-summary[data-state="blocked"] .sp-badge { color: #d78072; border-color: color-mix(in srgb, #d78072 40%, transparent); background: color-mix(in srgb, #d78072 9%, transparent); }
.sp-summary[data-state="stale"] .sp-badge { color: #c7aa70; border-color: color-mix(in srgb, #c7aa70 40%, transparent); background: color-mix(in srgb, #c7aa70 9%, transparent); }
.sp-heading { margin: 0; font: var(--font-weight-semibold) 19px/1.25 var(--font-sans); letter-spacing: -.012em; color: var(--color-ink); }
.sp-heading-sm { margin: 0; font: var(--font-weight-semibold) 16px/1.3 var(--font-sans); letter-spacing: -.01em; color: var(--color-ink); }
.sp-detail { margin: 0; max-width: 372px; font: var(--font-weight-regular) 12px/1.55 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.sp-progress { display: flex; gap: 5px; margin-top: 3px; }
.sp-progress span { height: 4px; flex: 1; border-radius: var(--radius-full); background: var(--color-border); }
.sp-progress .is-done { background: var(--seg); }
.sp-progress .is-active { background: linear-gradient(90deg, var(--seg) 0 58%, var(--color-border) 58% 100%); }
.sp-progress .is-next { background: color-mix(in srgb, var(--seg) 28%, var(--color-ground)); }
.sp-progress .is-blocked { background: #d78072; }
.sp-progress .is-stale { background: #c7aa70; }
.sp-s-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 1px; }
.sp-signal { --sig: var(--color-sp); display: inline-flex; align-items: center; gap: 6px; font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .055em; color: var(--sig); text-transform: uppercase; }
.sp-signal i { width: 5px; height: 5px; border-radius: 50%; background: var(--sig); box-shadow: 0 0 0 3px color-mix(in srgb, var(--sig) 14%, transparent); }
.sp-signal[data-kind="ready"] { --sig: var(--color-sp); }
.sp-signal[data-kind="run"] { --sig: var(--color-build); }
.sp-signal[data-kind="done"] { --sig: var(--color-success); }
.sp-signal[data-kind="blocked"] { --sig: #d78072; }
.sp-signal[data-kind="stale"] { --sig: #c7aa70; }
.sp-count { font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .055em; color: var(--color-ink-faint); }
.sp-route { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.sp-step { display: grid; grid-template-columns: 26px minmax(0, 1fr); column-gap: 10px; position: relative; }
.sp-step:not(:last-child)::before { content: ""; position: absolute; left: 12px; top: 30px; bottom: -2px; width: 1px; background: var(--color-border); }
.sp-rail { display: flex; justify-content: center; padding-top: 12px; }
.sp-mark { width: 24px; height: 24px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--color-panel-raised); border: 1px solid var(--color-border-strong); color: var(--color-ink-faint); position: relative; z-index: 1; }
.sp-num { font: var(--font-weight-semibold) 9px/1 var(--font-mono); }
.sp-check { display: none; width: 12px; height: 12px; }
.sp-step[data-state="done"] .sp-mark, .sp-step[data-state="skipped"] .sp-mark { background: color-mix(in srgb, var(--color-success) 16%, var(--color-panel)); border-color: color-mix(in srgb, var(--color-success) 44%, var(--color-border)); color: var(--color-success); }
.sp-step[data-state="done"] .sp-check { display: block; }
.sp-step[data-state="done"] .sp-num, .sp-step[data-state="skipped"] .sp-num { display: none; }
.sp-step[data-state="active"] .sp-mark { border-color: color-mix(in srgb, var(--color-sp) 52%, var(--color-border)); color: var(--color-sp); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-sp) 14%, transparent); }
.sp-step[data-state="blocked"] .sp-mark { border-color: color-mix(in srgb, #d78072 52%, var(--color-border)); color: #d78072; }
.sp-step[data-state="stale"] .sp-mark { border-color: color-mix(in srgb, #c7aa70 52%, var(--color-border)); color: #c7aa70; }
.sp-step[data-state="ready"] .sp-mark { border-color: color-mix(in srgb, var(--color-sp) 44%, var(--color-border)); color: var(--color-sp); }
.sp-card { padding: 11px 13px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-panel-raised); display: flex; flex-direction: column; gap: 5px; margin: 6px 0; }
.sp-step[data-state="active"] .sp-card { border-color: color-mix(in srgb, var(--color-sp) 34%, var(--color-border)); }
.sp-step[data-state="blocked"] .sp-card { border-color: color-mix(in srgb, #d78072 40%, var(--color-border)); background: color-mix(in srgb, #d78072 5%, var(--color-panel-raised)); }
.sp-step[data-state="stale"] .sp-card { border-color: color-mix(in srgb, #c7aa70 40%, var(--color-border)); background: color-mix(in srgb, #c7aa70 5%, var(--color-panel-raised)); }
.sp-step[data-tone="ship"][data-state="blocked"] .sp-card::before { content: ""; display: block; height: 3px; margin: -11px -13px 8px; border-radius: var(--radius-md) var(--radius-md) 0 0; background: #d78072; }
.sp-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.sp-label { font: var(--font-weight-semibold) 8px/1.4 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--color-ink-faint); }
.sp-state { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.sp-attempt { font: var(--font-weight-semibold) 8px/1.2 var(--font-mono); letter-spacing: .06em; padding: 2px 5px; border-radius: 4px; color: #c7aa70; border: 1px solid color-mix(in srgb, #c7aa70 34%, transparent); }
.sp-status { font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .05em; color: var(--color-ink-faint); text-transform: uppercase; }
.sp-step[data-state="done"] .sp-status { color: var(--color-success); }
.sp-step[data-state="active"] .sp-status { color: var(--color-sp); }
.sp-step[data-state="ready"] .sp-status { color: var(--color-sp); }
.sp-step[data-state="blocked"] .sp-status { color: #d78072; }
.sp-step[data-state="stale"] .sp-status { color: #c7aa70; }
.sp-title { margin: 0; font: var(--font-weight-semibold) 13px/1.35 var(--font-sans); color: var(--color-ink); }
.sp-meta { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.sp-more { display: flex; flex-direction: column; gap: 8px; margin-top: 5px; padding-top: 9px; border-top: 1px solid var(--color-border); }
.sp-detail-line { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.sp-done { display: flex; flex-direction: column; gap: 3px; }
.sp-done-label, .sp-skills-label { font: var(--font-weight-semibold) 8px/1.4 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--color-ink-faint); }
.sp-done p { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink); overflow-wrap: anywhere; }
.sp-skills { display: flex; flex-direction: column; gap: 4px; }
.sp-skill { font: 500 10px/1.4 var(--font-mono); color: var(--color-sp); overflow-wrap: anywhere; }
.sp-skill + .sp-skill::before { content: "·"; margin-right: 5px; color: var(--color-ink-faint); }
.sp-footer { display: flex; align-items: flex-start; gap: 6px; padding-top: 10px; border-top: 1px solid var(--color-border); color: var(--color-ink-faint); font: var(--font-weight-regular) 10px/1.5 var(--font-sans); }
.sp-info { flex: none; width: 12px; height: 12px; margin-top: 1px; border-radius: 50%; border: 1px solid var(--color-border-strong); display: grid; place-items: center; font: var(--font-weight-semibold) 8px/1 var(--font-mono); font-style: normal; }
.sp-library { display: flex; flex-direction: column; gap: 10px; }
.sp-library-note { margin: 0; font: var(--font-weight-medium) 9px/1.3 var(--font-mono); letter-spacing: .05em; color: var(--color-ink-faint); text-transform: uppercase; }
.sp-library-head { display: flex; flex-direction: column; gap: 6px; }
.sp-group { border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-panel-raised); padding: 11px 13px 12px; display: flex; flex-direction: column; gap: 8px; }
.sp-group-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.sp-group-name { font: var(--font-weight-semibold) 12px/1.3 var(--font-sans); color: var(--color-ink); }
.sp-group-count { font: var(--font-weight-semibold) 9px/1 var(--font-mono); padding: 2px 5px; border-radius: var(--radius-full); color: var(--color-sp); border: 1px solid color-mix(in srgb, var(--color-sp) 34%, transparent); }
.sp-group-note { flex-basis: 100%; font: var(--font-weight-regular) var(--text-xs)/1.4 var(--font-sans); color: var(--color-ink-faint); }
.sp-skill-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.sp-skill-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.sp-skill-name { font: var(--font-weight-regular) var(--text-sm)/1.4 var(--font-sans); color: var(--color-ink); overflow-wrap: anywhere; }
.sp-skill-tag { flex: none; font: var(--font-weight-semibold) 8px/1.2 var(--font-mono); letter-spacing: .07em; color: var(--color-ink-faint); }
.sp-skill-row[data-role="route"] .sp-skill-tag { color: var(--color-sp); }
.sp-receipts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.sp-receipt { --phase: var(--color-sp); padding: 11px 13px 12px; border: 1px solid var(--color-border); border-left: 3px solid var(--phase); border-radius: var(--radius-sm); background: var(--color-panel-raised); display: flex; flex-direction: column; gap: 5px; }
.sp-receipt.is-blocked { border-left-color: #d78072; }
.sp-receipt.is-stale { border-left-color: #c7aa70; }
.sp-receipt-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.sp-receipt-phase { font: var(--font-weight-semibold) 8px/1.4 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--phase); }
.sp-receipt-time { font: var(--font-weight-regular) 10px/1.4 var(--font-mono); color: var(--color-ink-faint); }
.sp-receipt-title-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.sp-receipt-title { margin: 0; font: var(--font-weight-semibold) 12px/1.35 var(--font-sans); color: var(--color-ink); }
.sp-receipt-tags { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.sp-receipt-state { font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .05em; color: var(--color-ink-faint); text-transform: uppercase; }
.sp-receipt-state.is-done { color: var(--color-success); }
.sp-receipt-state.is-running { color: var(--color-build); }
.sp-receipt-state.is-blocked { color: #d78072; }
.sp-receipt-note { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
@media (max-width: 420px) {
  .sp-shell { padding: 16px 12px 22px; }
  .sp-card { padding: 10px 12px 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .sp-summary, .sp-card { transition: none; }
}
.dsh-emil-deck {
  --color-em: #e3b341; --color-plan: #a499c4; --color-build: #7cb2a6; --color-review: #c395a9; --color-success: #85ad92;
  --color-ink: #e8edf3; --color-ink-muted: #99a3b0; --color-ink-faint: #6c7684;
  --color-panel: #111419; --color-panel-raised: #161a21; --color-ground: #0a0c10;
  --color-border: #242b35; --color-border-strong: #323b48;
  --radius-full: 999px; --radius-md: 12px; --radius-sm: 8px;
  --font-sans: var(--dsw-font-family, "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif);
  --font-mono: ui-monospace, "SFMono-Regular", "Geist Mono", Menlo, monospace;
  --font-weight-regular: 400; --font-weight-medium: 500; --font-weight-semibold: 600; --font-weight-bold: 700;
  --tracking-wide: .08em; --tracking-wider: .12em;
  --text-2xs: 10px; --text-xs: 11px; --text-sm: 12px;
  height: 100%; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  background: var(--color-ground); color: var(--color-ink); font-family: var(--font-sans); font-size: 12px; line-height: 1.5; text-align: left; -webkit-font-smoothing: antialiased;
}
.dsh-emil-deck *, .dsh-emil-deck *::before, .dsh-emil-deck *::after { box-sizing: border-box; }
.dsh-emil-deck button { font-family: inherit; }
.dsh-emil-deck button:focus-visible { outline: 2px solid var(--color-em); outline-offset: 2px; }
.em-shell { width: 100%; max-width: 460px; min-height: 100%; margin: 0 auto; padding: 20px 20px 16px; display: flex; flex-direction: column; gap: 14px; }
.em-head { display: flex; align-items: flex-start; gap: 11px; }
.em-brand { width: 38px; height: 38px; flex: none; border-radius: 11px; display: grid; place-items: center; background: linear-gradient(145deg, color-mix(in srgb, var(--color-em) 86%, #fff), color-mix(in srgb, var(--color-em) 58%, var(--color-panel))); border: 1px solid color-mix(in srgb, var(--color-em) 58%, var(--color-border)); color: #170F26; font: var(--font-weight-bold) 13px/1 var(--font-sans); letter-spacing: .01em; box-shadow: inset 0 1px 0 rgba(255,255,255,.22); }
.em-identity { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.em-eyebrow { font: var(--font-weight-semibold) 9px/1.2 var(--font-mono); letter-spacing: .19em; text-transform: uppercase; color: var(--color-em); }
.em-title-main { margin: 0; font: var(--font-weight-semibold) 20px/1.1 var(--font-sans); letter-spacing: -.015em; color: var(--color-ink); }
.em-close { appearance: none; background: transparent; border: 0; color: var(--color-ink-faint); width: 24px; height: 24px; margin: -2px -4px 0 0; padding: 0; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 6px; }
.em-close:hover { color: var(--color-ink); }
.em-subtitle { margin: 0; color: var(--color-ink-muted); font: var(--font-weight-regular) 12px/1.5 var(--font-sans); }
.em-tabs { display: flex; align-items: center; gap: 24px; width: 100%; border-bottom: 1px solid var(--color-border); }
.em-tab { appearance: none; border: 0; background: transparent; padding: 0 0 11px; position: relative; color: var(--color-ink-muted); font: var(--font-weight-medium) var(--text-sm)/1 var(--font-sans); cursor: pointer; }
.em-tab::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--color-em); opacity: 0; }
.em-tabs[data-active="route"] .em-tab-route, .em-tabs[data-active="skills"] .em-tab-skills, .em-tabs[data-active="history"] .em-tab-history { color: var(--color-ink); }
.em-tabs[data-active="route"] .em-tab-route::after, .em-tabs[data-active="skills"] .em-tab-skills::after, .em-tabs[data-active="history"] .em-tab-history::after { opacity: 1; }
.em-body { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.em-loading { padding: 36px 12px; text-align: center; color: #8b96a5; font-size: 11px; }
.em-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 28px 16px; border: 1px dashed #2a3340; border-radius: 12px; background: var(--color-panel); color: var(--color-ink-muted); font-size: 12px; text-align: center; }
.em-empty p { margin: 0; }
.em-retry { appearance: none; border: 1px solid #2f3947; background: var(--color-panel-raised); color: var(--color-ink); border-radius: 8px; padding: 6px 12px; font: 500 11px/1.4 var(--font-sans); cursor: pointer; }
.em-retry:hover { border-color: #3a4656; }
.em-inline-error { padding: 8px 11px; border: 1px solid #5a3c33; border-radius: 8px; background: #241815; color: #d78072; font-size: 11px; line-height: 1.4; }
.em-summary { position: relative; padding: 15px 16px 14px; border-radius: 16px; border: 1px solid color-mix(in srgb, var(--color-em) 27%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, var(--color-em) 8%, var(--color-panel-raised)) 0%, var(--color-panel) 56%, var(--color-panel) 100%); display: flex; flex-direction: column; gap: 9px; overflow: hidden; }
.em-summary::after { content: ""; position: absolute; right: -32px; top: -44px; width: 120px; height: 120px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--color-em) 14%, transparent), transparent 68%); pointer-events: none; }
.em-summary > * { position: relative; z-index: 1; }
.em-summary[data-state="complete"] { border-color: color-mix(in srgb, var(--color-success) 30%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, var(--color-success) 7%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.em-summary[data-state="complete"]::after { background: radial-gradient(circle, color-mix(in srgb, var(--color-success) 13%, transparent), transparent 68%); }
.em-summary[data-state="blocked"] { border-color: color-mix(in srgb, #d78072 34%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, #d78072 8%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.em-summary[data-state="blocked"]::after { background: radial-gradient(circle, color-mix(in srgb, #d78072 13%, transparent), transparent 68%); }
.em-summary[data-state="stale"] { border-color: color-mix(in srgb, #c7aa70 34%, var(--color-border)); background: linear-gradient(160deg, color-mix(in srgb, #c7aa70 8%, var(--color-panel-raised)) 0%, var(--color-panel) 58%, var(--color-panel) 100%); }
.em-summary[data-state="stale"]::after { background: radial-gradient(circle, color-mix(in srgb, #c7aa70 13%, transparent), transparent 68%); }
.em-s-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.em-kicker { font: var(--font-weight-semibold) 9px/1.25 var(--font-mono); letter-spacing: .12em; color: var(--color-em); text-transform: uppercase; }
.em-badge { font: var(--font-weight-semibold) 9px/1 var(--font-mono); letter-spacing: .08em; padding: 4px 7px; border-radius: var(--radius-full); color: var(--color-em); border: 1px solid color-mix(in srgb, var(--color-em) 38%, transparent); background: color-mix(in srgb, var(--color-em) 9%, transparent); white-space: nowrap; }
.em-summary[data-state="complete"] .em-badge { color: var(--color-success); border-color: color-mix(in srgb, var(--color-success) 40%, transparent); background: color-mix(in srgb, var(--color-success) 9%, transparent); }
.em-summary[data-state="blocked"] .em-badge { color: #d78072; border-color: color-mix(in srgb, #d78072 40%, transparent); background: color-mix(in srgb, #d78072 9%, transparent); }
.em-summary[data-state="stale"] .em-badge { color: #c7aa70; border-color: color-mix(in srgb, #c7aa70 40%, transparent); background: color-mix(in srgb, #c7aa70 9%, transparent); }
.em-heading { margin: 0; font: var(--font-weight-semibold) 19px/1.25 var(--font-sans); letter-spacing: -.012em; color: var(--color-ink); }
.em-heading-sm { margin: 0; font: var(--font-weight-semibold) 16px/1.3 var(--font-sans); letter-spacing: -.01em; color: var(--color-ink); }
.em-detail { margin: 0; max-width: 372px; font: var(--font-weight-regular) 12px/1.55 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.em-progress { display: flex; gap: 5px; margin-top: 3px; }
.em-progress span { height: 4px; flex: 1; border-radius: var(--radius-full); background: var(--color-border); }
.em-progress .is-done { background: var(--seg); }
.em-progress .is-active { background: linear-gradient(90deg, var(--seg) 0 58%, var(--color-border) 58% 100%); }
.em-progress .is-next { background: color-mix(in srgb, var(--seg) 28%, var(--color-ground)); }
.em-progress .is-blocked { background: #d78072; }
.em-progress .is-stale { background: #c7aa70; }
.em-s-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 1px; }
.em-signal { --sig: var(--color-em); display: inline-flex; align-items: center; gap: 6px; font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .055em; color: var(--sig); text-transform: uppercase; }
.em-signal i { width: 5px; height: 5px; border-radius: 50%; background: var(--sig); box-shadow: 0 0 0 3px color-mix(in srgb, var(--sig) 14%, transparent); }
.em-signal[data-kind="ready"] { --sig: var(--color-em); }
.em-signal[data-kind="run"] { --sig: var(--color-build); }
.em-signal[data-kind="done"] { --sig: var(--color-success); }
.em-signal[data-kind="blocked"] { --sig: #d78072; }
.em-signal[data-kind="stale"] { --sig: #c7aa70; }
.em-count { font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .055em; color: var(--color-ink-faint); }
.em-route { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.em-step { display: grid; grid-template-columns: 26px minmax(0, 1fr); column-gap: 10px; position: relative; }
.em-step:not(:last-child)::before { content: ""; position: absolute; left: 12px; top: 30px; bottom: -2px; width: 1px; background: var(--color-border); }
.em-rail { display: flex; justify-content: center; padding-top: 12px; }
.em-mark { width: 24px; height: 24px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--color-panel-raised); border: 1px solid var(--color-border-strong); color: var(--color-ink-faint); position: relative; z-index: 1; }
.em-num { font: var(--font-weight-semibold) 9px/1 var(--font-mono); }
.em-check { display: none; width: 12px; height: 12px; }
.em-step[data-state="done"] .em-mark, .em-step[data-state="skipped"] .em-mark { background: color-mix(in srgb, var(--color-success) 16%, var(--color-panel)); border-color: color-mix(in srgb, var(--color-success) 44%, var(--color-border)); color: var(--color-success); }
.em-step[data-state="done"] .em-check { display: block; }
.em-step[data-state="done"] .em-num, .em-step[data-state="skipped"] .em-num { display: none; }
.em-step[data-state="active"] .em-mark { border-color: color-mix(in srgb, var(--color-em) 52%, var(--color-border)); color: var(--color-em); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-em) 14%, transparent); }
.em-step[data-state="blocked"] .em-mark { border-color: color-mix(in srgb, #d78072 52%, var(--color-border)); color: #d78072; }
.em-step[data-state="stale"] .em-mark { border-color: color-mix(in srgb, #c7aa70 52%, var(--color-border)); color: #c7aa70; }
.em-step[data-state="ready"] .em-mark { border-color: color-mix(in srgb, var(--color-em) 44%, var(--color-border)); color: var(--color-em); }
.em-card { padding: 11px 13px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-panel-raised); display: flex; flex-direction: column; gap: 5px; margin: 6px 0; }
.em-step[data-state="active"] .em-card { border-color: color-mix(in srgb, var(--color-em) 34%, var(--color-border)); }
.em-step[data-state="blocked"] .em-card { border-color: color-mix(in srgb, #d78072 40%, var(--color-border)); background: color-mix(in srgb, #d78072 5%, var(--color-panel-raised)); }
.em-step[data-state="stale"] .em-card { border-color: color-mix(in srgb, #c7aa70 40%, var(--color-border)); background: color-mix(in srgb, #c7aa70 5%, var(--color-panel-raised)); }
.em-step[data-tone="ship"][data-state="blocked"] .em-card::before { content: ""; display: block; height: 3px; margin: -11px -13px 8px; border-radius: var(--radius-md) var(--radius-md) 0 0; background: #d78072; }
.em-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.em-label { font: var(--font-weight-semibold) 8px/1.4 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--color-ink-faint); }
.em-state { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.em-attempt { font: var(--font-weight-semibold) 8px/1.2 var(--font-mono); letter-spacing: .06em; padding: 2px 5px; border-radius: 4px; color: #c7aa70; border: 1px solid color-mix(in srgb, #c7aa70 34%, transparent); }
.em-status { font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .05em; color: var(--color-ink-faint); text-transform: uppercase; }
.em-step[data-state="done"] .em-status { color: var(--color-success); }
.em-step[data-state="active"] .em-status { color: var(--color-em); }
.em-step[data-state="ready"] .em-status { color: var(--color-em); }
.em-step[data-state="blocked"] .em-status { color: #d78072; }
.em-step[data-state="stale"] .em-status { color: #c7aa70; }
.em-title { margin: 0; font: var(--font-weight-semibold) 13px/1.35 var(--font-sans); color: var(--color-ink); }
.em-meta { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.em-more { display: flex; flex-direction: column; gap: 8px; margin-top: 5px; padding-top: 9px; border-top: 1px solid var(--color-border); }
.em-detail-line { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
.em-done { display: flex; flex-direction: column; gap: 3px; }
.em-done-label, .em-skills-label { font: var(--font-weight-semibold) 8px/1.4 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--color-ink-faint); }
.em-done p { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink); overflow-wrap: anywhere; }
.em-skills { display: flex; flex-direction: column; gap: 4px; }
.em-skill { font: 500 10px/1.4 var(--font-mono); color: var(--color-em); overflow-wrap: anywhere; }
.em-skill + .em-skill::before { content: none; }
.em-footer { display: flex; align-items: flex-start; gap: 6px; padding-top: 10px; border-top: 1px solid var(--color-border); color: var(--color-ink-faint); font: var(--font-weight-regular) 10px/1.5 var(--font-sans); }
.em-info { flex: none; width: 12px; height: 12px; margin-top: 1px; border-radius: 50%; border: 1px solid var(--color-border-strong); display: grid; place-items: center; font: var(--font-weight-semibold) 8px/1 var(--font-mono); font-style: normal; }
.em-library { display: flex; flex-direction: column; gap: 10px; }
.em-library-note { margin: 0; font: var(--font-weight-medium) 9px/1.3 var(--font-mono); letter-spacing: .05em; color: var(--color-ink-faint); text-transform: uppercase; }
.em-library-head { display: flex; flex-direction: column; gap: 6px; }
.em-group { border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-panel-raised); padding: 11px 13px 12px; display: flex; flex-direction: column; gap: 8px; }
.em-group-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.em-group-name { font: var(--font-weight-semibold) 12px/1.3 var(--font-sans); color: var(--color-ink); }
.em-group-count { font: var(--font-weight-semibold) 9px/1 var(--font-mono); padding: 2px 5px; border-radius: var(--radius-full); color: var(--color-em); border: 1px solid color-mix(in srgb, var(--color-em) 34%, transparent); }
.em-group-note { flex-basis: 100%; font: var(--font-weight-regular) var(--text-xs)/1.4 var(--font-sans); color: var(--color-ink-faint); }
.em-skill-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.em-skill-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.em-skill-name { font: var(--font-weight-regular) var(--text-sm)/1.4 var(--font-sans); color: var(--color-ink); overflow-wrap: anywhere; }
.em-skill-tag { flex: none; font: var(--font-weight-semibold) 8px/1.2 var(--font-mono); letter-spacing: .07em; color: var(--color-ink-faint); }
.em-skill-row[data-role="route"] .em-skill-tag { color: var(--color-em); }
.em-receipts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.em-receipt { --phase: var(--color-em); padding: 11px 13px 12px; border: 1px solid var(--color-border); border-left: 3px solid var(--phase); border-radius: var(--radius-sm); background: var(--color-panel-raised); display: flex; flex-direction: column; gap: 5px; }
.em-receipt.is-blocked { border-left-color: #d78072; }
.em-receipt.is-stale { border-left-color: #c7aa70; }
.em-receipt-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.em-receipt-phase { font: var(--font-weight-semibold) 8px/1.4 var(--font-mono); letter-spacing: var(--tracking-wider); color: var(--phase); }
.em-receipt-time { font: var(--font-weight-regular) 10px/1.4 var(--font-mono); color: var(--color-ink-faint); }
.em-receipt-title-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.em-receipt-title { margin: 0; font: var(--font-weight-semibold) 12px/1.35 var(--font-sans); color: var(--color-ink); }
.em-receipt-tags { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.em-receipt-state { font: var(--font-weight-medium) 9px/1.2 var(--font-mono); letter-spacing: .05em; color: var(--color-ink-faint); text-transform: uppercase; }
.em-receipt-state.is-done { color: var(--color-success); }
.em-receipt-state.is-running { color: var(--color-build); }
.em-receipt-state.is-blocked { color: #d78072; }
.em-receipt-note { margin: 0; font: var(--font-weight-regular) var(--text-xs)/1.5 var(--font-sans); color: var(--color-ink-muted); overflow-wrap: anywhere; }
@media (max-width: 420px) {
  .em-shell { padding: 16px 12px 22px; }
  .em-card { padding: 10px 12px 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .em-summary, .em-card { transition: none; }
}
`;
      const stylesheets = { "styles.css": { text: () => CSS } };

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
        const addyTabsFor = (sessionId) => {
          const tabs = sidebarRight?.openTabs?.getSnapshot?.() ?? [];
          return tabs.filter((tab) => tab.sessionId === sessionId && tab.kind === ADDY_KIND);
        };
        const openAddyDeck = (sessionId) => {
          if (!sidebarRight || addyTabsFor(sessionId).length > 0) return;
          sidebarRight.openTabIn(sessionId, ADDY_KIND);
        };
        const closeAddyDeck = (sessionId) => {
          if (!sidebarRight) return;
          for (const tab of addyTabsFor(sessionId)) sidebarRight.closeIn(sessionId, tab.tabId);
        };
        const syncAddyDeck = (sessionId, wanted) => {
          if (!sidebarRight) return;
          if (wanted) openAddyDeck(sessionId);
          else closeAddyDeck(sessionId);
        };
        const pstackTabsFor = (sessionId) => {
          const tabs = sidebarRight?.openTabs?.getSnapshot?.() ?? [];
          return tabs.filter((tab) => tab.sessionId === sessionId && tab.kind === PSTACK_KIND);
        };
        const openPstackDeck = (sessionId) => {
          if (!sidebarRight || pstackTabsFor(sessionId).length > 0) return;
          sidebarRight.openTabIn(sessionId, PSTACK_KIND);
        };
        const closePstackDeck = (sessionId) => {
          if (!sidebarRight) return;
          for (const tab of pstackTabsFor(sessionId)) sidebarRight.closeIn(sessionId, tab.tabId);
        };
        const syncPstackDeck = (sessionId, wanted) => {
          if (!sidebarRight) return;
          if (wanted) openPstackDeck(sessionId);
          else closePstackDeck(sessionId);
        };
        const mattTabsFor = (sessionId) => {
          const tabs = sidebarRight?.openTabs?.getSnapshot?.() ?? [];
          return tabs.filter((tab) => tab.sessionId === sessionId && tab.kind === MATT_KIND);
        };
        const openMattDeck = (sessionId) => {
          if (!sidebarRight || mattTabsFor(sessionId).length > 0) return;
          sidebarRight.openTabIn(sessionId, MATT_KIND);
        };
        const closeMattDeck = (sessionId) => {
          if (!sidebarRight) return;
          for (const tab of mattTabsFor(sessionId)) sidebarRight.closeIn(sessionId, tab.tabId);
        };
        const syncMattDeck = (sessionId, wanted) => {
          if (!sidebarRight) return;
          if (wanted) openMattDeck(sessionId);
          else closeMattDeck(sessionId);
        };
        const superpowersTabsFor = (sessionId) => {
          const tabs = sidebarRight?.openTabs?.getSnapshot?.() ?? [];
          return tabs.filter((tab) => tab.sessionId === sessionId && tab.kind === SUPERPOWERS_KIND);
        };
        const openSuperpowersDeck = (sessionId) => {
          if (!sidebarRight || superpowersTabsFor(sessionId).length > 0) return;
          sidebarRight.openTabIn(sessionId, SUPERPOWERS_KIND);
        };
        const closeSuperpowersDeck = (sessionId) => {
          if (!sidebarRight) return;
          for (const tab of superpowersTabsFor(sessionId)) sidebarRight.closeIn(sessionId, tab.tabId);
        };
        const syncSuperpowersDeck = (sessionId, wanted) => {
          if (!sidebarRight) return;
          if (wanted) openSuperpowersDeck(sessionId);
          else closeSuperpowersDeck(sessionId);
        };
        const emilTabsFor = (sessionId) => {
          const tabs = sidebarRight?.openTabs?.getSnapshot?.() ?? [];
          return tabs.filter((tab) => tab.sessionId === sessionId && tab.kind === EMIL_KIND);
        };
        const openEmilDeck = (sessionId) => {
          if (!sidebarRight || emilTabsFor(sessionId).length > 0) return;
          sidebarRight.openTabIn(sessionId, EMIL_KIND);
        };
        const closeEmilDeck = (sessionId) => {
          if (!sidebarRight) return;
          for (const tab of emilTabsFor(sessionId)) sidebarRight.closeIn(sessionId, tab.tabId);
        };
        const syncEmilDeck = (sessionId, wanted) => {
          if (!sidebarRight) return;
          if (wanted) openEmilDeck(sessionId);
          else closeEmilDeck(sessionId);
        };
        const injectProps = (sessionId) => ({
          sessionId,
          readPathway: async () => {
            if (pathwayRemote === undefined) throw new Error("Pathway service is not ready yet.");
            const result = await pathwayRemote.status(sessionId);
            if (!result.ok) throw result.error;
            return result.value;
          },
          selectPathway: async (creators) => {
            if (pathwayRemote === undefined) throw new Error("Pathway service is not ready yet.");
            const result = await pathwayRemote.select(sessionId, creators);
            if (!result.ok) throw result.error;
            return result.value;
          },
          openAddyDeck: () => openAddyDeck(sessionId),
          closeDeck: () => closeAddyDeck(sessionId),
          syncAddyDeck: (wanted) => syncAddyDeck(sessionId, wanted),
          openPstackDeck: () => openPstackDeck(sessionId),
          closePstackDeck: () => closePstackDeck(sessionId),
          syncPstackDeck: (wanted) => syncPstackDeck(sessionId, wanted),
          openMattDeck: () => openMattDeck(sessionId),
          closeMattDeck: () => closeMattDeck(sessionId),
          syncMattDeck: (wanted) => syncMattDeck(sessionId, wanted),
          openSuperpowersDeck: () => openSuperpowersDeck(sessionId),
          closeSuperpowersDeck: () => closeSuperpowersDeck(sessionId),
          syncSuperpowersDeck: (wanted) => syncSuperpowersDeck(sessionId, wanted),
          openEmilDeck: () => openEmilDeck(sessionId),
          closeEmilDeck: () => closeEmilDeck(sessionId),
          syncEmilDeck: (wanted) => syncEmilDeck(sessionId, wanted)
        });
        ctx.inject(["sidebarRightTabs"], (scope) => {
          scope.effect(() => scope.sidebarRightTabs.register({
            id: ADDY_KIND,
            kind: ADDY_KIND,
            title: () => "Addy deck",
            guide: [{
              id: "open",
              order: 60,
              title: () => "Addy pathway deck",
              description: () => "Follow Addy Osmani's six-phase release pipeline: define, plan, build, verify, review, and ship."
            }]
          }), "dsh-pathway.addy-deck-tab");
        });
        ctx.inject(["sidebarRightTabs"], (scope) => {
          scope.effect(() => scope.sidebarRightTabs.register({
            id: PSTACK_KIND,
            kind: PSTACK_KIND,
            title: () => "PStack deck",
            guide: [{
              id: "open-pstack",
              order: 61,
              title: () => "PStack playbook deck",
              description: () => "Follow a PStack playbook: runbook steps, proof evidence, and the autopilot stack."
            }]
          }), "dsh-pathway.pstack-deck-tab");
        });
        ctx.inject(["sidebarRightTabs"], (scope) => {
          scope.effect(() => scope.sidebarRightTabs.register({
            id: MATT_KIND,
            kind: MATT_KIND,
            title: () => "Matt deck",
            guide: [{
              id: "open-matt",
              order: 62,
              title: () => "Matt Pocock skill chain deck",
              description: () => "Follow Matt Pocock's skill chain: a rich Main flow, a Field guide for branching in, and the loop that closes after shipping."
            }]
          }), "dsh-pathway.matt-deck-tab");
        });
        ctx.inject(["sidebarRightTabs"], (scope) => {
          scope.effect(() => scope.sidebarRightTabs.register({
            id: SUPERPOWERS_KIND,
            kind: SUPERPOWERS_KIND,
            title: () => "Superpowers deck",
            guide: [{
              id: "open-superpowers",
              order: 63,
              title: () => "Superpowers delivery deck",
              description: () => "Follow the Superpowers route: brainstorm, plan, isolate, test-drive, verify, review, and finish, with the full skill library beside it."
            }]
          }), "dsh-pathway.superpowers-deck-tab");
        });
        ctx.inject(["sidebarRightTabs"], (scope) => {
          scope.effect(() => scope.sidebarRightTabs.register({
            id: EMIL_KIND,
            kind: EMIL_KIND,
            title: () => "Emil deck",
            guide: [{
              id: "open-emil",
              order: 64,
              title: () => "Emil Kowalski design engineering deck",
              description: () => "Follow Emil Kowalski's craft route: research the interface, set direction, build, choreograph motion, stress it, and polish, with the full skill library beside it."
            }]
          }), "dsh-pathway.emil-deck-tab");
        });
        ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
          name: "conversation.input.dock",
          id: "dsh-pathway-deck",
          order: 40,
          inject: (sessionId) => injectProps(sessionId)
        }, PathwayDock));
        ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
          name: "sidebar.right.pane.tab",
          key: ADDY_KIND,
          inject: (sessionId) => injectProps(sessionId)
        }, AddyDeck));
        ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
          name: "sidebar.right.pane.tab",
          key: PSTACK_KIND,
          inject: (sessionId) => injectProps(sessionId)
        }, PStackDeck));
        ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
          name: "sidebar.right.pane.tab",
          key: MATT_KIND,
          inject: (sessionId) => injectProps(sessionId)
        }, MattDeck));
        ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
          name: "sidebar.right.pane.tab",
          key: SUPERPOWERS_KIND,
          inject: (sessionId) => injectProps(sessionId)
        }, SuperpowersDeck));
        ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
          name: "sidebar.right.pane.tab",
          key: EMIL_KIND,
          inject: (sessionId) => injectProps(sessionId)
        }, EmilDeck));
        ctx.slots.inject("conversation.input.left", () => ctx.slots.register({
          name: "conversation.input.left",
          id: "dsh-pathway-picker",
          order: 10,
          inject: (sessionId) => ({ sessionId })
        }, PathwayPickerButton));
        ctx.inject(["shortcuts"], (scope) => ctx.effect(() => scope.shortcuts.register({
          id: "dsh-pathway.open",
          label: () => "Pathway: choose or blend creator methods",
          aliases: ["pathway", "creator workflow", "blend skills"],
          defaults: {},
          regions: ["page", "editable", "terminal"],
          modals: [],
          resolve: ({ target, modal }) => {
            if (modal !== null || target === null) return { status: "pass" };
            const sessionId = target.closest("[data-conversation-session]")?.dataset.conversationSession;
            if (sessionId === undefined) return { status: "pass" };
            return {
              status: "handled",
              run: () => {
                window.dispatchEvent(new CustomEvent("dsh-pathway:open", { detail: { sessionId, toggle: true } }));
              }
            };
          }
        }), "dsh-pathway.shortcut"));
        return disposeRemote;
      }

      exports.apply = apply;
      exports.inject = inject;
      exports.stylesheets = stylesheets;
      exports.__model = { buildAddyDeck, parseAddyNote, getProgress, buildPstackDeck, buildMattDeck, buildSuperpowersDeck, buildEmilDeck };
      registeredStylesheets = module.exports.stylesheets;
      return module.exports;
    }
  });
})();

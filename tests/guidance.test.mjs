import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import {
  ACTIVE_CREATORS,
  CREATOR_IDS,
  buildPathway,
  buildPresetPersona,
  normalizeCreatorIds,
  renderPathwayPrompt
} from "../pathway-data.mjs";
import {
  SkipApprovalRequired,
  beginSkipRequest,
  checkpointStage,
  deriveBundle,
  emptySession,
  normalizeSession,
  readStore,
  recordBlockedAttempt,
  resolveSkip,
  selectBundle,
  switchNote,
  writeStore
} from "../pathway-guidance.mjs";

const root = new URL("..", import.meta.url).pathname;
const valid = new Set(CREATOR_IDS);
const at = (minute) => `2026-12-24T10:${String(minute).padStart(2, "0")}:00.000Z`;

function start(bundle = "addy", now = at(0)) {
  const session = selectBundle(emptySession(), bundle, { now, note: `Started ${bundle} at stage 1` });
  return { session, route: buildPathway([bundle]) };
}

test("one bundle per session: multi-select is rejected and every route belongs to one creator", () => {
  assert.deepEqual(normalizeCreatorIds(["matt"]), ["matt"]);
  assert.deepEqual(normalizeCreatorIds([]), []);
  assert.throws(() => normalizeCreatorIds(["matt", "emil"]), /one bundle at a time/);
  assert.throws(() => normalizeCreatorIds(["nobody"]), /unknown creator/);
  for (const creator of ACTIVE_CREATORS) {
    const route = buildPathway([creator.id]);
    assert.equal(route.id, creator.id);
    assert.equal(route.blend, false);
    assert.ok(route.stages.every((stage) => stage.owner === creator.id));
  }
  assert.match(buildPresetPersona("emil"), /one bundle at a time/);
  assert.doesNotMatch(buildPresetPersona("emil"), /blend/);
});

test("a stage starts, needs evidence to finish, then unlocks the next stage", () => {
  const { session, route } = start();
  assert.equal(deriveBundle(route, session.events).currentStage.key, "addy:define");
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  assert.equal(deriveBundle(route, running.events).currentStage.state, "running");
  assert.throws(() => checkpointStage(running, route, "addy:define", "done", "", { now: at(2) }), /requires a short note/);
  const done = checkpointStage(running, route, "addy:define", "done", "problem note + 3 user reports", { now: at(2) });
  const derived = deriveBundle(route, done.events);
  assert.equal(derived.stages[0].state, "done");
  assert.equal(derived.stages[0].note, "problem note + 3 user reports");
  assert.equal(derived.currentStage.key, "addy:plan");
  assert.equal(derived.currentStage.state, "pending");
  assert.equal(derived.counts.resolved, 1);
  assert.equal(derived.counts.total, route.stages.length);
  assert.equal(derived.status, "progress");
});

test("later stages cannot be recorded or started before the active stage is done", () => {
  const { session, route } = start();
  assert.throws(() => checkpointStage(session, route, "addy:build", "running", "", { now: at(1) }), /is locked until/);
  assert.throws(() => checkpointStage(session, route, "addy:build", "done", "skipped ahead", { now: at(1) }), /is locked until/);
  assert.throws(() => checkpointStage(session, route, "addy:define", "done", "never started", { now: at(1) }), /Start "Define the problem" first/);
});

test("switching bundles keeps each bundle's progress and resumes it when switched back", () => {
  const { session, route } = start("addy", at(0));
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  const done = checkpointStage(running, route, "addy:define", "done", "problem written", { now: at(2) });
  const emil = buildPathway(["emil"]);
  const switched = selectBundle(done, "emil", { now: at(3), note: "Switched Addy → Emil" });
  assert.equal(switched.active, "emil");
  assert.equal(deriveBundle(emil, switched.events).currentStage.key, "emil:research");
  const emilDone = checkpointStage(switched, emil, "emil:research", "running", "", { now: at(4) });
  const back = selectBundle(emilDone, "addy", { now: at(5), note: "Switched Emil → Addy" });
  const addyDerived = deriveBundle(route, back.events);
  assert.equal(addyDerived.currentStage.key, "addy:plan");
  assert.equal(addyDerived.stages[0].state, "done");
  assert.equal(deriveBundle(emil, back.events).currentStage.state, "running");
  assert.deepEqual(back.events.filter((event) => event.type === "switch").map((event) => [event.from, event.bundle]), [[null, "addy"], ["addy", "emil"], ["emil", "addy"]]);
  assert.match(switchNote("addy", "emil", addyDerived, deriveBundle(emil, emilDone.events), "Emil"), /resumed/);
});

test("skipping needs approval: requested, declined stays on stage, approved advances and is recorded", () => {
  const { session, route } = start("addy", at(0));
  assert.throws(() => checkpointStage(session, route, "addy:plan", "skipped", "quick fix", { now: at(1), approvedSkip: true }), /Only the active stage|is locked/);
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  assert.throws(() => checkpointStage(running, route, "addy:define", "skipped", "hotfix", { now: at(2) }), SkipApprovalRequired);
  const requested = beginSkipRequest(running, route, "addy:define", "one-line config fix", { now: at(3) });
  assert.equal(requested.pending.stage, "addy:define");
  assert.equal(requested.events.at(-1).type, "approval");
  assert.equal(requested.events.at(-1).outcome, "requested");
  const denied = resolveSkip(requested, route, "addy:define", false, { now: at(4) });
  assert.equal(denied.pending, null);
  assert.equal(denied.events.at(-1).outcome, "denied");
  assert.equal(deriveBundle(route, denied.events).currentStage.key, "addy:define");
  const again = beginSkipRequest(denied, route, "addy:define", "", { now: at(5) });
  assert.equal(again.pending.reason, "");
  const approved = resolveSkip(again, route, "addy:define", true, { now: at(6) });
  assert.equal(approved.pending, null);
  assert.deepEqual(approved.events.slice(-2).map((event) => [event.type, event.outcome ?? ""]), [["approval", "approved"], ["skip", ""]]);
  const derived = deriveBundle(route, approved.events);
  assert.equal(derived.stages[0].state, "skipped");
  assert.equal(derived.counts.resolved, 1);
  assert.equal(derived.currentStage.key, "addy:plan");
});

test("blocked attempts are linked to the active stage and do not advance it", () => {
  const { session, route } = start("addy", at(0));
  const running = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  const blocked = recordBlockedAttempt(running, route, "addy:define", { tool: "skill", targetStage: "addy:verify", targetTitle: "Prove it in a real browser", targetSkill: "addy-browser-testing-with-devtools" }, { now: at(2) });
  const event = blocked.events.at(-1);
  assert.equal(event.type, "blocked");
  assert.equal(event.stage, "addy:define");
  assert.equal(event.targetStage, "addy:verify");
  assert.match(event.note, /before "Define the problem" was finished/);
  const derived = deriveBundle(route, blocked.events);
  assert.equal(derived.currentStage.key, "addy:define");
  assert.equal(derived.stages.find((stage) => stage.key === "addy:define").blocked.targetSkill, "addy-browser-testing-with-devtools");
  const reloaded = normalizeSession(JSON.parse(JSON.stringify(blocked)), valid);
  assert.equal(deriveBundle(route, reloaded.events).stages[0].blocked.targetTitle, "Prove it in a real browser");
  assert.equal(reloaded.events.at(-1).tool, "skill");
});

test("repeated blocked attempts keep real evidence and the latest block in the prompt", () => {
  const { session, route } = start("addy", at(0));
  const running = checkpointStage(session, route, "addy:define", "running", "problem note + 3 user reports", { now: at(1) });
  const first = recordBlockedAttempt(running, route, "addy:define", { tool: "pathway", targetStage: "addy:plan", targetTitle: "Plan the work" }, { now: at(2) });
  const second = recordBlockedAttempt(first, route, "addy:define", { tool: "skill", targetStage: "addy:verify", targetTitle: "Prove it in a real browser", targetSkill: "addy-browser-testing-with-devtools" }, { now: at(3) });
  const derived = deriveBundle(route, second.events);
  assert.equal(derived.currentStage.key, "addy:define");
  assert.equal(derived.currentStage.state, "blocked");
  assert.equal(derived.currentStage.evidence, "problem note + 3 user reports");
  assert.equal(derived.currentStage.blocked.targetStage, "addy:verify");
  const prompt = renderPathwayPrompt({ route, history: second.events });
  assert.match(prompt, /Evidence so far: problem note \+ 3 user reports\./);
  assert.match(prompt, /Blocked attempt: Agent tried to start Prove it in a real browser/);
  assert.match(prompt, /before "Define the problem" was finished/);
});

test("prompt changes for active, pending approval, evidence, blocked and approved skip states", () => {
  const { session, route } = start("pstack", at(0));
  const active = renderPathwayPrompt({ route, history: session.events, pstack: { playbook: null } });
  assert.match(active, /Active stage: 1\. Figure it out \[pstack:figure\] \(ready\)\./);
  assert.match(active, /Evidence so far: none recorded\./);
  assert.doesNotMatch(active, /Pending approval:/);
  assert.match(active, /2\. Model and design \[pstack:design\] · .* · pending:/);
  const running = checkpointStage(session, route, "pstack:figure", "running", "repo trace shows native guard bypass", { now: at(1) });
  const evidencePrompt = renderPathwayPrompt({ route, history: running.events, pstack: { playbook: null } });
  assert.match(evidencePrompt, /Active stage: 1\. Figure it out \[pstack:figure\] \(in progress\)\./);
  assert.match(evidencePrompt, /Evidence so far: repo trace shows native guard bypass\./);
  const pending = beginSkipRequest(running, route, "pstack:figure", "skip to reproduce faster", { now: at(2) });
  const pendingPrompt = renderPathwayPrompt({ route, history: pending.events, pendingApproval: pending.pending, pstack: { playbook: null } });
  assert.match(pendingPrompt, /Pending approval: the user is deciding whether to skip 1\. Figure it out\. Wait for their decision; do not advance or start work on later stages\./);
  const denied = resolveSkip(pending, route, "pstack:figure", false, { now: at(3) });
  const deniedPrompt = renderPathwayPrompt({ route, history: denied.events, pendingApproval: denied.pending, pstack: { playbook: null } });
  assert.doesNotMatch(deniedPrompt, /Pending approval:/);
  assert.match(deniedPrompt, /Evidence so far: repo trace shows native guard bypass\./);
  const approved = resolveSkip(pending, route, "pstack:figure", true, { now: at(4) });
  const skipPrompt = renderPathwayPrompt({ route, history: approved.events, pendingApproval: approved.pending, pstack: { playbook: null } });
  assert.match(skipPrompt, /1\. Figure it out \[pstack:figure\] · Discover · skipped:/);
  assert.match(skipPrompt, /Active stage: 2\. Model and design \[pstack:design\] \(ready\)\./);
  assert.match(skipPrompt, /Evidence so far: none recorded\./);
  const blocked = recordBlockedAttempt(approved, route, "pstack:design", { tool: "skill", targetStage: "pstack:build", targetTitle: "Build with discipline", targetSkill: "pstack-principle-build-the-lever" }, { now: at(5) });
  const blockedPrompt = renderPathwayPrompt({ route, history: blocked.events, pstack: { playbook: null } });
  assert.match(blockedPrompt, /Active stage: 2\. Model and design \[pstack:design\] \(blocked\)\./);
  assert.match(blockedPrompt, /Blocked attempt: Agent tried to start Build with discipline \(pstack-principle-build-the-lever\) with skill/);
  assert.match(blockedPrompt, /3\. Plan verifiable units \[pstack:plan\] · Plan · pending:/);
});

test("reopening an upstream stage marks later done evidence stale until it is checked again", () => {
  const { session, route } = start("addy", at(0));
  const s1 = checkpointStage(session, route, "addy:define", "running", "", { now: at(1) });
  const d1 = checkpointStage(s1, route, "addy:define", "done", "problem note + 3 user reports", { now: at(2) });
  const s2 = checkpointStage(d1, route, "addy:plan", "running", "", { now: at(3) });
  const d2 = checkpointStage(s2, route, "addy:plan", "done", "spec.md approved · 4 slices planned", { now: at(4) });
  const reopened = checkpointStage(d2, route, "addy:define", "running", "", { now: at(5) });
  let derived = deriveBundle(route, reopened.events);
  assert.equal(derived.currentStage.key, "addy:define");
  assert.equal(derived.stages[1].stale, true);
  assert.equal(derived.status, "stale");
  const redone = checkpointStage(reopened, route, "addy:define", "done", "problem note revised after user interview", { now: at(6) });
  derived = deriveBundle(route, redone.events);
  assert.equal(derived.currentStage.key, "addy:plan");
  assert.equal(derived.currentStage.stale, true);
  assert.match(renderPathwayPrompt({ route, selected: ["addy"], history: redone.events }), /needs recheck/);
  const recheckStart = checkpointStage(redone, route, "addy:plan", "running", "", { now: at(7) });
  const recheckDone = checkpointStage(recheckStart, route, "addy:plan", "done", "spec.md re-approved against revised problem", { now: at(8) });
  derived = deriveBundle(route, recheckDone.events);
  assert.equal(derived.stages[1].stale, false);
  assert.equal(derived.counts.stale, 0);
  assert.equal(derived.stages[1].attempt, 2);
});

test("store keeps every bundle's history in one file and both bundles derive from it", () => {
  const dir = mkdtempSync(join(tmpdir(), "dsh-pathway-test-"));
  try {
    const file = join(dir, "state.json");
    const store = readStore(file, valid);
    const { session, route } = start("matt", at(0));
    const running = checkpointStage(session, route, "matt:grill", "running", "", { now: at(1) });
    const switched = selectBundle(running, "superpowers", { now: at(2), note: "Switched Matt → Superpowers" });
    store.sessions["session-1"] = switched;
    writeStore(file, store);
    const loaded = readStore(file, valid);
    const restored = normalizeSession(loaded.sessions["session-1"], valid);
    assert.equal(restored.active, "superpowers");
    assert.deepEqual(restored.events.map((event) => event.type), ["switch", "start", "switch"]);
    assert.equal(deriveBundle(buildPathway(["matt"]), restored.events).currentStage.state, "running");
    assert.equal(deriveBundle(buildPathway(["superpowers"]), restored.events).currentStage.key, "superpowers:brainstorm");
    const prompt = renderPathwayPrompt({ route: buildPathway(["superpowers"]), bundles: { superpowers: deriveBundle(buildPathway(["superpowers"]), restored.events) }, selected: ["superpowers"], source: "session" });
    assert.match(prompt, /Superpowers/);
    assert.match(prompt, /Brainstorm the design/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Pathway notes use its language while conversation and documents follow the user", () => {
  const route = buildPathway(["pstack"]);
  const prompt = renderPathwayPrompt({ route, history: [], pstack: { playbook: null } }, {
    preferences: { systemLanguage: "id", deckLanguage: "jp" },
    systemLanguage: "id",
    deckLanguage: "jp"
  });
  assert.match(prompt, /Pathway language: id/);
  assert.match(prompt, /agent-written Pathway notes/);
  assert.match(prompt, /explicit language instructions/);
  assert.match(prompt, /language used at the start of the chat/);
  assert.doesNotMatch(prompt, /Deck language: jp/);
  assert.match(prompt, /pstack:design/);
  assert.match(prompt, /pstack-principle-model-the-domain/);
  assert.match(prompt, /Preserve technical terms/);

  const automaticPrompt = renderPathwayPrompt({ route, history: [], pstack: { playbook: null } }, {
    preferences: { systemLanguage: "auto", deckLanguage: "auto" },
    systemLanguage: "auto",
    deckLanguage: "auto"
  });
  assert.match(automaticPrompt, /Pathway language: auto/);
  assert.match(automaticPrompt, /follow the user's language in the current work context/);
});

test("client mounts language remotes and injects the DSH locale service", async () => {
  const source = readFileSync(join(root, "dist", "client.js"), "utf8");
  let definition;
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load(value) { definition = value; } } } });
  const client = definition.factory(() => ({}));
  const remotes = [];
  await client.apply({
    remote: { $mount: async (remote) => { remotes.push(remote); return () => {}; } },
    slots: { inject() {}, register() {} },
    inject() {},
    effect() {}
  });

  assert.ok(client.inject.includes("locale"));
  assert.equal(
    remotes[0].descriptors.map((descriptor) => descriptor.method).filter((name) => name.includes("Language") || name === "syncDshLocale").join(","),
    "getLanguageState,setLanguagePreferences,syncDshLocale"
  );
});

test("language settings and dock sync preserve local choices", async () => {
  const source = readFileSync(join(root, "dist", "client.js"), "utf8");
  let definition;
  const pathwayChanges = [];
  vm.runInNewContext(source, {
    window: {
      __ModuleLoader__: { load(value) { definition = value; } },
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent(event) { if (event.type === "pathway-change") pathwayChanges.push(event.type); }
    },
    Event: class Event { constructor(type) { this.type = type; } },
    document: { visibilityState: "visible" },
    setInterval() { return 0; },
    clearInterval() {}
  });
  const state = [];
  let cursor = 0;
  let effects = [];
  let localeNotifications = 0;
  const localeListeners = new Set();
  const React = {
    Fragment: Symbol("Fragment"),
    createElement(type, props, ...children) { return { type, props: props ?? {}, children }; },
    useState(initial) {
      const index = cursor++;
      if (state[index] === undefined) state[index] = index === 0 && initial === null ? snapshot : typeof initial === "function" ? initial() : initial;
      return [state[index], (next) => { state[index] = typeof next === "function" ? next(state[index]) : next; }];
    },
    useEffect(effect) { effects.push(effect); },
    useRef(initial) { return { current: initial }; },
    useCallback(callback) { return callback; },
    useSyncExternalStore(subscribe, getSnapshot) {
      subscribe(() => { localeNotifications++; });
      return getSnapshot();
    }
  };
  const snapshot = {
    sessionId: "language-session",
    route: { id: "addy", stages: [] },
    bundles: {},
    history: [],
    language: {
      preferences: { systemLanguage: "auto", deckLanguage: "fr" },
      systemLanguage: "auto",
      deckLanguage: "fr"
    }
  };
  let globalLocaleWrites = 0;
  let activeLocale = "ja-JP";
  const locale = {
    getLocale: () => ({ active: activeLocale }),
    subscribe(listener) { localeListeners.add(listener); return () => localeListeners.delete(listener); },
    setLocale: () => { globalLocaleWrites++; }
  };
  const preferenceCalls = [];
  const syncCalls = [];
  const decks = new Map();
  const surfaces = new Map();
  const client = definition.factory((id) => id === "react" ? React : { createPortal(node) { return node; } });
  await client.apply({
    remote: { $mount: async () => () => {} },
    slots: {
      inject(_name, register) { register(); },
      register(entry, component) {
        if (entry.name === "sidebar.right.pane.tab") decks.set(entry.key, { entry, component });
        else surfaces.set(entry.name, { entry, component });
      }
    },
    inject(keys, register) {
      if (keys.length === 2 && keys[0] === "locale" && keys[1] === "remote.pathway") {
        register({ locale, remote: { pathway: { syncDshLocale: async () => ({ ok: true }) } } });
        return;
      }
      if (keys[0] === "remote.pathway") register({ remote: { pathway: {
        status: async () => ({ ok: true, value: snapshot }),
        getLanguageState: async () => ({ ok: true, value: snapshot.language }),
        setLanguagePreferences: async (preferences) => {
          preferenceCalls.push(preferences);
          return { ok: true, value: { preferences, systemLanguage: preferences.systemLanguage, deckLanguage: preferences.systemLanguage } };
        }
      } } });
      if (keys[0] === "locale") register({ locale });
    },
    effect() {}
  });
  assert.ok(surfaces.get("settings.section"), "Pathway language belongs in DSH Settings");
  const deck = decks.get("pathway-deck-addy");
  const props = {
    ...deck.entry.inject("language-session"),
    readPathway: async () => snapshot,
    setLanguagePreferences: async (preferences) => {
      preferenceCalls.push(preferences);
      return {
        preferences,
        systemLanguage: preferences.systemLanguage === "auto" ? "jp" : preferences.systemLanguage,
        deckLanguage: preferences.deckLanguage === "auto" ? "jp" : preferences.deckLanguage
      };
    },
    syncDshLocale: async (value) => {
      syncCalls.push(value);
      return { ...snapshot.language, systemLanguage: "jp", deckLanguage: "fr" };
    }
  };
  function renderTree(node) {
    if (Array.isArray(node)) return node.map(renderTree);
    if (!node || typeof node !== "object") return node;
    if (typeof node.type === "function") return renderTree(node.type(node.props));
    return { ...node, children: (node.children ?? []).map(renderTree) };
  }
  function render() {
    cursor = 0;
    effects = [];
    return renderTree(deck.component(props));
  }
  function findAll(node, predicate, results = []) {
    if (Array.isArray(node)) {
      for (const child of node) findAll(child, predicate, results);
      return results;
    }
    if (!node || typeof node !== "object") return results;
    if (predicate(node)) results.push(node);
    for (const child of node.children ?? []) findAll(child, predicate, results);
    return results;
  }

  const settings = surfaces.get("settings.section");
  state[0] = snapshot.language;
  cursor = 0;
  let settingsTree = renderTree(settings.component({}));
  const settingsSelect = findAll(settingsTree, (node) => node.type === "select");
  assert.equal(settingsSelect.length, 1);
  assert.equal(findAll(settingsSelect[0], (node) => node.type === "option").length, 9);
  await settingsSelect[0].props.onChange({ target: { value: "id" } });
  assert.equal(preferenceCalls.length, 1);
  assert.equal(preferenceCalls[0].systemLanguage, "id");
  assert.equal(preferenceCalls[0].deckLanguage, "auto");
  assert.deepEqual(pathwayChanges, ["pathway-change"]);
  state.length = 0;
  let tree = render();
  assert.deepEqual(syncCalls, []);
  tree = render();
  assert.equal(findAll(tree, (node) => node.props.role === "tab" && node.children.includes("言語設定")).length, 0);
  for (const [systemLanguage, skills, history, closeDeck, skillTitle, expandAll, flowLabel, lensLabel, openSignals, noSignals, skillTotal] of [
    ["en", "Skills", "History", "Close deck", "Skills in this bundle", "Expand all", "Flow", "Signals", "Open signals", "No signals yet. A blocked attempt or an approval request appears here as soon as it happens.", "total"],
    ["id", "Keahlian", "Riwayat", "Tutup deck", "Skill di bundle ini", "Luaskan semua", "Alur", "Sinyal", "Sinyal terbuka", "Belum ada sinyal. Upaya yang terblokir atau permintaan persetujuan akan muncul di sini.", "total"],
    ["jp", "スキル", "履歴", "デッキを閉じる", "この bundle の skill", "すべて展開", "フロー", "シグナル", "未解決のシグナル", "シグナルはまだありません。ブロックされた試行や承認リクエストは、発生するとここに表示されます。", "合計"],
    ["kr", "스킬", "기록", "덱 닫기", "이 bundle의 skill", "모두 펼치기", "흐름", "신호", "열린 신호", "아직 신호가 없습니다. 차단된 시도나 승인 요청이 발생하면 여기에 표시됩니다.", "전체"],
    ["cn", "技能", "历史", "关闭 deck", "此 bundle 中的 skill", "全部展开", "流程", "信号", "待处理信号", "暂无信号。发生被阻止的尝试或审批请求后，会显示在这里。", "总计"],
    ["ru", "Навыки", "История", "Закрыть deck", "Навыки в этом bundle", "Развернуть все", "Поток", "Сигналы", "Открытые сигналы", "Сигналов пока нет. Заблокированная попытка или запрос на одобрение появится здесь.", "всего"],
    ["es", "Habilidades", "Historial", "Cerrar el deck", "Skills de este bundle", "Expandir todo", "Flujo", "Señales", "Señales abiertas", "Todavía no hay señales. Aquí aparecerá un intento bloqueado o una solicitud de aprobación.", "en total"],
    ["fr", "Compétences", "Historique", "Fermer le deck", "Skills de ce bundle", "Tout développer", "Flux", "Signaux", "Signaux ouverts", "Aucun signal pour le moment. Une tentative bloquée ou une demande d’approbation apparaîtra ici.", "au total"]
  ]) {
    snapshot.language.preferences.systemLanguage = systemLanguage;
    tree = render();
    assert.equal(findAll(tree, (node) => node.props.role === "tab" && node.children.includes(skills)).length, 1);
    assert.equal(findAll(tree, (node) => node.props.role === "tab" && node.children.includes(history)).length, 1);
    assert.equal(findAll(tree, (node) => node.props.role === "tab" && node.children.includes(flowLabel)).length, 1);
    assert.equal(findAll(tree, (node) => node.props.role === "tab" && node.children.includes(lensLabel)).length, 1);
    assert.equal(findAll(tree, (node) => node.props.className === "pw-x")[0].props["aria-label"], closeDeck);
    let tabs = findAll(tree, (node) => node.props.role === "tab");
    tabs[1].props.onClick();
    tree = render();
    assert.equal(findAll(tree, (node) => node.children.includes(openSignals)).length, 1);
    assert.equal(findAll(tree, (node) => node.children.includes(noSignals)).length, 1);
    tabs = findAll(tree, (node) => node.props.role === "tab");
    tabs[2].props.onClick();
    tree = render();
    assert.equal(findAll(tree, (node) => node.children.includes(skillTitle)).length, 1);
    assert.equal(findAll(tree, (node) => node.children.includes(expandAll)).length, 1);
    assert.equal(findAll(tree, (node) => node.type === "span" && node.children.some((child) => typeof child === "string" && child.includes(skillTotal))).length, 1);
    if (systemLanguage === "id") {
      findAll(tree, (node) => node.type === "button" && node.children.includes("Luaskan semua"))[0].props.onClick();
      tree = render();
      assert.ok(findAll(tree, (node) => node.children.includes("Tulis PRD dan ruang lingkup sebelum membuat kode.")).length > 0);
      findAll(tree, (node) => node.type === "button" && node.children.includes("Ciutkan semua"))[0].props.onClick();
      tree = render();
    }
    findAll(tree, (node) => node.props.role === "tab")[0].props.onClick();
    tree = render();
  }

  const approvalEvent = { seq: 1, bundle: "addy", type: "approval", outcome: "requested", stage: "unknown", at: 0 };
  snapshot.route = { id: "other", stages: [] };
  snapshot.history = [approvalEvent];
  for (const [systemLanguage, approvalTitle, switchLabel, inactiveNotice] of [
    ["en", "Skip request pending", "Switch", "This bundle is not active."],
    ["id", "Permintaan skip masih menunggu", "Beralih", "Bundle ini tidak aktif."],
    ["jp", "スキップ申請は保留中", "切り替え", "この bundle はアクティブではありません。"],
    ["kr", "건너뛰기 요청 대기 중", "전환", "이 bundle은 활성 상태가 아닙니다."],
    ["cn", "跳过请求待处理", "切换", "此 bundle 未激活。"],
    ["ru", "Запрос на пропуск ожидает решения", "Переключение", "Этот bundle не активен."],
    ["es", "Solicitud de omisión pendiente", "Cambio", "Este bundle no está activo."],
    ["fr", "Demande de saut en attente", "Changement", "Ce bundle n’est pas actif."]
  ]) {
    snapshot.language.preferences.systemLanguage = systemLanguage;
    snapshot.language.systemLanguage = systemLanguage;
    state.length = 0;
    cursor = 0;
    effects = [];
    const initialTree = render();
    assert.ok(findAll(initialTree, (node) => node.children.some((child) => typeof child === "string" && child.includes(inactiveNotice))).length > 0);
    findAll(initialTree, (node) => node.props.role === "tab")[3].props.onClick();
    tree = render();
    assert.ok(findAll(tree, (node) => node.children.includes(approvalTitle)).length > 0);
    const eventGroups = findAll(tree, (node) => node.props.className === "pw-chips");
    const eventTypeGroup = eventGroups[1];
    assert.ok(findAll(eventTypeGroup, (node) => node.props.className === "pw-chip" && node.children.includes(switchLabel)).length > 0);
  }

  snapshot.route = { id: "addy", stages: [] };
  snapshot.language.preferences.systemLanguage = "id";
  snapshot.language.systemLanguage = "id";
  snapshot.history = [{ seq: 2, bundle: "addy", type: "blocked", outcome: "denied", stage: "unknown", tool: "mcp__probe", at: 0 }];
  state.length = 0;
  cursor = 0;
  effects = [];
  let blockedTree = render();
  findAll(blockedTree, (node) => node.props.role === "tab")[3].props.onClick();
  blockedTree = render();
  assert.ok(findAll(blockedTree, (node) => node.props.className === "pw-tev").some((node) => node.children.some((child) => typeof child === "string" && child.includes("mencoba: stage berikutnya melalui mcp__probe · hasil: ditolak"))));

  snapshot.route = { id: "addy", stages: [] };
  snapshot.history = [{ ...approvalEvent, at: new Date().toISOString() }];
  for (const [systemLanguage, requested, justNow] of [
    ["en", "Skip requested for “unknown”", "JUST NOW"],
    ["id", "Permintaan skip untuk “unknown”", "BARU SAJA"],
    ["jp", "「unknown」のskipをリクエスト", "たった今"],
    ["kr", "“unknown” 건너뛰기 요청", "방금"],
    ["cn", "请求跳过“unknown”", "刚刚"],
    ["ru", "Запрошен пропуск этапа «unknown»", "ТОЛЬКО ЧТО"],
    ["es", "Se solicitó omitir “unknown”", "JUSTO AHORA"],
    ["fr", "Demande de saut de « unknown »", "À L’INSTANT"]
  ]) {
    snapshot.language.preferences.systemLanguage = systemLanguage;
    snapshot.language.systemLanguage = systemLanguage;
    state.length = 0;
    cursor = 0;
    effects = [];
    tree = render();
    findAll(tree, (node) => node.props.role === "tab")[1].props.onClick();
    tree = render();
    assert.equal(findAll(tree, (node) => node.props.className === "pw-sig-title" && node.children.includes(requested)).length, 1);
    assert.ok(findAll(tree, (node) => node.props.className === "pw-sig-k" && node.children.some((child) => typeof child === "string" && child.includes(justNow))).length > 0);
  }

  snapshot.route = { id: "addy", stages: [] };
  snapshot.language.systemLanguage = "en";
  snapshot.language.preferences.systemLanguage = "en";
  snapshot.language.deckLanguage = "fr";
  snapshot.language.preferences.deckLanguage = "fr";
  const actionStage = { key: "pstack:design", title: "Design", number: 1, state: "pending", phase: "shape", skills: [], note: "", doneWhen: "reviewable design", evidence: "prior evidence" };
  snapshot.bundles.addy = { status: "active", currentStage: actionStage, stages: [actionStage] };
  let handoffMessage;
  props.appendDraft = (message) => { handoffMessage = message; return "drafted"; };
  props.stageAction = async () => snapshot;
  state.length = 0;
  cursor = 0;
  let actionTree = render();
  assert.ok(findAll(actionTree, (node) => node.type === "button" && node.children.includes("Ask agent")).length === 1);
  findAll(actionTree, (node) => node.type === "button" && node.children.includes("Ask agent"))[0].props.onClick();
  assert.ok(handoffMessage.includes("Work on Design (pstack:design) in the Addy Osmani workflow."));
  assert.ok(handoffMessage.includes("Done when: reviewable design"));
  assert.ok(handoffMessage.includes("Evidence on record: prior evidence"));
  actionTree = render();
  assert.equal(findAll(actionTree, (node) => node.children.includes("Draft added to chat. Review it and send when ready.")).length, 1);
  const startStage = findAll(actionTree, (node) => node.type === "button" && node.children.includes("Start stage"))[0];
  await startStage.props.onClick();
  actionTree = render();
  assert.equal(findAll(actionTree, (node) => node.children.includes("Design is in progress.")).length, 1);

  snapshot.timeline = { title: "Current project", tasks: [
    { id: "done", parent: null, title: "Finished task", status: "done", done: [1, 1] },
    { id: "pending", parent: null, title: "Pending task", status: "pending", done: [0, 1] }
  ] };
  const nextStage = { key: "addy:build", id: "build", title: "Build incrementally", number: 2, state: "pending", phase: "build", skills: [], note: "" };
  snapshot.bundles.addy = { status: "running", currentStage: { ...actionStage, state: "running" }, stages: [{ ...actionStage, state: "running" }, nextStage] };
  let resumedDecision;
  props.stageAction = async (decision) => { resumedDecision = decision; return snapshot; };
  state.length = 0;
  const taskTree = render();
  assert.equal(findAll(taskTree, (node) => node.type === "li" && findAll(node, (child) => child.children.includes("Finished task")).length && findAll(node, (child) => child.children.includes("Done")).length).length, 1);
  assert.equal(findAll(taskTree, (node) => node.type === "li" && findAll(node, (child) => child.children.includes("Pending task")).length && findAll(node, (child) => child.children.includes("Pending")).length).length, 1);
  const resumeButton = findAll(taskTree, (node) => node.type === "button" && node.children.includes("Continue from this stage"))[0];
  assert.ok(resumeButton);
  await resumeButton.props.onClick();
  assert.equal(resumedDecision.action, "resume-stage");
  assert.equal(resumedDecision.stage, "addy:build");
  delete snapshot.timeline;

  const staleStage = { key: "unknown", title: "Review", number: 1, state: "done", stale: true, phase: "review", skills: [], note: "" };
  snapshot.bundles.addy = { status: "stale", currentStage: staleStage, stages: [staleStage] };
  for (const [systemLanguage, handoff] of [
    ["en", "Handoff"],
    ["id", "Serah terima"],
    ["jp", "引き継ぎ"],
    ["kr", "인계"],
    ["cn", "交接"],
    ["ru", "Передача"],
    ["es", "Entrega"],
    ["fr", "Passation"]
  ]) {
    snapshot.language.preferences.systemLanguage = systemLanguage;
    snapshot.language.systemLanguage = systemLanguage;
    state.length = 0;
    cursor = 0;
    effects = [];
    const flowTree = render();
    assert.equal(findAll(flowTree, (node) => node.props.className === "pw-box pw-stale-box" && node.children.some((child) => typeof child === "string" && child.includes(handoff))).length, 1);
    if (systemLanguage === "id") assert.equal(findAll(flowTree, (node) => node.children.includes("Bukti sudah kedaluwarsa.")).length, 1);
  }

  snapshot.route = { id: "pstack", stages: [] };
  const proofStage = { key: "pstack:design", title: "Model and design", number: 1, state: "done", phase: "shape", skills: [], note: "Evidence recorded" };
  snapshot.bundles.pstack = { status: "complete", currentStage: null, stages: [proofStage] };
  const pstackDeck = decks.get("pathway-deck-pstack");
  const pstackProps = { ...props, ...pstackDeck.entry.inject("language-session") };
  let pstackTree;
  for (const [systemLanguage, proofTitle, evidenceSummary, stalenessRule] of [
    ["en", "Proof ledger", "Verified, stale, and missing evidence by stage.", "Staleness rule."],
    ["id", "Ledger bukti", "Bukti terverifikasi, kedaluwarsa, dan belum ada untuk setiap stage.", "Aturan kedaluwarsa."],
    ["jp", "証明の台帳", "stage ごとの検証済み、古い、未提出の証拠です。", "古い証拠のルール。"],
    ["kr", "증명 기록부", "stage별 검증됨, 오래됨, 누락된 증거입니다.", "오래된 증거 규칙."],
    ["cn", "证明台账", "按 stage 列出已验证、过期和缺失的证据。", "过期规则。"],
    ["ru", "Реестр доказательств", "Проверенные, устаревшие и отсутствующие доказательства по stage.", "Правило устаревания."],
    ["es", "Registro de pruebas", "Pruebas verificadas, obsoletas y pendientes por stage.", "Regla de obsolescencia."],
    ["fr", "Registre des preuves", "Preuves vérifiées, obsolètes ou manquantes par stage.", "Règle d’obsolescence."]
  ]) {
    snapshot.language.preferences.systemLanguage = systemLanguage;
    snapshot.language.systemLanguage = systemLanguage;
    state.length = 0;
    cursor = 0;
    effects = [];
    pstackTree = renderTree(pstackDeck.component(pstackProps));
    findAll(pstackTree, (node) => node.props.role === "tab")[1].props.onClick();
    cursor = 0;
    effects = [];
    pstackTree = renderTree(pstackDeck.component(pstackProps));
    assert.equal(findAll(pstackTree, (node) => node.type === "b" && node.children.includes(proofTitle)).length, 1);
    assert.equal(findAll(pstackTree, (node) => node.props.className === "pw-sumd" && node.children.includes(evidenceSummary)).length, 1);
    assert.equal(findAll(pstackTree, (node) => node.props.className === "pw-led-t" && node.children.some((child) => typeof child === "string" && child.includes("Model and design"))).length, 1);
    if (systemLanguage !== "en") assert.notEqual(findAll(pstackTree, (node) => node.props.className === "pw-led-t")[0].children[0], "Model and design");
    assert.equal(findAll(pstackTree, (node) => node.type === "b" && node.children.includes(stalenessRule)).length, 1);
    assert.equal(findAll(pstackTree, (node) => node.props.className === "pw-lout" && node.children.includes("Evidence recorded")).length, 1);
  }

  snapshot.route = { id: "addy", stages: [] };
  snapshot.language.preferences.systemLanguage = "id";
  snapshot.language.systemLanguage = "id";
  state.length = 0;
  cursor = 0;
  const picker = surfaces.get("conversation.input.left");
  const pickerProps = picker.entry.inject("language-session");
  const renderPicker = () => {
    cursor = 0;
    return renderTree(picker.component(pickerProps));
  };
  let pickerTree = renderPicker();
  findAll(pickerTree, (node) => node.props.className === "pw-trigger")[0].props.onClick();
  pickerTree = renderPicker();
  assert.equal(findAll(pickerTree, (node) => node.props["aria-label"] === "Pilih satu workflow").length, 1);

  snapshot.bundles.addy = {
    status: "complete",
    currentStage: null,
    stages: [{ key: "unknown", title: "Completed", number: 1, state: "done" }]
  };
  state.length = 0;
  cursor = 0;
  const dock = surfaces.get("conversation.input.dock");
  const baseDockProps = { ...dock.entry.inject("language-session"), syncDshLocale: props.syncDshLocale };
  const dockTree = renderTree(dock.component(baseDockProps));
  const dockButton = findAll(dockTree, (node) => String(node.props.className ?? "").startsWith("pw-cap"))[0];
  assert.equal(dockButton.props["aria-label"], "Pathway Addy Osmani: Completed, 1 dari 1. Selesai. Tampilkan detail");
  assert.equal(findAll(dockTree, (node) => node.props.className === "pw-bdg" && node.children.includes("Selesai")).length, 1);
  snapshot.language.systemLanguage = "auto";
  snapshot.language.preferences.systemLanguage = "auto";
  const approvalStage = { key: "unknown", title: "Review", number: 1, state: "running", phase: "review", skills: [], note: "" };
  snapshot.bundles.addy = { status: "active", currentStage: approvalStage, stages: [approvalStage] };
  snapshot.pendingApproval = { id: "pending", stage: "unknown", reason: "Need to skip", at: 0 };
  state.length = 0;
  cursor = 0;
  const pendingDockProps = { ...dock.entry.inject("language-session"), syncDshLocale: props.syncDshLocale };
  let pendingDockTree = renderTree(dock.component(pendingDockProps));
  findAll(pendingDockTree, (node) => String(node.props.className ?? "").startsWith("pw-cap"))[0].props.onClick();
  cursor = 0;
  effects = [];
  pendingDockTree = renderTree(dock.component(pendingDockProps));
  assert.equal(findAll(pendingDockTree, (node) => node.props.className === "pw-attn pw-attn-amber").length, 1);
  await Promise.all(effects.map((effect) => effect?.()));
  await Promise.resolve();
  assert.deepEqual(syncCalls, ["ja-JP"]);
  activeLocale = "fr-FR";
  for (const listener of localeListeners) listener();
  assert.ok(localeNotifications > 0, "locale changes notify the subscribed Client surface");
  state.length = 0;
  cursor = 0;
  effects = [];
  const frenchDockTree = renderTree(dock.component(pendingDockProps));
  const frenchDockButton = findAll(frenchDockTree, (node) => String(node.props.className ?? "").startsWith("pw-cap"))[0];
  assert.ok(frenchDockButton.props["aria-label"].includes("Approbation requise"));
  await Promise.all(effects.map((effect) => effect?.()));
  assert.deepEqual(syncCalls, ["ja-JP", "fr-FR"]);
  snapshot.language.systemLanguage = "id";
  snapshot.language.preferences.systemLanguage = "id";
  activeLocale = "es-ES";
  state.length = 0;
  cursor = 0;
  effects = [];
  renderTree(dock.component(pendingDockProps));
  await Promise.all(effects.map((effect) => effect?.()));
  assert.deepEqual(syncCalls, ["ja-JP", "fr-FR"]);
  assert.equal(globalLocaleWrites, 0);
});

test("built client mounts and carries the single-select guidance surfaces", () => {
  const source = readFileSync(join(root, "dist", "client.js"), "utf8");
  let definition;
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load(value) { definition = value; } } }, document: {} });
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(definition?.id, manifest.name);
  const react = { createElement() {}, Fragment: {} };
  const exports = definition.factory((id) => (id === "react" ? react : { createPortal() {} }));
  assert.equal(typeof exports.apply, "function");
  for (const text of ["Choose one workflow", "Approval needed", "Open signals", "Proof ledger", "Field guide", "OFF THE ROUTE", "All types"]) {
    assert.ok(source.includes(text), `client carries "${text}"`);
  }
  assert.ok(!source.includes("blend five creator workflows"));
});

test("blocked-stage handoff appends to the deck session and focuses only an applied draft", async () => {
  const source = readFileSync(join(root, "dist", "client.js"), "utf8");
  let definition;
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load(value) { definition = value; } } } });
  const client = definition.factory(() => ({}));
  const deckEntries = new Map();
  const binding = { sessionId: "deck-session" };
  let outcome = "applied";
  let draft = "Existing draft";
  let focused = 0;
  const input = {
    requestDraftInitialization(target, { prompt, whenDraftExists }) {
      assert.equal(target, binding);
      assert.equal(whenDraftExists, "append");
      if (outcome === "applied") draft += `\n\n${prompt}`;
      return outcome;
    },
    for(scope) {
      assert.equal(scope, sessionScope);
      return { focus() { focused++; } };
    }
  };
  const sessionScope = { get: (key) => key === "conversation" ? { input } : undefined };
  const sessions = {
    binding: (id) => id === binding.sessionId ? binding : undefined,
    scope: (id) => id === binding.sessionId ? sessionScope : undefined
  };
  await client.apply({
    remote: { $mount: async () => () => {} },
    slots: {
      inject(_name, register) { register(); },
      register(entry) { if (entry.name === "sidebar.right.pane.tab") deckEntries.set(entry.key, entry); }
    },
    inject(keys, register) { if (keys[0] === "sessions") register({ sessions }); },
    effect() {}
  });
  const deck = deckEntries.get("pathway-deck-emil");
  const { appendDraft } = deck.inject(binding.sessionId);
  const message = "Continue at Stress. Verify the narrow layout and record evidence.";
  assert.equal(appendDraft(message), "drafted");
  assert.equal(draft, `Existing draft\n\n${message}`);
  outcome = "blocked";
  assert.equal(appendDraft("Cannot be added"), "unavailable");
  assert.equal(deck.inject("missing-session").appendDraft(message), "unavailable");
  assert.equal(draft, `Existing draft\n\n${message}`);
  assert.equal(focused, 1);
});

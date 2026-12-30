import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ACTIVE_CREATORS, COMING_SOON_CREATORS, DONE_WHEN, EMIL_SKILL_GROUPS, EMIL_SKILLS, MATT_FIELD_GUIDE, PHASES, PHASE_BY_ID, SUPERPOWERS_SKILLS } from "../pathway-data.mjs";
import { STAGE_COPY } from "./stage-copy.mjs";
import { PSTACK_PLAYBOOKS } from "../pathway-pstack-data.mjs";
import { SKILL_DESCRIPTIONS } from "./skill-descriptions.mjs";
import { SKILL_EXAMPLES } from "./skill-examples.mjs";
import { WORKFLOW_LOCALES } from "../client/workflow-locales.mjs";
import { GUIDE_LOCALES } from "../client/guide-locales.mjs";
import { STAGE_COPY_LOCALES } from "../client/stage-copy-locales.mjs";
import { METADATA_LOCALES } from "../client/metadata-locales.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const template = readFileSync(join(root, "client", "index.js"), "utf8");
const placeholder = "__PATHWAY_CLIENT_DATA__";
if (template.split(placeholder).length !== 2) throw new Error("client template must contain exactly one data placeholder");

function readPurpose(creatorId, skillId) {
  const slug = skillId.slice(creatorId.length + 1);
  const file = join(root, "vendor", creatorId, "skills", slug, "SKILL.md");
  if (!existsSync(file)) return undefined;
  const raw = readFileSync(file, "utf8");
  const match = raw.match(/^description:\s*(.+)$/m);
  if (!match) return undefined;
  let text = match[1].trim();
  if (/^[>|][-+]?\s*$/.test(text)) {
    text = raw.slice(match.index + match[0].length).match(/^(?:\r?\n[ \t]+[^\r\n]*)+/)?.[0] ?? "";
  }
  text = text.trim().replace(/^(["'])(.*)\1$/, "$2").replace(/\\"/g, '"');
  text = text.replace(/\s+/g, " ").trim();
  const sentences = text.match(/.*?[.!?](?=\s|$)/g) ?? [text];
  text = /^(Apply when|Apply to|Apply before|Stop\.)/i.test(sentences[0]) && sentences[1]
    ? `${sentences[0]} ${sentences[1].trim()}`
    : sentences[0];
  return text.length > 240 ? `${text.slice(0, 237).trimEnd()}...` : text;
}

const skillPurposes = {};
const skillDetails = {};
const skillLibrary = {};
for (const creator of ACTIVE_CREATORS) {
  const routeIds = new Set(creator.stages.flatMap((stage) => stage.skills));
  for (const id of routeIds) {
    if (id in skillPurposes) continue;
    skillPurposes[id] = readPurpose(creator.id, id) ?? id.slice(creator.id.length + 1).replaceAll("-", " ");
  }
  const vendorDir = join(root, "vendor", creator.id, "skills");
  const extras = existsSync(vendorDir)
    ? readdirSync(vendorDir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && existsSync(join(vendorDir, entry.name, "SKILL.md"))).map((entry) => `${creator.id}-${entry.name}`).filter((id) => !routeIds.has(id)).sort()
    : [];
  for (const id of [...routeIds, ...extras]) {
    const slug = id.slice(creator.id.length + 1);
    const description = SKILL_DESCRIPTIONS[creator.id]?.[slug];
    const example = SKILL_EXAMPLES[creator.id]?.[slug];
    if (!description || !example) throw new Error(`Missing skill description or example: ${id}`);
    skillDetails[id] = { description, example };
  }
  skillLibrary[creator.id] = {
    total: routeIds.size + extras.length,
    routeCount: routeIds.size,
    extraCount: extras.length,
    groups: creator.stages.map((stage) => ({ stageId: stage.id, title: stage.title, phase: stage.phase, skills: stage.skills.map((id) => ({ id, role: "route" })) })),
    extras: extras.map((id) => ({ id, role: "extra" }))
  };
}

const pstackLogo = `data:image/png;base64,${readFileSync(join(root, "assets", "pstack-logo.png")).toString("base64")}`;
const pstackPlaybooks = PSTACK_PLAYBOOKS.map(({ id, label, name, view, description, doneWhen, steps }) => ({
  id, label, name, view, description, doneWhen,
  steps: steps.map(({ id: stepId, label: stepLabel, title, doneWhen: stepDone, skills }) => ({
    id: stepId, label: stepLabel, title, doneWhen: stepDone, skills: [...skills]
  }))
}));

const data = {
  pstackLogo,
  pstackPlaybooks,
  mattFieldGuide: {
    branches: MATT_FIELD_GUIDE.branches.map(({ flow, command, when, returns, back }) => ({ flow, command, when, returns, back })),
    anytime: [...MATT_FIELD_GUIDE.anytime]
  },
  superpowersSkills: SUPERPOWERS_SKILLS.map(({ id, name, group, role }) => ({ id, name, group, role })),
  emilSkills: EMIL_SKILLS.map(({ id, name, group, role }) => ({ id, name, group, role })),
  emilSkillGroups: EMIL_SKILL_GROUPS.map(({ id, name, note }) => ({ id, name, note })),
  doneWhen: { ...DONE_WHEN },
  phases: PHASES.map(({ id, label, hint }) => ({ id, label, hint })),
  skillPurposes,
  skillDetails,
  skillLocales: Object.fromEntries(["id", "jp", "kr", "cn", "es", "fr", "ru"].map((locale) => {
    const file = join(root, "client", `skill-${locale}.json`);
    return [locale, existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}];
  })),
  workflowLocales: WORKFLOW_LOCALES,
  guideLocales: GUIDE_LOCALES,
  stageCopyLocales: STAGE_COPY_LOCALES,
  metadataLocales: METADATA_LOCALES,
  skillLibrary,
  stageCopy: STAGE_COPY,
  comingSoon: COMING_SOON_CREATORS.map((creator) => ({
    id: creator.id,
    name: creator.name,
    shortName: creator.shortName,
    initials: creator.initials,
    kind: creator.kind,
    tagline: creator.tagline
  })),
  creators: ACTIVE_CREATORS.map((creator) => ({
    id: creator.id,
    name: creator.name,
    shortName: creator.shortName,
    initials: creator.initials,
    kind: creator.kind,
    repo: creator.repo,
    tagline: creator.tagline,
    description: creator.description,
    stages: creator.stages.map((stage) => ({
      id: stage.id,
      phase: stage.phase,
      phaseLabel: PHASE_BY_ID.get(stage.phase).label,
      command: stage.command,
      title: stage.title,
      directive: stage.directive,
      doneWhen: stage.doneWhen,
      skills: stage.skills,
      ...(typeof stage.tone === "string" ? { tone: stage.tone } : {}),
      ...(typeof stage.label === "string" ? { label: stage.label } : {}),
      ...(typeof stage.summary === "string" ? { summary: stage.summary } : {}),
      ...(typeof stage.detail === "string" ? { detail: stage.detail } : {}),
      ...(typeof stage.input === "string" ? { input: stage.input } : {}),
      ...(typeof stage.output === "string" ? { output: stage.output } : {}),
      ...(typeof stage.pairs === "string" ? { pairs: stage.pairs } : {})
    }))
  }))
};
const literal = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
mkdirSync(join(root, "dist"), { recursive: true });
writeFileSync(join(root, "dist", "client.js"), template.replace(placeholder, literal));
console.log(`Built dist/client.js with ${data.creators.length} live creators, ${data.comingSoon.length} coming soon, ${Object.keys(skillPurposes).length} skill purposes, ${data.pstackPlaybooks.length} PStack playbooks, ${data.superpowersSkills.length} Superpowers skills, and ${data.emilSkills.length} Emil skills.`);

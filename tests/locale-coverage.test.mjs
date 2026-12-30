import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { ACTIVE_CREATORS } from "../pathway-data.mjs";
import { STAGE_COPY } from "../scripts/stage-copy.mjs";
import { STAGE_COPY_LOCALES } from "../client/stage-copy-locales.mjs";
import { WORKFLOW_LOCALES } from "../client/workflow-locales.mjs";
import { GUIDE_LOCALES } from "../client/guide-locales.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const locales = ["id", "jp", "kr", "cn", "es", "fr", "ru"];
test("Indonesian uses natural labels for planning and building", () => {
  assert.equal(WORKFLOW_LOCALES.id.phases.plan.label, "Rancangan");
  assert.equal(WORKFLOW_LOCALES.id.phases.build.label, "Pengembangan");
  assert.equal(GUIDE_LOCALES.id["Direction · Build"], "Arah · Pengembangan");
  assert.equal(GUIDE_LOCALES.id.Build, "Pengembangan");
  assert.match(WORKFLOW_LOCALES.id.stages["pstack:plan"].title, /^Susun rencana /);
  assert.match(WORKFLOW_LOCALES.id.stages["emil:build"].title, /^Kembangkan /);
});
test("Indonesian translates Matt stage identifiers", () => {
  const labels = ["grill", "spec", "tickets", "implement", "review", "retro"]
    .map((id) => WORKFLOW_LOCALES.id.stages[`matt:${id}`].label);
  assert.deepEqual(labels, ["Wawancara", "Spesifikasi", "Tiket", "Implementasi", "Tinjau", "Retrospektif"]);
});

const ids = new Set();
for (const creator of ACTIVE_CREATORS) {
  for (const stage of creator.stages) for (const id of stage.skills) ids.add(id);
  const dir = join(root, "vendor", creator.id, "skills");
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && existsSync(join(dir, entry.name, "SKILL.md"))) ids.add(`${creator.id}-${entry.name}`);
  }
}

for (const locale of locales) {
  test(`${locale} translates every skill and workflow stage`, () => {
    const skills = JSON.parse(readFileSync(join(root, "client", `skill-${locale}.json`), "utf8"));
    assert.deepEqual(Object.keys(skills).sort(), [...ids].sort());
    for (const id of ids) {
      assert.ok(skills[id]?.description?.trim(), `${id}: description`);
      assert.ok(skills[id]?.example?.trim(), `${id}: example`);
    }
    for (const creator of ACTIVE_CREATORS) for (const stage of creator.stages) {
      const key = `${creator.id}:${stage.id}`;
      const translated = WORKFLOW_LOCALES[locale].stages[key];
      assert.ok(translated?.label?.trim(), `${key}: label`);
      assert.ok(translated?.title?.trim(), `${key}: title`);
      assert.ok(translated?.directive?.trim(), `${key}: directive`);
      assert.ok(translated?.doneWhen?.trim(), `${key}: doneWhen`);
      const copy = STAGE_COPY_LOCALES[locale][key];
      assert.ok(copy?.brief?.trim(), `${key}: brief`);
      assert.equal(copy.criteria.length, STAGE_COPY[key].criteria.length, `${key}: criteria`);
      assert.ok(copy.criteria.every((value) => value.trim()), `${key}: empty criteria`);
      assert.equal(copy.blocked?.length ?? 0, STAGE_COPY[key].blocked?.length ?? 0, `${key}: blocked`);
    }
  });

  test(`${locale} translates every field guide entry and Emil rule scope`, () => {
    const guide = GUIDE_LOCALES[locale];
    assert.deepEqual(Object.keys(guide), Object.keys(GUIDE_LOCALES.en));
    for (const [source, value] of Object.entries(guide)) assert.ok(value?.trim(), `${source}: empty guide translation`);
    for (const scope of ["Direction · Build", "Build", "Polish"]) {
      assert.notEqual(guide[scope], scope, `${scope}: untranslated rule scope`);
    }
  });
}

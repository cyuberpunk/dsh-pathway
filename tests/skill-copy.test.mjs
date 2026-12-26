import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ACTIVE_CREATORS } from "../pathway-data.mjs";
import { SKILL_DESCRIPTIONS } from "../scripts/skill-descriptions.mjs";
import { SKILL_EXAMPLES } from "../scripts/skill-examples.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("every bundled skill has a concise one-line description and example", () => {
  assert.deepEqual(Object.keys(SKILL_DESCRIPTIONS).sort(), ACTIVE_CREATORS.map((creator) => creator.id).sort());
  assert.deepEqual(Object.keys(SKILL_EXAMPLES).sort(), ACTIVE_CREATORS.map((creator) => creator.id).sort());
  let total = 0;
  for (const creator of ACTIVE_CREATORS) {
    const routeIds = new Set(creator.stages.flatMap((stage) => stage.skills));
    const vendorDir = join(root, "vendor", creator.id, "skills");
    const extras = readdirSync(vendorDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(vendorDir, entry.name, "SKILL.md")))
      .map((entry) => `${creator.id}-${entry.name}`)
      .filter((id) => !routeIds.has(id));
    const slugs = [...routeIds, ...extras].map((id) => id.slice(creator.id.length + 1)).sort();
    total += slugs.length;
    for (const [label, copy, limit] of [
      ["description", SKILL_DESCRIPTIONS[creator.id], 50],
      ["example", SKILL_EXAMPLES[creator.id], 46]
    ]) {
      assert.deepEqual(Object.keys(copy ?? {}).sort(), slugs, `${creator.id} ${label} coverage`);
      for (const slug of slugs) {
        const text = copy[slug];
        assert.equal(typeof text, "string");
        assert.ok(text.trim().length > 0, `${creator.id}/${slug} ${label} is empty`);
        assert.ok(text.length <= limit, `${creator.id}/${slug} ${label} is ${text.length} chars, over ${limit}`);
        assert.doesNotMatch(text, /[\r\n]/, `${creator.id}/${slug} ${label} must be one line`);
      }
    }
  }
  assert.equal(total, 151);
});

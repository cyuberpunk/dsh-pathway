import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ACTIVE_CREATORS, CREATOR_IDS } from "../pathway-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

test("published package carries one scoped bundle with all five creators and their skills", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.name, "@cyuberpunk/dsh-pathway");
  assert.equal(pkg.version, "0.7.3");
  assert.equal(pkg.publishConfig.access, "public");
  assert.equal(pkg.engines.dsh, "^0.3.0-rc.5 || ^0.4.0-rc.2");
  assert.deepEqual(pkg.dsh.bundle, { patch: "./cordis.patch.yml" });
  assert.equal(pkg.dsh.client.platform, "web");
  assert.ok(pkg.files.includes("skills"));
  assert.ok(pkg.files.includes("pathway-language.mjs"));
  assert.ok(pkg.files.includes("dist/client.js"));
  assert.ok(pkg.files.includes("cordis.patch.yml"));
  assert.ok(existsSync(join(root, "dist/client.js")));
  assert.deepEqual(ACTIVE_CREATORS.map((creator) => creator.id), CREATOR_IDS);
  assert.equal(CREATOR_IDS.length, 5);
});

test("bundle patch resolves the installed scoped package for the service, presets, and skill roots", () => {
  const pkg = JSON.parse(read("package.json"));
  const patch = read("cordis.patch.yml");
  assert.match(patch, new RegExp(`- id: pathway-service\\n      name: '${pkg.name}'\\n`));
  assert.ok(!patch.includes("resolve('dsh-pathway/package.json')"));
  for (const creator of ACTIVE_CREATORS) {
    assert.ok(patch.includes(`resolve('${pkg.name}/package.json')`));
    assert.match(patch, new RegExp(`- id: pathway-skills-${creator.id}\\n`));
    assert.match(patch, new RegExp(`- id: pathway-preset-${creator.id}\\n`));
    assert.ok(existsSync(join(root, "skills", creator.id)), creator.id);
    assert.match(patch, new RegExp(`'skills', '${creator.id}'\\)`));
  }
  assert.equal((patch.match(/providerName: pathway-/g) ?? []).length, 5);
  assert.equal((patch.match(/- id: pathway-preset-/g) ?? []).length, 5);
});

test("every route skill ships in the bundled skills directory", () => {
  for (const creator of ACTIVE_CREATORS) {
    for (const skill of creator.stages.flatMap((stage) => stage.skills ?? [])) {
      const local = skill.startsWith(`${creator.id}-`) ? skill : `${creator.id}-${skill}`;
      assert.ok(existsSync(join(root, "skills", creator.id, local, "SKILL.md")), `${creator.id}: ${skill}`);
    }
  }
});

test("presets do not require removed workflow packages", () => {
  const patch = read("cordis.patch.yml");
  assert.doesNotMatch(patch, /@deepseek-ai\/dsh-(?:workflow-ptc|tool-workflow)/);
});

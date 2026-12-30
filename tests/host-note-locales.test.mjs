import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hostNote } from '../host-note-locales.mjs';

const keys = ['started', 'resumed', 'initial', 'complete', 'saved', 'switched', 'approved', 'skipped', 'noReason', 'declined', 'userApproved', 'nextStage', 'blocked', 'playbook', 'proof', 'run'];
const values = { target: 'TARGET', name: 'NAME', resolved: 2, total: 7, from: 'FROM', saved: 'SAVED', stage: 'STAGE', reason: '  user {literal} 理由  ', skill: ' (skill-id)', tool: 'tool-id', state: 'done', detail: ': detail', findings: 2, adversaries: 3, reruns: 4, run: ' (RUN)', runId: 'RUN-ID' };

test('every language renders each system note and preserves supplied values', () => {
  for (const language of ['en', 'id', 'jp', 'kr', 'cn', 'es', 'fr', 'ru']) {
    for (const key of keys) {
      const result = hostNote({ language, key, ...values });
      assert.ok(result.length, `${language}.${key}`);
      if (['approved', 'skipped'].includes(key)) assert.ok(result.includes(values.reason), `${language}.${key} preserves reason`);
      if (key === 'blocked') for (const value of [values.target, values.skill, values.tool, values.stage]) assert.ok(result.includes(value), `${language}.${key} preserves ${value}`);
      if (key === 'run') assert.ok(result.includes(values.runId));
    }
  }
  assert.equal(hostNote({ language: 'unknown', key: 'declined' }), 'Approval declined');
  assert.throws(() => hostNote({ key: 'missing' }), /Unknown host note/);
});

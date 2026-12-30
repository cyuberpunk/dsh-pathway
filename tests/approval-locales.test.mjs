import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skipApprovalText } from '../approval-locales.mjs';

const input = { title: 'Stage {reason} "原文"', number: '０７', reason: '  reason {title} 理由\nnext  ' };

test('all supported languages preserve stage details and provide translated approval text', () => {
  const english = skipApprovalText({ language: 'en', ...input });
  for (const language of ['en', 'id', 'jp', 'kr', 'cn', 'es', 'fr', 'ru']) {
    const result = skipApprovalText({ language, ...input });
    for (const value of Object.values(input)) assert.ok(result.includes(value), `${language} preserves ${value}`);
    assert.ok(result.includes('History'), `${language} names History`);
    if (language !== 'en') assert.notEqual(result, english, `${language} is translated`);
  }
});

test('unknown languages fall back to English, including inherited object keys', () => {
  const english = skipApprovalText({ language: 'en', ...input });
  assert.equal(skipApprovalText({ ...input }), english);
  for (const language of ['unknown', 'constructor', '__proto__']) {
    assert.equal(skipApprovalText({ language, ...input }), english);
  }
});

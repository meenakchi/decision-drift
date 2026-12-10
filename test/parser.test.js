import test from 'node:test';
import assert from 'node:assert/strict';
import { textToAdf } from '../src/lib/adf.js';
import { deriveRules, extractDecisionsFromAdf, inferDomain, parseDecisionLines } from '../src/lib/decision-parser.js';

const ctx = { pageId: '123', pageTitle: 'ADR', now: '2026-01-01T00:00:00.000Z' };

test('parses the text convention into structured decisions', () => {
  const adf = textToAdf(
    [
      'Decision: Deprecate Legacy Auth Token v1 by Q4.\nId: DEC-402\nStatus: Accepted\nDomain: Security\nOwner: Identity Platform\nForbid: /legacy[-_ ]?auth[-_ ]?token/i',
      'Decision: All API endpoints must use OAuth 2.1.\nId: DEC-403\nRequire: /requireOAuth/\nScope: /router\\.get\\(/',
    ].join('\n\n'),
  );
  const out = extractDecisionsFromAdf(adf, ctx);
  assert.equal(out.length, 2);
  assert.equal(out[0].id, 'DEC-402');
  assert.equal(out[0].domain, 'security');
  assert.equal(out[0].owner, 'Identity Platform');
  assert.deepEqual(out[0].rules.map((r) => r.type), ['forbid']);
  assert.equal(out[1].rules[0].type, 'require');
  assert.equal(out[1].rules[0].when, '/router\\.get\\(/');
});

test('reads decisions from a Forge macro node', () => {
  const adf = {
    type: 'doc',
    content: [
      {
        type: 'extension',
        attrs: {
          extensionKey: 'app-id/env-id/static/decision-macro',
          parameters: { guestParams: { id: 'DEC-9', statement: 'No FTP.', status: { label: 'Accepted', value: 'accepted' }, forbid: 'ftp://' } },
        },
      },
    ],
  };
  const [d] = extractDecisionsFromAdf(adf, ctx);
  assert.equal(d.id, 'DEC-9');
  assert.equal(d.status, 'accepted');
  assert.equal(d.rules[0].pattern, 'ftp://');
});

test('derives weak rules from negative statements when no patterns are given', () => {
  const rules = deriveRules('We will never store PII in unencrypted S3 buckets.');
  assert.equal(rules[0].pattern, 'PII');
  assert.equal(rules[0].derived, true);
  const dep = deriveRules('Deprecate Legacy Auth Token v1 by Q4.');
  assert.equal(dep[0].pattern, 'Legacy Auth Token v1');
});

test('dedupes decisions with the same id and ignores stray field lines', () => {
  const lines = ['Status: accepted', 'Decision: A', 'Id: X-1', 'Decision: B', 'Id: X-1'];
  assert.equal(parseDecisionLines(lines).length, 2);
  const adf = textToAdf(lines.join('\n'));
  assert.equal(extractDecisionsFromAdf(adf, ctx).length, 1);
});

test('infers domain', () => {
  assert.equal(inferDomain('All endpoints must use OAuth tokens'), 'security');
  assert.equal(inferDomain('Lunch is at noon'), 'general');
});

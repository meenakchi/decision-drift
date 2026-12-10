import test from 'node:test';
import assert from 'node:assert/strict';
import { prKey, prRefFromEvent } from '../src/lib/pr-ref.js';
import { findIssueKey } from '../src/lib/ticket-key.js';

test('reads PR ref from event and finds issue key', () => {
  const ref = prRefFromEvent({
    pullrequest: { id: 7, title: 'PAY-123 add login', source: { branch: { name: 'feature/PAY-123-login' } }, destination: { repository: { full_name: 'acme/payments' } } },
  });
  assert.equal(prKey(ref), 'acme/payments#7');
  assert.equal(findIssueKey(ref.title, ref.branch), 'PAY-123');
  assert.equal(findIssueKey('no key here'), null);
});

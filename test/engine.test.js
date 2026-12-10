import test from 'node:test';
import assert from 'node:assert/strict';
import { addedLinesFromDiff, evaluate } from '../src/lib/conflict-engine.js';
import { SEED_DECISIONS } from '../src/lib/seed-data.js';

const DIFF = `diff --git a/src/auth/login.js b/src/auth/login.js
index 111..222 100644
--- a/src/auth/login.js
+++ b/src/auth/login.js
@@ -10,3 +10,6 @@ export function login() {
   const user = find();
-  const t = issue();
+  const t = issueLegacyAuthToken(user);
+  logger.info('login', { password: user.password });
   return t;
 }
diff --git a/src/routes.js b/src/routes.js
--- a/src/routes.js
+++ b/src/routes.js
@@ -1,2 +1,3 @@
 import express from 'express';
+router.get('/accounts', (req, res) => res.json([]));
`;

test('extracts added lines with correct file and line numbers', () => {
  const lines = addedLinesFromDiff(DIFF);
  assert.deepEqual(lines.map((l) => [l.file, l.line]), [
    ['src/auth/login.js', 11],
    ['src/auth/login.js', 12],
    ['src/routes.js', 2],
  ]);
});

test('PR diff triggers forbid and require rules with evidence', () => {
  const r = evaluate({ kind: 'pr', diff: DIFF }, SEED_DECISIONS);
  assert.equal(r.risk, 'high');
  const ids = r.findings.map((f) => f.decisionId).sort();
  assert.deepEqual(ids, ['DEC-402', 'DEC-403', 'DEC-405']);
  const f402 = r.findings.find((f) => f.decisionId === 'DEC-402');
  assert.equal(f402.evidence[0].file, 'src/auth/login.js');
  assert.equal(f402.evidence[0].line, 11);
});

test('require rule passes when the required pattern is present', () => {
  const diff = DIFF.replace("router.get('/accounts', (req", "router.get('/accounts', requireOAuth, (req");
  const r = evaluate({ kind: 'pr', diff }, SEED_DECISIONS);
  assert.ok(!r.findings.some((f) => f.decisionId === 'DEC-403'));
});

test('clean change yields no findings', () => {
  const r = evaluate({ kind: 'text', text: 'Add a footer link to the help page.' }, SEED_DECISIONS);
  assert.equal(r.risk, 'none');
  assert.equal(r.findings.length, 0);
});

test('non-accepted decisions are not enforced', () => {
  const decisions = SEED_DECISIONS.map((d) => ({ ...d, status: 'superseded' }));
  assert.equal(evaluate({ kind: 'pr', diff: DIFF }, decisions).risk, 'none');
});

test('derived rules produce medium severity', () => {
  const d = [{ id: 'D', title: 't', statement: 's', status: 'accepted', domain: 'data', rules: [{ type: 'forbid', pattern: 'PII', derived: true }], source: {} }];
  const r = evaluate({ kind: 'text', text: 'store PII in a bucket' }, d);
  assert.equal(r.risk, 'medium');
});

test('invalid or oversized patterns are ignored, not thrown', () => {
  const d = [{ id: 'D', title: 't', statement: 's', status: 'accepted', domain: 'x', rules: [{ type: 'forbid', pattern: '/(/' }, { type: 'forbid', pattern: 'x'.repeat(500) }], source: {} }];
  assert.equal(evaluate({ kind: 'text', text: 'x' }, d).risk, 'none');
});

test('seed rules for S3, retention and DB access', () => {
  const text = "server_side_encryption: none\nretentionDays: 9000\nconst url='jdbc:postgresql://payments-db.internal/pay'";
  const ids = evaluate({ kind: 'text', text }, SEED_DECISIONS).findings.map((f) => f.decisionId).sort();
  assert.deepEqual(ids, ['DEC-401', 'DEC-404', 'DEC-406']);
});

import { addComment, createSubtask, getIssue } from '../integrations/jira.js';
import { resolveOwners } from '../integrations/twg.js';
import { evaluate } from '../lib/conflict-engine.js';
import { getDecision, listDecisions } from '../lib/store.js';

export async function actionCheckDrift(payload) {
  const text = String(payload?.text ?? '');
  const looksLikeDiff = /^diff --git|^@@ /m.test(text);
  const decisions = await listDecisions();
  return evaluate(looksLikeDiff ? { kind: 'pr', diff: text } : { kind: 'text', text }, decisions);
}

export async function actionListDecisions(payload) {
  let list = await listDecisions();
  if (payload?.domain) list = list.filter((d) => d.domain === String(payload.domain).toLowerCase());
  return list.map(({ id, title, statement, domain, status, owner, source }) => ({ id, title, statement, domain, status, owner, pageUrl: source?.url ?? null }));
}

export async function actionFindOwner(payload) {
  const decision = await getDecision(String(payload?.decisionId ?? ''));
  if (!decision) return { found: false };
  return { found: true, decision: { id: decision.id, title: decision.title, owner: decision.owner, source: decision.source }, people: await resolveOwners({ decision }) };
}

export async function actionCommentOnIssue(payload) {
  await getIssue(payload.issueKey); // fail fast if the key is invalid
  await addComment(payload.issueKey, String(payload.body));
  return { ok: true };
}

export async function actionCreateSubtask(payload) {
  const created = await createSubtask(payload.issueKey, String(payload.summary), String(payload.details));
  return { ok: true, key: created.key };
}

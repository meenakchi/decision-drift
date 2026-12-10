import Resolver from '@forge/resolver';
import { getPullRequestDiff } from '../integrations/bitbucket.js';
import { addComment, getIssue } from '../integrations/jira.js';
import { resolveOwners } from '../integrations/twg.js';
import { evaluate } from '../lib/conflict-engine.js';
import { hashString } from '../lib/hash.js';
import { issueToText } from '../lib/issue-text.js';
import { prKey, prRefFromUiContext } from '../lib/pr-ref.js';
import { findIssueKey } from '../lib/ticket-key.js';
import { getDecision, getEvaluation, listDecisions, saveEvaluation } from '../lib/store.js';

const resolver = new Resolver();

resolver.define('getIssueDrift', async ({ payload, context }) => {
  const key = payload?.issueKey ?? context?.extension?.issue?.key;
  if (!key) throw new Error('No issue key in context');
  const issue = await getIssue(key);
  const text = issueToText(issue);
  const decisions = await listDecisions();
  const result = evaluate({ kind: 'issue', text }, decisions);
  await saveEvaluation('issue', key, result, hashString(text));
  const top = result.findings[0];
  const owners = top ? await resolveOwners({ decision: await getDecision(top.decisionId), issue }) : [];
  return { issueKey: key, result, owners, decisionCount: decisions.length };
});

resolver.define('getPrDrift', async ({ context }) => {
  const ref = prRefFromUiContext(context);
  if (!ref.workspace || !ref.repo || !ref.id) throw new Error('Could not read pull request from context');
  const key = prKey(ref);
  let result = await getEvaluation('pr', key);
  if (!result) {
    const diff = await getPullRequestDiff(ref.workspace, ref.repo, ref.id);
    result = evaluate({ kind: 'pr', diff }, await listDecisions());
    await saveEvaluation('pr', key, result, hashString(diff));
  }
  return { ref, result, linkedIssueKey: result.linkedIssueKey ?? findIssueKey(key) };
});

resolver.define('getDecisions', async () => (await listDecisions()).map(({ id, title, domain, status, owner }) => ({ id, title, domain, status, owner })));

resolver.define('proposeException', async ({ payload }) => {
  const { issueKey, decisionId, reason } = payload ?? {};
  if (!issueKey || !decisionId) throw new Error('issueKey and decisionId are required');
  const decision = await getDecision(decisionId);
  if (!decision) throw new Error(`Unknown decision ${decisionId}`);
  const owners = await resolveOwners({ decision });
  const who = owners.map((o) => o.name ?? o.accountId).filter(Boolean).join(', ') || 'the decision owner';
  const text = [
    `DecisionDrift: exception requested for ${decision.id} (${decision.title}).`,
    `Reason: ${reason || 'Business requirement changed. Details to follow.'}`,
    `Please review: ${who}.`,
    decision.source?.url ? `Decision page: ${decision.source.url}` : '',
  ].filter(Boolean).join('\n');
  await addComment(issueKey, text);
  return { ok: true };
});

export const uiResolver = resolver.getDefinitions();

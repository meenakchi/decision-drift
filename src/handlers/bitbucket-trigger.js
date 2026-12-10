import { getPullRequestDiff } from '../integrations/bitbucket.js';
import { evaluate } from '../lib/conflict-engine.js';
import { hashString } from '../lib/hash.js';
import { prKey, prRefFromEvent } from '../lib/pr-ref.js';
import { findIssueKey } from '../lib/ticket-key.js';
import { getEvaluation, listDecisions, saveEvaluation } from '../lib/store.js';

export async function onBitbucketPullRequest(event) {
  const ref = prRefFromEvent(event);
  if (!ref.workspace || !ref.repo || !ref.id) {
    console.warn('DecisionDrift: could not read PR reference from event', JSON.stringify(Object.keys(event ?? {})));
    return;
  }
  const diff = await getPullRequestDiff(ref.workspace, ref.repo, ref.id);
  const hash = hashString(diff);
  const key = prKey(ref);
  const previous = await getEvaluation('pr', key);
  if (previous?.contentHash === hash) return;
  const result = evaluate({ kind: 'pr', diff }, await listDecisions());
  result.linkedIssueKey = findIssueKey(ref.title, ref.branch, ref.description);
  await saveEvaluation('pr', key, result, hash);
}

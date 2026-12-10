import { getIssue } from '../integrations/jira.js';
import { evaluate } from '../lib/conflict-engine.js';
import { hashString } from '../lib/hash.js';
import { issueToText } from '../lib/issue-text.js';
import { getEvaluation, listDecisions, saveEvaluation } from '../lib/store.js';

export async function onJiraIssue(event) {
  const key = event?.issue?.key;
  if (!key) return;
  const issue = await getIssue(key);
  const text = issueToText(issue);
  const hash = hashString(text);
  const previous = await getEvaluation('issue', key);
  if (previous?.contentHash === hash) return;
  const result = evaluate({ kind: 'issue', text }, await listDecisions());
  await saveEvaluation('issue', key, result, hash);
  if (result.risk === 'high') console.log(`DecisionDrift: ${key} drift risk HIGH (${result.findings.length} findings)`);
}

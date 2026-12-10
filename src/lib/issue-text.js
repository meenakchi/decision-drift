import { adfToText } from './adf.js';

/** Plain text view of a Jira issue payload used for evaluation. */
export function issueToText(issue) {
  const f = issue?.fields ?? {};
  const desc = f.description && typeof f.description === 'object' ? adfToText(f.description) : String(f.description ?? '');
  return [f.summary ?? '', desc, (f.labels ?? []).join(' ')].filter(Boolean).join('\n');
}

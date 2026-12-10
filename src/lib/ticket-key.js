const KEY_RE = /\b([A-Z][A-Z0-9]{1,9}-\d+)\b/;

/** Find a Jira issue key in PR title, source branch, or description. */
export function findIssueKey(...sources) {
  for (const s of sources) {
    const m = KEY_RE.exec(String(s ?? ''));
    if (m) return m[1];
  }
  return null;
}

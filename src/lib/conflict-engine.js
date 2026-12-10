import { compilePattern } from './pattern.js';

export const ENFORCED_STATUSES = new Set(['accepted', 'active', 'approved']);
const SEVERITY_WEIGHT = { high: 40, medium: 20, low: 5 };
const MAX_EVIDENCE = 5;
const SNIPPET_LEN = 200;

/** Added lines from a unified diff, with file path and new-file line numbers. */
export function addedLinesFromDiff(diff) {
  const out = [];
  let file = null;
  let line = 0;
  let inHunk = false;
  for (const raw of String(diff ?? '').split('\n')) {
    if (raw.startsWith('diff --git')) { inHunk = false; continue; }
    if (!inHunk && raw.startsWith('+++ ')) {
      file = raw.slice(4).replace(/^b\//, '').trim();
      continue;
    }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (h) { line = Number(h[1]); inHunk = true; continue; }
    if (!inHunk) continue;
    if (raw.startsWith('+')) { out.push({ file, line, content: raw.slice(1) }); line += 1; }
    else if (raw.startsWith(' ')) line += 1;
  }
  return out;
}

export function textToLines(text) {
  return String(text ?? '').split('\n').map((content, i) => ({ file: null, line: i + 1, content }));
}

const clip = (s) => (s.length > SNIPPET_LEN ? `${s.slice(0, SNIPPET_LEN)}…` : s);
const toEvidence = (l) => ({ file: l.file, line: l.line, snippet: clip(l.content.trim()) });

/**
 * Evaluate an artifact against decisions.
 * artifact: { kind: 'issue'|'pr'|'text', text?, diff? }
 */
export function evaluate(artifact, decisions) {
  const lines = artifact.diff ? addedLinesFromDiff(artifact.diff) : textToLines(artifact.text);
  const findings = [];

  for (const d of decisions) {
    if (!ENFORCED_STATUSES.has(d.status)) continue;
    for (const rule of d.rules ?? []) {
      const re = compilePattern(rule.pattern);
      if (!re) continue;

      if (rule.type === 'forbid') {
        const hits = lines.filter((l) => re.test(l.content));
        if (!hits.length) continue;
        findings.push(makeFinding(d, rule, rule.derived ? 'medium' : 'high', hits,
          rule.derived
            ? `Text matches "${rule.pattern}", a term derived from the decision statement (heuristic match).`
            : `Content matches forbidden pattern ${rule.pattern}.`));
      } else if (rule.type === 'require') {
        const when = rule.when ? compilePattern(rule.when) : null;
        if (!when) continue;
        const scoped = lines.filter((l) => when.test(l.content));
        if (!scoped.length) continue;
        if (lines.some((l) => re.test(l.content))) continue;
        findings.push(makeFinding(d, rule, 'high', scoped,
          `Change touches ${rule.when} but nothing matches required pattern ${rule.pattern}.`));
      }
    }
  }
  return summarize(findings, decisions.length);
}

function makeFinding(d, rule, severity, hits, explanation) {
  return {
    decisionId: d.id,
    decisionTitle: d.title,
    statement: d.statement,
    domain: d.domain,
    owner: d.owner,
    source: d.source,
    severity,
    ruleType: rule.type,
    pattern: rule.pattern,
    derived: Boolean(rule.derived),
    explanation,
    evidence: hits.slice(0, MAX_EVIDENCE).map(toEvidence),
  };
}

export function summarize(findings, decisionsChecked = 0) {
  const order = { high: 3, medium: 2, low: 1 };
  findings.sort((a, b) => order[b.severity] - order[a.severity]);
  const top = findings[0]?.severity;
  const score = Math.min(100, findings.reduce((s, f) => s + (SEVERITY_WEIGHT[f.severity] ?? 0), 0));
  return {
    risk: top ?? 'none',
    score,
    decisionsChecked,
    findings,
    evaluatedAt: new Date().toISOString(),
  };
}

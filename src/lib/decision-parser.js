import { adfToLines, findMacroNodes } from './adf.js';

export const MACRO_KEY = 'decision-macro';

const DOMAIN_KEYWORDS = {
  security: ['auth', 'oauth', 'token', 'encrypt', 'pii', 'secret', 'credential', 'tls', 'password', 'mfa', 'saml'],
  data: ['database', 'retention', 'schema', 'storage', 's3', 'backup', 'replica', 'warehouse'],
  architecture: ['service', 'api', 'endpoint', 'queue', 'monolith', 'microservice', 'event', 'gateway'],
  compliance: ['audit', 'gdpr', 'hipaa', 'pci', 'sox', 'retention', 'consent', 'regulat'],
};

export function inferDomain(text) {
  const t = text.toLowerCase();
  let best = 'general';
  let bestScore = 0;
  for (const [domain, words] of Object.entries(DOMAIN_KEYWORDS)) {
    const score = words.filter((w) => t.includes(w)).length;
    if (score > bestScore) { best = domain; bestScore = score; }
  }
  return best;
}

const FIELD_KEYS = ['decision', 'id', 'status', 'domain', 'owner', 'forbid', 'require', 'scope', 'rationale', 'supersedes'];
const LINE_RE = new RegExp(`^\\s*(?:[-*\\u2022]\\s*)?(${FIELD_KEYS.join('|')})\\s*[:\\uFF1A]\\s*(.*\\S)\\s*$`, 'i');

/** Parse the text convention: "Decision: ..." followed by Id/Status/Domain/Owner/Forbid/Require/Scope lines. */
export function parseDecisionLines(lines) {
  const out = [];
  let cur = null;
  for (const line of lines) {
    const m = LINE_RE.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2];
    if (key === 'decision') {
      if (cur) out.push(cur);
      cur = { statement: val, forbid: [], require: [] };
      continue;
    }
    if (!cur) continue;
    if (key === 'forbid' || key === 'require') cur[key].push(val);
    else cur[key] = val;
  }
  if (cur) out.push(cur);
  return out;
}

const NEG_RE =
  /\b(?:never|must not|shall not|do not|don't|prohibit(?:s|ed)?|ban(?:s|ned)?|deprecate|disallow(?:ed)?|no longer (?:use|allow))\s+(?:to\s+)?(?:use\s+|using\s+|store\s+|storing\s+)?([^.;,\n]{3,60}?)(?=\s+(?:by|in|on|before|after|until|from)\b|[.;,\n]|$)/gi;

/** Weak, heuristic rules derived from the statement when no explicit patterns exist. */
export function deriveRules(statement) {
  const rules = [];
  for (const m of statement.matchAll(NEG_RE)) {
    const phrase = m[1].trim();
    if (phrase.length >= 3) rules.push({ type: 'forbid', pattern: phrase, derived: true });
  }
  return rules;
}

const slug = (s) => String(s).trim().replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
const truncate = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const optionValue = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v);
const toArray = (v) =>
  (Array.isArray(v) ? v : String(v ?? '').split('\n')).map((s) => String(s).trim()).filter(Boolean);

export function normalizeDecision(raw, ctx = {}, index = 0) {
  const statement = String(raw.statement ?? '').trim();
  if (!statement) return null;
  const id = slug(raw.id || `${ctx.pageId ?? 'manual'}-${index + 1}`);
  const rules = [
    ...toArray(raw.forbid).map((pattern) => ({ type: 'forbid', pattern, derived: false })),
    ...toArray(raw.require).map((pattern) => ({ type: 'require', pattern, when: raw.scope ? String(raw.scope) : null, derived: false })),
  ];
  if (!rules.length) rules.push(...deriveRules(statement));
  return {
    id,
    title: truncate(statement, 90),
    statement,
    status: String(optionValue(raw.status) || 'accepted').toLowerCase(),
    domain: String(optionValue(raw.domain) || inferDomain(statement)).toLowerCase(),
    owner: raw.owner || null,
    rationale: raw.rationale || null,
    supersedes: raw.supersedes || null,
    rules,
    source: {
      pageId: ctx.pageId ?? null,
      pageTitle: ctx.pageTitle ?? null,
      url: ctx.url ?? null,
      authorId: ctx.authorId ?? null,
      version: ctx.version ?? null,
    },
    updatedAt: ctx.now ?? new Date().toISOString(),
  };
}

/** Extract all decisions from a Confluence ADF body: macro nodes first, then the text convention. */
export function extractDecisionsFromAdf(adf, ctx = {}) {
  const raws = [];
  for (const node of findMacroNodes(adf, MACRO_KEY)) {
    const p = node.attrs?.parameters ?? {};
    const cfg = p.guestParams ?? p.macroParams ?? p;
    if (cfg && (cfg.statement || cfg.decision)) raws.push({ ...cfg, statement: cfg.statement ?? cfg.decision });
  }
  raws.push(...parseDecisionLines(adfToLines(adf)));

  const seen = new Set();
  const out = [];
  raws.forEach((raw, i) => {
    const d = normalizeDecision(raw, ctx, i);
    if (d && !seen.has(d.id)) { seen.add(d.id); out.push(d); }
  });
  return out;
}

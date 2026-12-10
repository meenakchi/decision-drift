// Realistic FinTech decision set for demos and tests. Loaded by the seed web trigger.
const src = (title) => ({ pageId: 'seed', pageTitle: title, url: null, authorId: null, version: 1 });
const now = '2026-01-01T00:00:00.000Z';

export const SEED_DECISIONS = [
  {
    id: 'DEC-401', title: 'No PII in unencrypted S3 buckets',
    statement: 'We will never store PII in unencrypted S3 buckets.',
    status: 'accepted', domain: 'security', owner: 'Data Protection Office',
    rules: [
      { type: 'forbid', pattern: '/server_?side_?encryption\\w*\\s*[:=]\\s*[\'"]?(none|false|disabled)/i', derived: false },
      { type: 'forbid', pattern: '/BlockPublicAcls\\s*[:=]\\s*(false|0)/i', derived: false },
    ],
    source: src('Storage Security Standard'), updatedAt: now,
  },
  {
    id: 'DEC-402', title: 'Deprecate Legacy Auth Token v1 by Q4',
    statement: 'Deprecate Legacy Auth Token v1 by Q4. No new code may issue or accept v1 tokens.',
    status: 'accepted', domain: 'security', owner: 'Identity Platform',
    rules: [
      { type: 'forbid', pattern: '/(legacy[-_ ]?auth[-_ ]?token|auth[-_ ]?token[-_ ]?v1|X-Auth-Token-V1)/i', derived: false },
    ],
    source: src('Auth Modernisation ADR'), updatedAt: now,
  },
  {
    id: 'DEC-403', title: 'All API endpoints must use OAuth 2.1',
    statement: 'All API endpoints must use OAuth 2.1.',
    status: 'accepted', domain: 'security', owner: 'Identity Platform',
    rules: [
      {
        type: 'require',
        pattern: '/(requireOAuth|oauth2?Middleware|@RequiresOAuth|authorizeScopes)/i',
        when: '/\\b(app|router)\\.(get|post|put|patch|delete)\\s*\\(/',
        derived: false,
      },
    ],
    source: src('API Security Standard'), updatedAt: now,
  },
  {
    id: 'DEC-404', title: 'No direct access to the payments database',
    statement: 'Services must not connect directly to the payments database; use the Payments API.',
    status: 'accepted', domain: 'architecture', owner: 'Payments Platform',
    rules: [{ type: 'forbid', pattern: '/payments-db\\.internal|jdbc:[a-z]+:\\/\\/[^\\s\'"]*payments-db/i', derived: false }],
    source: src('Service Boundaries ADR'), updatedAt: now,
  },
  {
    id: 'DEC-405', title: 'Never log sensitive customer fields',
    statement: 'Never log SSNs, card numbers or passwords.',
    status: 'accepted', domain: 'compliance', owner: 'Security Engineering',
    rules: [{ type: 'forbid', pattern: '/(log|logger|console)\\.(info|debug|warn|error|log)\\([^)]*(ssn|cardNumber|pan\\b|password)/i', derived: false }],
    source: src('Logging Standard'), updatedAt: now,
  },
  {
    id: 'DEC-406', title: 'Customer data retention capped at 7 years',
    statement: 'Customer records are retained for at most 7 years.',
    status: 'accepted', domain: 'compliance', owner: 'Compliance',
    rules: [{ type: 'forbid', pattern: '/retention(Days)?\\s*[:=]\\s*([3-9]\\d{3}|\\d{5,})\\b/i', derived: false }],
    source: src('Retention Policy'), updatedAt: now,
  },
];

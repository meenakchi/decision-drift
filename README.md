# DecisionDrift

Forge app that turns Confluence decisions into enforceable rules and checks Jira issues and Bitbucket pull requests against them. Exposes the same checks through a Rovo agent and an MCP endpoint.

## Layout

```
manifest.yml                     modules, scopes, resources
prompts/sentinel.txt             Rovo agent prompt
src/index.js                     all function entrypoints (manifest handlers point here)
src/lib/                         pure logic, no Forge imports, unit tested
  adf.js                         ADF -> text/lines, macro node lookup, text -> ADF
  decision-parser.js             Confluence page -> normalized decisions (macro + text convention)
  conflict-engine.js             decisions x (text | unified diff) -> findings, risk, evidence
  pattern.js                     safe regex/literal compilation
  mcp-core.js                    MCP JSON-RPC 2.0 logic
  pr-ref.js, ticket-key.js, ...  PR/issue helpers
  seed-data.js                   six FinTech demo decisions
  store.js                       Forge KVS persistence (decisions, evaluations)
src/integrations/                Confluence, Jira, Bitbucket REST + Teamwork Graph adapter
src/handlers/                    triggers, UI resolver, Rovo actions, MCP + seed web triggers
src/frontend/                    UI Kit: Decision macro, Jira issue panel, Bitbucket PR card
test/                            node:test suites (19 tests)
seed/demo-artifacts.md           demo page, ticket, diff, MCP call
```

## Setup

```
npm install
npm i -g @forge/cli          # if not installed
forge login
forge register               # writes your app id into manifest.yml
forge deploy -e development
forge install -e development # Jira, Confluence, Bitbucket (one install per product)
forge variables set --encrypt MCP_TOKEN <secret>   # optional, protects the MCP endpoint
forge webtrigger -e development                    # prints URLs for mcp-endpoint and seed-endpoint
```

Load demo decisions: `curl -X POST <seed-endpoint-url>`.
Run locally against the dev site: `forge tunnel`. Unit tests: `npm test`.

After any manifest scope or module change: `forge deploy` then `forge install --upgrade`.

## Flow

1. Confluence page created/updated -> `onConfluencePage` parses decisions -> KVS (`decision:*`) -> `registerDecisionEntity` (TWG adapter).
2. Jira issue created/updated -> `onJiraIssue` evaluates ticket text -> KVS (`eval:issue:*`). The issue panel re-evaluates live on open.
3. Bitbucket PR created/updated -> `onBitbucketPullRequest` fetches the diff, evaluates only added lines (file + line numbers) -> KVS (`eval:pr:*`). The PR card shows the result.
4. Rovo agent `DecisionSentinel` calls the actions in `manifest.yml` (check, list, find owner, comment, create sub-task).
5. MCP endpoint (`mcp-endpoint` web trigger) serves `list_decisions`, `get_decision`, `check_against_decisions`.

## Decision format

Macro fields or text lines. `Forbid` and `Require` take `/regex/flags` or a literal (case-insensitive). `Require` fires only when `Scope` matches and the required pattern is absent. If no patterns are given, weak rules are derived from negative phrasing in the statement and reported as medium severity.

## Status: implemented vs. not verified vs. stubbed

Implemented and unit tested (`npm test`): parser, derived rules, conflict engine, diff line mapping, MCP protocol logic, PR/issue key helpers.

`forge lint` could not complete in the build environment (it requires login). The manifest parses and the prompt resource resolves locally; schema validation did not run. Written but not run against a live Forge site (verify with `forge lint`, `forge deploy`, `forge tunnel`):
- Manifest module names and fields: `rovo:agent`, `action`, `bitbucket:repoPullRequestCard`, trigger event names `avi:bitbucket:*:pullrequest`, `nodejs22.x` runtime. If the hackathon docs use `rovo:action` instead of `action`, rename it.
- Macro ADF shape: decisions are read from `attrs.parameters.guestParams` (fallback `macroParams`). Confirm by logging a saved page's ADF.
- Bitbucket event payload and UI context shapes (`src/lib/pr-ref.js` reads them defensively; adjust once you see real payloads).
- `@forge/kvs` query API usage in `src/lib/store.js`.
- Rovo action payload shape: handlers read inputs from top-level keys of `payload`.
- UI Kit component props (`Lozenge isBold`, `Inline spread`, `CodeBlock`).
- Dependency versions in `package.json`.

Stubbed:
- Teamwork Graph: `src/integrations/twg.js` has `registerDecisionEntity` and `getDecisionRelationships` as no-ops marked `TODO(TWG-1/2)`. `resolveOwners` uses decision author/owner, Jira assignee/reporter and an optional owner map. Required for the TWG bonus: ingest decisions as graph entities and query relationships.
- MCP: implemented as JSON-RPC over a Forge web trigger. If the Forge platform offers a dedicated MCP server module for the bonus category, move `src/lib/mcp-core.js` behind it unchanged.
- Rovo agent LLM reasoning: the agent uses the engine through actions; no Forge LLM calls are made.
- Atlassian "Assignable agent" wiring (agent assignable on Jira issues) is not configured; check the Forge Remote Agents / assignable agent docs referenced in the Codegeist page.

## Known engine limits

- Pattern matching is lexical. A ticket that says "do not use X-Auth-Token-V1" still matches the forbid pattern.
- Derived rules are literal phrases and are noisy by design (medium severity).
- Only added diff lines are evaluated; removed and context lines are ignored.
- Evaluations are skipped when the content hash is unchanged. Editing a decision does not re-evaluate existing issues until they change or the panel is opened.

## Roadmap mapping (Dec 11 - Dec 23)

| Days | Work | Starting point in repo |
|---|---|---|
| 1-3 | Deploy, verify triggers, TWG ingestion/query | `src/integrations/twg.js`, `confluence-trigger.js` |
| 4-6 | Issue panel and PR card against real payloads | `src/frontend/*`, `ui-resolver.js`, `pr-ref.js` |
| 7-8 | Rovo agent, assignable setup, MCP hardening | `manifest.yml`, `rovo-actions.js`, `mcp.js` |
| 9-10 | Demo workspace, edge cases | `seed/`, `seed-data.js` |
| 11-12 | Video, Marketplace/installation link, Devpost submission | - |

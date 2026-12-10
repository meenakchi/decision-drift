// Teamwork Graph adapter.
//
// Everything that touches the graph goes through this file so the rest of the app does not care
// how the graph is reached. The baseline below uses data already available to the app
// (decision source page author, decision owner, Jira assignee/reporter, a configurable owner map).
//
// TODO(TWG-1): ingest each decision as a custom graph entity and link it to the Confluence page,
//              the Jira issues/epics that reference it, and the Bitbucket repos it constrains.
// TODO(TWG-2): replace resolveOwners() fallbacks with TWG relationship queries
//              (decision -> authored-by, issue -> assigned-to, repo -> owned-by).

import { getOwnerMap } from '../lib/store.js';

export async function registerDecisionEntity(decision) {
  // TODO(TWG-1): call the Teamwork Graph ingestion API here.
  return { registered: false, reason: 'TWG ingestion not wired yet', decisionId: decision.id };
}

export async function getDecisionRelationships(decisionId) {
  // TODO(TWG-2): query the graph for linked pages, epics, repos.
  return { decisionId, pages: [], epics: [], repos: [] };
}

/**
 * Who should be told about a drift finding.
 * issue: Jira issue payload (optional), repo: "workspace/repo" (optional)
 */
export async function resolveOwners({ decision, issue = null, repo = null }) {
  const people = [];
  if (decision?.source?.authorId) people.push({ role: 'decision-author', accountId: decision.source.authorId });
  if (decision?.owner) people.push({ role: 'decision-owner', name: decision.owner });
  if (issue?.fields?.assignee) people.push({ role: 'issue-assignee', accountId: issue.fields.assignee.accountId, name: issue.fields.assignee.displayName });
  if (issue?.fields?.reporter) people.push({ role: 'issue-reporter', accountId: issue.fields.reporter.accountId, name: issue.fields.reporter.displayName });
  if (repo) {
    const map = await getOwnerMap();
    if (map[repo]) people.push({ role: 'code-owner', ...map[repo] });
  }
  return people;
}

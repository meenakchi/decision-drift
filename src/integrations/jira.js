import api, { route } from '@forge/api';
import { textToAdf } from '../lib/adf.js';

async function jira(path, init) {
  const res = await api.asApp().requestJira(path, init);
  if (!res.ok) throw new Error(`Jira ${init?.method ?? 'GET'} failed: ${res.status} ${await res.text()}`);
  return res;
}

export async function getIssue(key) {
  const res = await jira(route`/rest/api/3/issue/${key}?fields=summary,description,labels,assignee,reporter,project,issuetype`);
  return res.json();
}

export async function addComment(key, text) {
  const res = await jira(route`/rest/api/3/issue/${key}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ body: textToAdf(text) }),
  });
  return res.json();
}

export async function createSubtask(parentKey, summary, details) {
  const parent = await getIssue(parentKey);
  const projectKey = parent.fields.project.key;
  const projRes = await jira(route`/rest/api/3/project/${projectKey}`);
  const project = await projRes.json();
  const subtaskType = (project.issueTypes ?? []).find((t) => t.subtask);
  if (!subtaskType) throw new Error(`Project ${projectKey} has no sub-task issue type`);
  const res = await jira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        parent: { key: parentKey },
        issuetype: { id: subtaskType.id },
        summary,
        description: textToAdf(details),
      },
    }),
  });
  return res.json();
}

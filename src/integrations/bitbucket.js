import api, { route } from '@forge/api';

export async function getPullRequest(workspace, repo, id) {
  const res = await api
    .asApp()
    .requestBitbucket(route`/2.0/repositories/${workspace}/${repo}/pullrequests/${id}`);
  if (!res.ok) throw new Error(`Bitbucket getPullRequest failed: ${res.status}`);
  return res.json();
}

export async function getPullRequestDiff(workspace, repo, id) {
  const res = await api
    .asApp()
    .requestBitbucket(route`/2.0/repositories/${workspace}/${repo}/pullrequests/${id}/diff`);
  if (!res.ok) throw new Error(`Bitbucket getPullRequestDiff failed: ${res.status}`);
  return res.text();
}

/** Extract a PR reference from a Bitbucket trigger event. Payload shape is read defensively. */
export function prRefFromEvent(event) {
  const pr = event?.pullrequest ?? event?.pullRequest ?? event?.data?.pullrequest ?? null;
  const fullName = pr?.destination?.repository?.full_name ?? event?.repository?.full_name ?? null;
  let workspace = event?.workspace?.slug ?? null;
  let repo = event?.repository?.slug ?? null;
  if (fullName?.includes('/')) [workspace, repo] = fullName.split('/');
  return {
    workspace,
    repo,
    id: pr?.id ?? event?.pullrequestId ?? null,
    title: pr?.title ?? '',
    branch: pr?.source?.branch?.name ?? '',
    description: pr?.description ?? '',
  };
}

/** Extract a PR reference from the Bitbucket UI extension context. Shape is read defensively. */
export function prRefFromUiContext(context) {
  const ext = context?.extension ?? {};
  const pr = ext.pullRequest ?? ext.pullrequest ?? {};
  const fullName = ext.repository?.fullName ?? ext.repository?.full_name ?? null;
  let workspace = ext.workspace?.slug ?? null;
  let repo = ext.repository?.slug ?? null;
  if (fullName?.includes('/')) [workspace, repo] = fullName.split('/');
  return { workspace, repo, id: pr.id ?? null };
}

export const prKey = ({ workspace, repo, id }) => `${workspace}/${repo}#${id}`;

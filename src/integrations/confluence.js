import api, { route } from '@forge/api';

export async function getPage(pageId) {
  const res = await api
    .asApp()
    .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format`, {
      headers: { Accept: 'application/json' },
    });
  if (!res.ok) throw new Error(`Confluence getPage ${pageId} failed: ${res.status}`);
  const page = await res.json();
  const raw = page.body?.atlas_doc_format?.value;
  return {
    id: page.id,
    title: page.title,
    authorId: page.authorId ?? null,
    version: page.version?.number ?? null,
    url: page._links?.webui && page._links?.base ? `${page._links.base}${page._links.webui}` : null,
    adf: raw ? JSON.parse(raw) : { type: 'doc', content: [] },
  };
}

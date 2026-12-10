import { kvs, WhereConditions } from '@forge/kvs';

const safe = (s) => String(s).replace(/[^a-zA-Z0-9:._-]/g, '-');
const DECISION = 'decision:';
const PAGE = 'page:';
const EVAL = 'eval:';
const OWNERS = 'config:owners';

async function queryAll(prefix) {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const res = await q.getMany();
    out.push(...res.results.map((r) => r.value));
    cursor = res.nextCursor;
  } while (cursor);
  return out;
}

export async function listDecisions() {
  return queryAll(DECISION);
}

export async function getDecision(id) {
  return (await kvs.get(DECISION + safe(id))) ?? null;
}

export async function saveDecisions(decisions) {
  for (const d of decisions) await kvs.set(DECISION + safe(d.id), d);
}

/** Replace the set of decisions that belong to a page; deletes ones no longer present. */
export async function syncPageDecisions(pageId, decisions) {
  const key = PAGE + safe(pageId);
  const previous = (await kvs.get(key)) ?? [];
  if (!decisions.length && !previous.length) return { upserted: 0, removed: 0 };
  const nextIds = new Set(decisions.map((d) => safe(d.id)));
  for (const oldId of previous) if (!nextIds.has(oldId)) await kvs.delete(DECISION + oldId);
  await saveDecisions(decisions);
  await kvs.set(key, [...nextIds]);
  return { upserted: decisions.length, removed: previous.filter((i) => !nextIds.has(i)).length };
}

export async function saveEvaluation(kind, ref, result, contentHash = null) {
  await kvs.set(EVAL + kind + ':' + safe(ref), { ...result, contentHash });
}

export async function getEvaluation(kind, ref) {
  return (await kvs.get(EVAL + kind + ':' + safe(ref))) ?? null;
}

/** Optional owner map: { "<repo-or-component>": { accountId, name } } used by the TWG adapter fallback. */
export async function getOwnerMap() {
  return (await kvs.get(OWNERS)) ?? {};
}
export async function setOwnerMap(map) {
  await kvs.set(OWNERS, map);
}

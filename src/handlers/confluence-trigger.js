import { getPage } from '../integrations/confluence.js';
import { registerDecisionEntity } from '../integrations/twg.js';
import { extractDecisionsFromAdf } from '../lib/decision-parser.js';
import { syncPageDecisions } from '../lib/store.js';

export async function onConfluencePage(event) {
  const pageId = event?.content?.id ?? event?.page?.id ?? event?.id;
  if (!pageId) return;
  if (event?.content?.type && event.content.type !== 'page') return;

  const page = await getPage(pageId);
  const decisions = extractDecisionsFromAdf(page.adf, {
    pageId: page.id,
    pageTitle: page.title,
    url: page.url,
    authorId: page.authorId,
    version: page.version,
  });
  const result = await syncPageDecisions(page.id, decisions);
  for (const d of decisions) await registerDecisionEntity(d);
  if (decisions.length || result.removed) {
    console.log(`DecisionDrift: page ${page.id} -> ${result.upserted} upserted, ${result.removed} removed`);
  }
}

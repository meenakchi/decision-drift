import { SEED_DECISIONS } from '../lib/seed-data.js';
import { saveDecisions } from '../lib/store.js';

export async function seedHandler(req) {
  if (req.method && req.method !== 'POST') {
    return { statusCode: 405, headers: { 'Content-Type': ['application/json'] }, body: '{"error":"POST only"}' };
  }
  await saveDecisions(SEED_DECISIONS);
  return {
    statusCode: 200,
    headers: { 'Content-Type': ['application/json'] },
    body: JSON.stringify({ seeded: SEED_DECISIONS.map((d) => d.id) }),
  };
}

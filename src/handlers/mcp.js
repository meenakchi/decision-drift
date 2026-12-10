import { evaluate } from '../lib/conflict-engine.js';
import { handleRpc } from '../lib/mcp-core.js';
import { getDecision, listDecisions } from '../lib/store.js';

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': ['application/json'] },
  body: body === undefined ? '' : JSON.stringify(body),
});

const header = (req, name) => {
  const v = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(v) ? v[0] : v;
};

export async function mcpHandler(req) {
  // Set with: forge variables set --encrypt MCP_TOKEN <secret>
  const token = process.env.MCP_TOKEN;
  if (token && header(req, 'authorization') !== `Bearer ${token}`) return json(401, { error: 'unauthorized' });
  if (req.method && req.method !== 'POST') return json(405, { error: 'POST only' });

  let msg;
  try { msg = JSON.parse(req.body || '{}'); } catch { return json(400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }

  const deps = { listDecisions, getDecision, evaluate };
  if (Array.isArray(msg)) {
    const out = (await Promise.all(msg.map((m) => handleRpc(m, deps)))).filter(Boolean);
    return out.length ? json(200, out) : json(202);
  }
  const res = await handleRpc(msg, deps);
  return res ? json(200, res) : json(202);
}

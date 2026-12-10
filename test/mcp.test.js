import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRpc } from '../src/lib/mcp-core.js';
import { evaluate } from '../src/lib/conflict-engine.js';
import { SEED_DECISIONS } from '../src/lib/seed-data.js';

const deps = {
  listDecisions: async () => SEED_DECISIONS,
  getDecision: async (id) => SEED_DECISIONS.find((d) => d.id === id) ?? null,
  evaluate,
};
const call = (method, params) => handleRpc({ jsonrpc: '2.0', id: 1, method, params }, deps);

test('initialize and tools/list', async () => {
  const init = await call('initialize', {});
  assert.equal(init.result.serverInfo.name, 'decision-drift');
  const list = await call('tools/list');
  assert.deepEqual(list.result.tools.map((t) => t.name), ['list_decisions', 'get_decision', 'check_against_decisions']);
});

test('notifications return null', async () => {
  assert.equal(await handleRpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, deps), null);
});

test('check_against_decisions flags a violation', async () => {
  const res = await call('tools/call', { name: 'check_against_decisions', arguments: { text: 'use X-Auth-Token-V1 header for login' } });
  const body = JSON.parse(res.result.content[0].text);
  assert.equal(body.risk, 'high');
  assert.equal(body.findings[0].decisionId, 'DEC-402');
});

test('list_decisions filters by domain; get_decision handles unknown id', async () => {
  const list = await call('tools/call', { name: 'list_decisions', arguments: { domain: 'compliance' } });
  assert.deepEqual(JSON.parse(list.result.content[0].text).map((d) => d.id), ['DEC-405', 'DEC-406']);
  const missing = await call('tools/call', { name: 'get_decision', arguments: { id: 'nope' } });
  assert.equal(missing.result.isError, true);
});

test('unknown method returns JSON-RPC error', async () => {
  assert.equal((await call('bogus')).error.code, -32601);
});

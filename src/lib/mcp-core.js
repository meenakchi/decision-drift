// Transport-agnostic MCP (JSON-RPC 2.0) logic. Handlers inject storage + engine.
export const PROTOCOL_VERSION = '2025-03-26';

export const TOOLS = [
  {
    name: 'list_decisions',
    description: 'List recorded organizational decisions. Optionally filter by domain or status.',
    inputSchema: {
      type: 'object',
      properties: { domain: { type: 'string' }, status: { type: 'string' } },
    },
  },
  {
    name: 'get_decision',
    description: 'Get one decision by id, including rules, owner and source page.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
  },
  {
    name: 'check_against_decisions',
    description:
      'Check a plan, code snippet or unified diff against all active decisions before writing or pushing code. Returns violations with evidence.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string' }, diff: { type: 'string' } },
    },
  },
];

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const err = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
const textResult = (data, isError = false) => ({
  content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }],
  isError,
});

/** deps: { listDecisions(), getDecision(id), evaluate(artifact, decisions) } */
export async function handleRpc(msg, deps) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return err(msg?.id ?? null, -32600, 'Invalid request');
  const { id, method, params = {} } = msg;
  if (id === undefined) return null; // notification

  switch (method) {
    case 'initialize':
      return ok(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'decision-drift', version: '0.1.0' },
      });
    case 'ping':
      return ok(id, {});
    case 'tools/list':
      return ok(id, { tools: TOOLS });
    case 'tools/call':
      return ok(id, await callTool(params.name, params.arguments ?? {}, deps));
    default:
      return err(id, -32601, `Method not found: ${method}`);
  }
}

async function callTool(name, args, deps) {
  try {
    if (name === 'list_decisions') {
      let list = await deps.listDecisions();
      if (args.domain) list = list.filter((d) => d.domain === String(args.domain).toLowerCase());
      if (args.status) list = list.filter((d) => d.status === String(args.status).toLowerCase());
      return textResult(list.map(({ id, title, domain, status, owner, source }) => ({ id, title, domain, status, owner, pageUrl: source?.url })));
    }
    if (name === 'get_decision') {
      const d = await deps.getDecision(String(args.id ?? ''));
      return d ? textResult(d) : textResult(`No decision with id ${args.id}`, true);
    }
    if (name === 'check_against_decisions') {
      if (!args.text && !args.diff) return textResult('Provide "text" or "diff".', true);
      const decisions = await deps.listDecisions();
      return textResult(deps.evaluate({ kind: 'text', text: args.text, diff: args.diff }, decisions));
    }
    return textResult(`Unknown tool: ${name}`, true);
  } catch (e) {
    return textResult(`Tool failed: ${e.message}`, true);
  }
}

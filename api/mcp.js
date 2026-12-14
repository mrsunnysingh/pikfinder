// api/mcp.js — POST /api/mcp & GET /api/mcp
// Model Context Protocol (MCP) JSON-RPC 2.0 over HTTP endpoint for PikFinder.
// Allows remote agents, web applications, and testing tools to query PikFinder tools.

import { guardMethod, applyCors, json } from './_lib/http.js';
import { rateLimit, clientIp } from './_lib/ratelimit.js';
import { MCP_TOOLS, handleToolCall } from '../scripts/mcp-server.mjs';

const PROTOCOL_VERSION = '2024-11-05';
const SERVER_INFO = {
  name: 'pikfinder-mcp',
  version: '1.0.0',
};

export default async function handler(req, res) {
  applyCors(req, res, { anyOrigin: true });

  const ip = clientIp(req);
  const rl = rateLimit(ip, { limit: 60, windowMs: 60_000 });
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(Math.ceil(rl.resetMs / 1000)));
    return json(res, 429, {
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Rate limit exceeded. Try again in 60s.' },
      id: null,
    });
  }

  // GET: Server descriptor and documentation
  if (req.method === 'GET') {
    return json(res, 200, {
      status: 'ok',
      protocol: 'model-context-protocol',
      protocolVersion: PROTOCOL_VERSION,
      server: SERVER_INFO,
      transports: {
        stdio: {
          supported: true,
          command: 'node scripts/mcp-server.mjs',
          npmScript: 'npm run mcp',
        },
        http: {
          supported: true,
          endpoint: '/api/mcp',
          protocol: 'JSON-RPC 2.0',
        },
      },
      toolsCount: MCP_TOOLS.length,
      tools: MCP_TOOLS,
    });
  }

  // POST: JSON-RPC 2.0 execution
  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return json(res, 400, {
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error: Invalid JSON payload' },
        });
      }
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json(res, 400, {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid Request: Object expected' },
      });
    }

    const { id = null, method, params = {} } = body;

    if (!method || typeof method !== 'string') {
      return json(res, 400, {
        jsonrpc: '2.0',
        id,
        error: { code: -32600, message: 'Invalid Request: "method" must be a string' },
      });
    }

    try {
      switch (method) {
        case 'initialize': {
          return json(res, 200, {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {
                tools: {},
              },
              serverInfo: SERVER_INFO,
            },
          });
        }

        case 'tools/list': {
          return json(res, 200, {
            jsonrpc: '2.0',
            id,
            result: {
              tools: MCP_TOOLS,
            },
          });
        }

        case 'tools/call': {
          const { name, arguments: toolArgs = {} } = params;
          if (!name || typeof name !== 'string') {
            return json(res, 400, {
              jsonrpc: '2.0',
              id,
              error: { code: -32602, message: 'Invalid params: "name" is required' },
            });
          }

          const toolResult = await handleToolCall(name, toolArgs);
          return json(res, 200, {
            jsonrpc: '2.0',
            id,
            result: toolResult,
          });
        }

        case 'ping': {
          return json(res, 200, {
            jsonrpc: '2.0',
            id,
            result: {},
          });
        }

        default: {
          return json(res, 404, {
            jsonrpc: '2.0',
            id,
            error: { code: -32601, message: `Method not found: "${method}"` },
          });
        }
      }
    } catch (err) {
      console.error('[api/mcp] error handling method', method, err);
      const code = err.code || -32603;
      return json(res, 500, {
        jsonrpc: '2.0',
        id,
        error: {
          code,
          message: err.message || 'Internal MCP server error',
        },
      });
    }
  }

  return json(res, 405, { error: 'method_not_allowed' });
}

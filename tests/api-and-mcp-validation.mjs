/**
 * Automated test suite for PikFinder MCP, Public API v1 & Endpoints
 */

import mcpHandler from '../api/mcp.js';
import healthHandler from '../api/_lib/v1/health.js';
import searchHandler from '../api/_lib/v1/search.js';
import imagesHandler from '../api/_lib/v1/images.js';
import sourcesHandler from '../api/_lib/v1/sources.js';
import keysHandler from '../api/_lib/v1/keys.js';
import { handleToolCall } from '../scripts/mcp-server.mjs';

function mockReqRes(method, { url = '/', query = {}, body = null, headers = {} } = {}) {
  let statusCode = 200;
  const resHeaders = {};
  let bodyOut = null;

  const res = {
    setHeader: (k, v) => { resHeaders[k.toLowerCase()] = v; },
    getHeader: (k) => resHeaders[k.toLowerCase()],
    status: (code) => {
      statusCode = code;
      return {
        send: (data) => {
          bodyOut = typeof data === 'string' ? JSON.parse(data) : data;
          return res;
        },
        end: () => res,
        json: (data) => {
          bodyOut = data;
          return res;
        },
      };
    },
  };

  const req = {
    method,
    url,
    query,
    body,
    headers: { 'x-forwarded-for': '127.0.0.1', ...headers },
  };

  return { req, res, getResult: () => ({ status: statusCode, headers: resHeaders, body: bodyOut }) };
}

async function runTests() {
  console.log('--- STARTING PIKFINDER API & MCP VALIDATION ---');
  let failures = 0;

  const assert = (condition, msg) => {
    if (!condition) {
      console.error(`  FAIL: ${msg}`);
      failures++;
    } else {
      console.log(`  PASS: ${msg}`);
    }
  };

  // 1. GET /api/v1/health
  console.log('\n1. Testing GET /api/v1/health:');
  const h = mockReqRes('GET');
  await healthHandler(h.req, h.res);
  const hRes = h.getResult();
  assert(hRes.status === 200, 'Health returns status 200');
  assert(hRes.body.ok === true, 'Health body.ok === true');
  assert(hRes.body.providers.photo.includes('openverse'), 'Openverse is in active photo providers');

  // 2. GET /api/v1/sources
  console.log('\n2. Testing GET /api/v1/sources:');
  const s = mockReqRes('GET');
  await sourcesHandler(s.req, s.res);
  const sRes = s.getResult();
  assert(sRes.status === 200, 'Sources returns status 200');
  assert(sRes.body.sources.length === 5, 'Found 5 documented sources');

  // 3. POST /api/v1/keys & GET verification
  console.log('\n3. Testing POST /api/v1/keys & Verification:');
  const kPost = mockReqRes('POST');
  await keysHandler(kPost.req, kPost.res);
  const kPostRes = kPost.getResult();
  assert(kPostRes.status === 201, 'POST /api/v1/keys returns status 201 Created');
  assert(kPostRes.body.apiKey.startsWith('pk_live_'), 'Key starts with pk_live_');

  const kGet = mockReqRes('GET', { query: { key: kPostRes.body.apiKey } });
  await keysHandler(kGet.req, kGet.res);
  const kGetRes = kGet.getResult();
  assert(kGetRes.body.valid === true, 'Generated key validates successfully');

  const kInvalid = mockReqRes('GET', { query: { key: 'pk_live_fake_key_123' } });
  await keysHandler(kInvalid.req, kInvalid.res);
  assert(kInvalid.getResult().body.valid === false, 'Tampered key correctly fails validation');

  // 4. GET /api/v1/search (valid query)
  console.log('\n4. Testing GET /api/v1/search (Valid Query):');
  const searchValid = mockReqRes('GET', { query: { q: 'abstract 3d', per_page: '3' } });
  await searchHandler(searchValid.req, searchValid.res);
  const searchRes = searchValid.getResult();
  assert(searchRes.status === 200, 'Search returns 200 OK');
  assert(searchRes.body.count > 0, `Search returns ${searchRes.body.count} items`);
  assert(searchRes.headers['x-ratelimit-limit'] === '30', 'X-RateLimit-Limit is 30 for anonymous');

  // 5. GET /api/v1/search with API Key
  console.log('\n5. Testing GET /api/v1/search with Bearer Key:');
  const searchAuth = mockReqRes('GET', {
    query: { q: 'design studio', per_page: '2' },
    headers: { authorization: `Bearer ${kPostRes.body.apiKey}` },
  });
  await searchHandler(searchAuth.req, searchAuth.res);
  assert(searchAuth.getResult().headers['x-ratelimit-limit'] === '120', 'X-RateLimit-Limit elevated to 120 with key');

  // 6. GET /api/v1/search (invalid/missing query)
  console.log('\n6. Testing GET /api/v1/search (Invalid / Missing Query):');
  const searchMissing = mockReqRes('GET', { query: {} });
  await searchHandler(searchMissing.req, searchMissing.res);
  assert(searchMissing.getResult().status === 400, 'Missing query returns 400 Bad Request');
  assert(searchMissing.getResult().body.error === 'invalid_query', 'Error is invalid_query');

  // 7. GET /api/v1/images
  console.log('\n7. Testing GET /api/v1/images (Metadata Lookup):');
  const imgMeta = mockReqRes('GET', { query: { id: 'wikimedia:601236' } });
  await imagesHandler(imgMeta.req, imgMeta.res);
  const imgRes = imgMeta.getResult();
  assert(imgRes.status === 200, 'Images returns 200 OK');
  assert(imgRes.body.source === 'Wikimedia Commons', 'Image source resolved to Wikimedia Commons');
  assert(Boolean(imgRes.body.attribution?.markdown), 'Attribution markdown generated');

  // 8. MCP Tools Call & Error Validation
  console.log('\n8. Testing MCP Tools Error Handling:');
  try {
    await handleToolCall('search_images', { query: '' });
    assert(false, 'Expected search_images to throw on empty query');
  } catch (err) {
    assert(true, `search_images threw expected error: ${err.message}`);
  }

  try {
    await handleToolCall('unknown_tool', {});
    assert(false, 'Expected unknown tool to throw');
  } catch (err) {
    assert(true, `unknown_tool threw expected error: ${err.message}`);
  }

  // 9. MCP JSON-RPC 2.0 Handler
  console.log('\n9. Testing MCP JSON-RPC 2.0 Endpoint (/api/mcp):');
  const mcpGet = mockReqRes('GET');
  await mcpHandler(mcpGet.req, mcpGet.res);
  assert(mcpGet.getResult().body.server.name === 'pikfinder-mcp', 'GET /api/mcp returns server name pikfinder-mcp');
  assert(mcpGet.getResult().body.toolsCount === 4, 'GET /api/mcp lists 4 tools');

  const mcpCall = mockReqRes('POST', {
    body: {
      jsonrpc: '2.0',
      id: 99,
      method: 'tools/call',
      params: { name: 'generate_creative_qr', arguments: { text: 'https://pikfinder.com' } },
    },
  });
  await mcpHandler(mcpCall.req, mcpCall.res);
  assert(mcpCall.getResult().status === 200, 'POST /api/mcp tools/call returns 200');
  const qrOutput = JSON.parse(mcpCall.getResult().body.result.content[0].text);
  assert(qrOutput.dataUri.startsWith('data:image/png;base64,'), 'QR data URI generated properly');

  console.log(`\n--- TEST SUITE COMPLETE: ${failures === 0 ? 'ALL PASSED!' : `${failures} FAILURES`} ---`);
  process.exit(failures === 0 ? 0 : 1);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

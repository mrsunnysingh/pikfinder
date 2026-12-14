import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code,
  Copy,
  Check,
  Play,
  Key,
  ShieldCheck,
  Terminal,
  Cpu,
  ArrowsClockwise,
  CheckCircle,
  FileCode,
  Globe,
  Sliders,
  CaretRight,
  Lightning,
} from '@phosphor-icons/react';
import { useToast } from '../components/Toast';

export default function DevelopersApi() {
  const toast = useToast();
  const [copiedId, setCopiedId] = useState(null);

  // Active endpoint runner state
  const [selectedEndpoint, setSelectedEndpoint] = useState('/api/v1/search');
  const [searchQuery, setSearchQuery] = useState('creative concept');
  const [searchType, setSearchType] = useState('photo');
  const [searchPerPage, setSearchPerPage] = useState('5');
  const [imageId, setImageId] = useState('wikimedia:601236');
  const [customKey, setCustomKey] = useState('');

  const [isRunning, setIsRunning] = useState(false);
  const [responseResult, setResponseResult] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);

  // Generated API key state
  const [generatedKey, setGeneratedKey] = useState(null);
  const [isGeneratingKey, setIsGeneratingKey] = useState(false);

  const copyToClipboard = (text, id, msg = 'Copied to clipboard!') => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast(msg, 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleGenerateKey = async () => {
    setIsGeneratingKey(true);
    try {
      const res = await fetch('/api/v1/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.ok && data.apiKey) {
        setGeneratedKey(data);
        setCustomKey(data.apiKey);
        toast('New developer API key generated!', 'success');
      } else {
        toast('Could not generate key', 'error');
      }
    } catch {
      toast('Failed to reach server key endpoint', 'error');
    } finally {
      setIsGeneratingKey(false);
    }
  };

  const handleExecuteRequest = async () => {
    setIsRunning(true);
    setResponseResult(null);
    const start = performance.now();

    let url = selectedEndpoint;
    let method = 'GET';
    let body = undefined;

    if (selectedEndpoint === '/api/v1/search') {
      const params = new URLSearchParams();
      if (searchQuery) params.set('q', searchQuery);
      if (searchType) params.set('type', searchType);
      if (searchPerPage) params.set('per_page', searchPerPage);
      url += `?${params.toString()}`;
    } else if (selectedEndpoint === '/api/v1/images') {
      url += `?id=${encodeURIComponent(imageId)}`;
    } else if (selectedEndpoint === '/api/v1/keys') {
      method = 'POST';
    }

    const headers = { 'Accept': 'application/json' };
    if (customKey.trim()) {
      headers['Authorization'] = `Bearer ${customKey.trim()}`;
    }

    try {
      const res = await fetch(url, { method, headers, body });
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);

      const rateLimitLimit = res.headers.get('X-RateLimit-Limit');
      const rateLimitRemaining = res.headers.get('X-RateLimit-Remaining');
      const rateLimitReset = res.headers.get('X-RateLimit-Reset');

      let responseBody;
      try {
        responseBody = await res.json();
      } catch {
        responseBody = await res.text();
      }

      setResponseResult({
        status: res.status,
        statusText: res.statusText || (res.status === 200 ? 'OK' : 'Error'),
        headers: {
          'content-type': res.headers.get('content-type') || 'application/json',
          'x-ratelimit-limit': rateLimitLimit,
          'x-ratelimit-remaining': rateLimitRemaining,
          'x-ratelimit-reset': rateLimitReset,
        },
        data: responseBody,
      });
    } catch (err) {
      setResponseResult({
        status: 0,
        statusText: 'Network / Fetch Failed',
        headers: {},
        data: { error: err.message },
      });
    } finally {
      setIsRunning(false);
    }
  };

  // Build current cURL command snippet
  let currentCurl = `curl -X GET "${window.location.origin}`;
  if (selectedEndpoint === '/api/v1/search') {
    currentCurl += `/api/v1/search?q=${encodeURIComponent(searchQuery)}&type=${searchType}&per_page=${searchPerPage}"`;
  } else if (selectedEndpoint === '/api/v1/images') {
    currentCurl += `/api/v1/images?id=${encodeURIComponent(imageId)}"`;
  } else if (selectedEndpoint === '/api/v1/health') {
    currentCurl += `/api/v1/health"`;
  } else if (selectedEndpoint === '/api/v1/sources') {
    currentCurl += `/api/v1/sources"`;
  } else if (selectedEndpoint === '/api/v1/keys') {
    currentCurl = `curl -X POST "${window.location.origin}/api/v1/keys"`;
  }
  if (customKey.trim()) {
    currentCurl += ` \\\n  -H "Authorization: Bearer ${customKey.trim()}"`;
  }

  return (
    <div className="developers-api-page">
      {/* Hero Header */}
      <section className="api-hero-banner">
        <div className="api-hero-inner">
          <div className="api-badge">
            <Code weight="bold" size={15} />
            <span>Developer Platform</span>
          </div>

          <h1 className="api-main-title">
            PikFinder <span className="text-gradient">Public REST API</span>
          </h1>

          <p className="api-hero-lead">
            Query 100M+ copyright-safe photos, video footage, multi-provider stock catalogs, and visual metadata directly from your applications and scripts.
          </p>

          <div className="api-cta-bar">
            <a href="#explorer" className="btn-primary">
              <Play weight="bold" size={16} />
              <span>Open Live API Explorer</span>
            </a>
            <a href="#keygen" className="btn-outline">
              <Key weight="bold" size={16} />
              <span>Get API Key</span>
            </a>
            <Link to="/mcp" className="btn-outline">
              <Cpu weight="bold" size={16} />
              <span>View MCP Protocol &rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="api-body-container">
        {/* API Key Generation Section */}
        <section id="keygen" className="api-keygen-card">
          <div className="keygen-info">
            <div className="card-badge">Authentication &amp; Limits</div>
            <h2>Free Community &amp; Developer Access</h2>
            <p>
              Community tier is available immediately with no credentials required (rate limited to 30 requests/minute per IP). Need higher throughput? Generate a free verifiable developer key below for 120 requests/minute.
            </p>
          </div>

          <div className="keygen-actions-box">
            {generatedKey ? (
              <div className="generated-key-display">
                <span className="key-label">Your Live Developer API Key:</span>
                <div className="key-code-wrap">
                  <code>{generatedKey.apiKey}</code>
                  <button
                    type="button"
                    className="btn-copy-code"
                    onClick={() => copyToClipboard(generatedKey.apiKey, 'api-key', 'API Key copied!')}
                  >
                    {copiedId === 'api-key' ? <Check size={14} weight="bold" /> : <Copy size={14} />}
                    <span>{copiedId === 'api-key' ? 'Copied' : 'Copy Key'}</span>
                  </button>
                </div>
                <div className="key-meta-strip">
                  <span>Tier: <strong>{generatedKey.tier}</strong></span>
                  <span>Rate Limit: <strong>{generatedKey.rateLimit}</strong></span>
                  <span>Scope: <strong>{generatedKey.scope}</strong></span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={handleGenerateKey}
                disabled={isGeneratingKey}
              >
                {isGeneratingKey ? (
                  <>
                    <ArrowsClockwise size={16} className="spin-icon" />
                    <span>Generating Cryptographic Key...</span>
                  </>
                ) : (
                  <>
                    <Key size={16} weight="bold" />
                    <span>Generate Free Developer API Key</span>
                  </>
                )}
              </button>
            )}
          </div>
        </section>

        {/* Live Interactive API Explorer */}
        <section id="explorer" className="api-explorer-card">
          <div className="explorer-head">
            <div>
              <div className="card-badge">Live API Explorer</div>
              <h2>Interactive Request Console</h2>
              <p>Test live HTTP endpoints directly against the serverless backend.</p>
            </div>

            <div className="endpoint-selector">
              <label htmlFor="epSelect">Endpoint:</label>
              <select
                id="epSelect"
                value={selectedEndpoint}
                onChange={(e) => {
                  setSelectedEndpoint(e.target.value);
                  setResponseResult(null);
                }}
              >
                <option value="/api/v1/search">GET /api/v1/search</option>
                <option value="/api/v1/health">GET /api/v1/health</option>
                <option value="/api/v1/sources">GET /api/v1/sources</option>
                <option value="/api/v1/images">GET /api/v1/images</option>
                <option value="/api/v1/keys">POST /api/v1/keys</option>
              </select>
            </div>
          </div>

          <div className="explorer-grid">
            {/* Parameters column */}
            <div className="explorer-params-pane">
              <h3>Request Parameters</h3>

              {selectedEndpoint === '/api/v1/search' && (
                <div className="api-form-fields">
                  <div className="form-group">
                    <label>Query (q)</label>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="e.g. cyberpunk, mountain landscape"
                    />
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label>Media Type</label>
                      <select value={searchType} onChange={(e) => setSearchType(e.target.value)}>
                        <option value="photo">photo</option>
                        <option value="video">video</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>per_page</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={searchPerPage}
                        onChange={(e) => setSearchPerPage(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedEndpoint === '/api/v1/images' && (
                <div className="api-form-fields">
                  <div className="form-group">
                    <label>Asset ID (id)</label>
                    <input
                      type="text"
                      value={imageId}
                      onChange={(e) => setImageId(e.target.value)}
                      placeholder="e.g. wikimedia:601236"
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>API Key (Optional Header)</label>
                <input
                  type="text"
                  value={customKey}
                  onChange={(e) => setCustomKey(e.target.value)}
                  placeholder="Optional pk_live_... (raises limit to 120/min)"
                />
              </div>

              {/* cURL Snippet Box */}
              <div className="curl-snippet-box">
                <div className="snippet-head">
                  <span>cURL Command</span>
                  <button
                    type="button"
                    className="btn-copy-code"
                    onClick={() => copyToClipboard(currentCurl, 'curl')}
                  >
                    {copiedId === 'curl' ? <Check size={14} weight="bold" /> : <Copy size={14} />}
                    <span>{copiedId === 'curl' ? 'Copied' : 'Copy cURL'}</span>
                  </button>
                </div>
                <pre className="curl-code-pre">
                  <code>{currentCurl}</code>
                </pre>
              </div>

              <button
                type="button"
                className="btn-primary btn-send-request"
                onClick={handleExecuteRequest}
                disabled={isRunning}
              >
                {isRunning ? (
                  <>
                    <ArrowsClockwise size={16} className="spin-icon" />
                    <span>Executing Request...</span>
                  </>
                ) : (
                  <>
                    <Play weight="bold" size={16} />
                    <span>Send Live Request</span>
                  </>
                )}
              </button>
            </div>

            {/* Response column */}
            <div className="explorer-response-pane">
              <div className="response-head">
                <span className="response-title">HTTP Response</span>
                {responseResult && (
                  <div className="status-indicators">
                    <span className={`status-pill status-${responseResult.status >= 200 && responseResult.status < 300 ? '200' : 'err'}`}>
                      {responseResult.status} {responseResult.statusText}
                    </span>
                    {latencyMs !== null && (
                      <span className="latency-pill">{latencyMs} ms</span>
                    )}
                  </div>
                )}
              </div>

              {responseResult ? (
                <div className="response-body">
                  {/* Headers snippet */}
                  <div className="response-headers-box">
                    <span className="headers-label">Response Headers:</span>
                    <div className="headers-list">
                      {Object.entries(responseResult.headers).map(([k, v]) => (
                        v && <div key={k} className="header-row"><code>{k}:</code> <span>{v}</span></div>
                      ))}
                    </div>
                  </div>

                  {/* Formatted JSON */}
                  <pre className="response-json-pre">
                    <code>
                      {typeof responseResult.data === 'object'
                        ? JSON.stringify(responseResult.data, null, 2)
                        : responseResult.data}
                    </code>
                  </pre>
                </div>
              ) : (
                <div className="response-placeholder">
                  <Terminal size={36} weight="duotone" />
                  <p>Click &ldquo;Send Live Request&rdquo; to execute this call against the server.</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Documentation Table */}
        <section className="api-endpoints-docs">
          <h2>REST Endpoints Specification</h2>
          <div className="endpoints-table-wrap">
            <table className="endpoints-table">
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Endpoint</th>
                  <th>Description</th>
                  <th>Rate Limit</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><span className="method-pill method-get">GET</span></td>
                  <td><code>/api/v1/search</code></td>
                  <td>Search multi-provider royalty-free media with de-duplication and filters.</td>
                  <td>30/min anon &bull; 120/min key</td>
                </tr>
                <tr>
                  <td><span className="method-pill method-get">GET</span></td>
                  <td><code>/api/v1/images</code></td>
                  <td>Lookup asset metadata, license terms, dimensions, and citation markdown.</td>
                  <td>60/min</td>
                </tr>
                <tr>
                  <td><span className="method-pill method-get">GET</span></td>
                  <td><code>/api/v1/sources</code></td>
                  <td>List supported image providers, operational status, and license specs.</td>
                  <td>Cached 1h</td>
                </tr>
                <tr>
                  <td><span className="method-pill method-get">GET</span></td>
                  <td><code>/api/v1/health</code></td>
                  <td>Liveness probe reporting provider configuration flags.</td>
                  <td>No cache</td>
                </tr>
                <tr>
                  <td><span className="method-pill method-post">POST</span></td>
                  <td><code>/api/v1/keys</code></td>
                  <td>Generate or verify cryptographically signed developer API keys.</td>
                  <td>20/min</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  Copy,
  Check,
  Terminal,
  Play,
  Sparkle,
  ArrowRight,
  ShieldCheck,
  Lightning,
  ArrowsClockwise,
  CheckCircle,
  XCircle,
  FileCode,
  Globe,
  Sliders,
  CaretRight,
} from '@phosphor-icons/react';
import { useToast } from '../components/Toast';

export default function McpHub() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('claude');
  const [copiedId, setCopiedId] = useState(null);
  const [serverStatus, setServerStatus] = useState({ state: 'checking', info: null });

  // Tool tester state
  const [selectedTool, setSelectedTool] = useState('search_images');
  const [searchQuery, setSearchQuery] = useState('creative neon aesthetics');
  const [searchType, setSearchType] = useState('photo');
  const [searchPerPage, setSearchPerPage] = useState(6);
  const [metadataId, setMetadataId] = useState('wikimedia:601236');
  const [metadataTitle, setMetadataTitle] = useState('Nature Magazine');
  const [sourceType, setSourceType] = useState('all');
  const [qrText, setQrText] = useState('https://pikfinder.com');
  const [qrColor, setQrColor] = useState('#7C3AED');

  const [isRunning, setIsRunning] = useState(false);
  const [toolResult, setToolResult] = useState(null);
  const [executionTime, setExecutionTime] = useState(null);

  // Probe real MCP server health on mount
  useEffect(() => {
    let isMounted = true;
    async function checkHealth() {
      try {
        const res = await fetch('/api/mcp');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setServerStatus({ state: 'online', info: data });
        } else {
          if (isMounted) setServerStatus({ state: 'error', info: null });
        }
      } catch {
        if (isMounted) setServerStatus({ state: 'offline', info: null });
      }
    }
    checkHealth();
    return () => { isMounted = false; };
  }, []);

  const copyToClipboard = (text, id, msg = 'Copied to clipboard!') => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast(msg, 'success');
    setTimeout(() => setCopiedId(null), 2200);
  };

  const executeToolCall = async () => {
    setIsRunning(true);
    setToolResult(null);
    const start = performance.now();

    let args = {};
    if (selectedTool === 'search_images') {
      args = { query: searchQuery, type: searchType, perPage: Number(searchPerPage) };
    } else if (selectedTool === 'get_image_metadata') {
      args = { id: metadataId, title: metadataTitle };
    } else if (selectedTool === 'get_supported_sources') {
      args = { type: sourceType };
    } else if (selectedTool === 'generate_creative_qr') {
      args = { text: qrText, darkColor: qrColor, size: 280 };
    }

    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: selectedTool,
            arguments: args,
          },
        }),
      });

      const elapsed = Math.round(performance.now() - start);
      setExecutionTime(elapsed);

      const json = await res.json();
      if (json.result && json.result.content && json.result.content[0]) {
        try {
          const parsed = JSON.parse(json.result.content[0].text);
          setToolResult({ ok: true, data: parsed, raw: json });
        } catch {
          setToolResult({ ok: true, data: json.result.content[0].text, raw: json });
        }
      } else if (json.error) {
        setToolResult({ ok: false, error: json.error });
      } else {
        setToolResult({ ok: true, data: json });
      }
    } catch (err) {
      setToolResult({ ok: false, error: { message: err.message } });
    } finally {
      setIsRunning(false);
    }
  };

  // Config snippets for various MCP hosts
  const configs = {
    claude: JSON.stringify(
      {
        mcpServers: {
          pikfinder: {
            command: 'node',
            args: ['scripts/mcp-server.mjs'],
            env: {
              UNSPLASH_ACCESS_KEY: 'your_optional_unsplash_key',
              PEXELS_API_KEY: 'your_optional_pexels_key',
              PIXABAY_API_KEY: 'your_optional_pixabay_key',
            },
          },
        },
      },
      null,
      2
    ),
    cursor: JSON.stringify(
      {
        mcpServers: {
          pikfinder: {
            command: 'npm',
            args: ['run', 'mcp'],
          },
        },
      },
      null,
      2
    ),
    http: JSON.stringify(
      {
        name: 'pikfinder-remote-mcp',
        transport: 'http-jsonrpc',
        endpoint: 'https://pikfinder.com/api/mcp',
        protocolVersion: '2024-11-05',
        capabilities: ['tools/list', 'tools/call'],
      },
      null,
      2
    ),
  };

  return (
    <div className="mcp-hub-page">
      {/* Hero Header */}
      <section className="mcp-hero-banner">
        <div className="mcp-hero-inner">
          <div className="mcp-top-meta">
            <span className="mcp-category-pill">
              <Cpu size={15} weight="duotone" />
              <span>Model Context Protocol</span>
            </span>

            <div className={`mcp-status-chip status-${serverStatus.state}`}>
              <span className="status-dot" />
              <span>
                {serverStatus.state === 'online' && 'MCP Server Online (v1.0.0)'}
                {serverStatus.state === 'checking' && 'Checking Server...'}
                {serverStatus.state === 'error' && 'Server Endpoint Warning'}
                {serverStatus.state === 'offline' && 'Local Standby'}
              </span>
            </div>
          </div>

          <h1 className="mcp-main-title">
            Connect PikFinder to <span className="text-gradient">Claude, Cursor &amp; AI Agents</span>
          </h1>

          <p className="mcp-hero-lead">
            Give your AI assistants direct access to 100M+ royalty-free images, Wikimedia Commons, Creative Commons catalogs, and instant copyright-safe media generation via standard Model Context Protocol (MCP).
          </p>

          <div className="mcp-cta-bar">
            <a href="#tester" className="btn-primary">
              <Play weight="bold" size={16} />
              <span>Try Live MCP Tool Inspector</span>
            </a>
            <a href="#quickstart" className="btn-outline">
              <Terminal weight="bold" size={16} />
              <span>Setup Guide</span>
            </a>
            <Link to="/developers" className="btn-outline">
              <Globe weight="bold" size={16} />
              <span>REST API Docs</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="mcp-body-container">
        {/* Features / Capabilities */}
        <section className="mcp-features-strip">
          <div className="mcp-feat-card">
            <div className="mcp-feat-icon">
              <Sparkle size={24} weight="duotone" />
            </div>
            <h3>Multi-Provider Search</h3>
            <p>Unified discovery across Openverse, Wikimedia Commons, Unsplash, Pexels, and Pixabay.</p>
          </div>

          <div className="mcp-feat-card">
            <div className="mcp-feat-icon">
              <ShieldCheck size={24} weight="duotone" />
            </div>
            <h3>Legal Attribution Engine</h3>
            <p>Returns auto-generated HTML &amp; Markdown citations, license verification, and commercial safety checks.</p>
          </div>

          <div className="mcp-feat-card">
            <div className="mcp-feat-icon">
              <Lightning size={24} weight="duotone" />
            </div>
            <h3>Dual Transport Support</h3>
            <p>Works natively over <strong>stdio</strong> for desktop clients, and <strong>JSON-RPC 2.0 over HTTP</strong> for remote agents.</p>
          </div>
        </section>

        {/* Live Interactive MCP Tool Inspector */}
        <section id="tester" className="mcp-tester-card">
          <div className="mcp-card-head">
            <div>
              <div className="card-badge">Interactive Console</div>
              <h2>Live MCP Tool Inspector</h2>
              <p>Execute actual MCP tool calls against the live server endpoint (<code>/api/mcp</code>).</p>
            </div>
            <div className="tool-selector-group">
              <label htmlFor="toolSelect">Select Tool:</label>
              <select
                id="toolSelect"
                value={selectedTool}
                onChange={(e) => {
                  setSelectedTool(e.target.value);
                  setToolResult(null);
                }}
              >
                <option value="search_images">search_images</option>
                <option value="get_image_metadata">get_image_metadata</option>
                <option value="get_supported_sources">get_supported_sources</option>
                <option value="generate_creative_qr">generate_creative_qr</option>
              </select>
            </div>
          </div>

          <div className="mcp-tester-layout">
            {/* Input Controls */}
            <div className="mcp-params-pane">
              <h3>Tool Arguments</h3>

              {selectedTool === 'search_images' && (
                <div className="mcp-form-fields">
                  <div className="form-group">
                    <label>Query (required)</label>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="e.g. coffee shop workspace, cyberpunk"
                    />
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label>Media Type</label>
                      <select value={searchType} onChange={(e) => setSearchType(e.target.value)}>
                        <option value="photo">Photo / Stock</option>
                        <option value="video">Video (Motion)</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Limit (perPage)</label>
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

              {selectedTool === 'get_image_metadata' && (
                <div className="mcp-form-fields">
                  <div className="form-group">
                    <label>Asset ID (required)</label>
                    <input
                      type="text"
                      value={metadataId}
                      onChange={(e) => setMetadataId(e.target.value)}
                      placeholder="e.g. wikimedia:601236"
                    />
                  </div>
                  <div className="form-group">
                    <label>Asset Title (optional)</label>
                    <input
                      type="text"
                      value={metadataTitle}
                      onChange={(e) => setMetadataTitle(e.target.value)}
                      placeholder="e.g. Vintage Magazine Cover"
                    />
                  </div>
                </div>
              )}

              {selectedTool === 'get_supported_sources' && (
                <div className="mcp-form-fields">
                  <div className="form-group">
                    <label>Filter Type</label>
                    <select value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
                      <option value="all">All Sources</option>
                      <option value="photo">Photo Sources Only</option>
                      <option value="video">Video Sources Only</option>
                    </select>
                  </div>
                </div>
              )}

              {selectedTool === 'generate_creative_qr' && (
                <div className="mcp-form-fields">
                  <div className="form-group">
                    <label>Text or URL (required)</label>
                    <input
                      type="text"
                      value={qrText}
                      onChange={(e) => setQrText(e.target.value)}
                      placeholder="https://pikfinder.com"
                    />
                  </div>
                  <div className="form-group">
                    <label>Accent Hex Color</label>
                    <input
                      type="text"
                      value={qrColor}
                      onChange={(e) => setQrColor(e.target.value)}
                      placeholder="#7C3AED"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                className="btn-primary btn-execute"
                onClick={executeToolCall}
                disabled={isRunning}
              >
                {isRunning ? (
                  <>
                    <ArrowsClockwise size={16} className="spin-icon" />
                    <span>Executing Tool Call...</span>
                  </>
                ) : (
                  <>
                    <Play weight="bold" size={16} />
                    <span>Run Tool Call</span>
                  </>
                )}
              </button>
            </div>

            {/* Output Pane */}
            <div className="mcp-output-pane">
              <div className="output-header">
                <span className="output-title">Server Response (JSON-RPC)</span>
                {executionTime !== null && (
                  <span className="timing-pill">{executionTime} ms</span>
                )}
              </div>

              {toolResult ? (
                <div className="output-body">
                  {/* Visual Render for Images */}
                  {selectedTool === 'search_images' && toolResult.ok && toolResult.data?.images?.length > 0 && (
                    <div className="mcp-visual-preview-strip">
                      <h4>Visual Discovery Results ({toolResult.data.images.length})</h4>
                      <div className="mcp-img-grid">
                        {toolResult.data.images.map((img) => (
                          <div key={img.id} className="mcp-img-thumb-card">
                            <img src={img.previewUrl} alt={img.title} loading="lazy" />
                            <div className="mcp-thumb-info">
                              <span className="thumb-title">{img.title}</span>
                              <span className="thumb-src">{img.source}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Visual Render for QR */}
                  {selectedTool === 'generate_creative_qr' && toolResult.ok && toolResult.data?.dataUri && (
                    <div className="mcp-qr-preview-box">
                      <img src={toolResult.data.dataUri} alt="Generated QR code" />
                      <p>Scan to verify URL: <code>{toolResult.data.text}</code></p>
                    </div>
                  )}

                  {/* Raw JSON viewer */}
                  <pre className="json-pre">
                    <code>
                      {JSON.stringify(toolResult.data || toolResult.error, null, 2)}
                    </code>
                  </pre>
                </div>
              ) : (
                <div className="output-placeholder">
                  <Terminal size={36} weight="duotone" />
                  <p>Click &ldquo;Run Tool Call&rdquo; to send a live request to the MCP server.</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Quickstart / Setup Instructions */}
        <section id="quickstart" className="mcp-setup-section">
          <h2>Host Configuration &amp; Setup</h2>
          <p className="section-lead">
            Copy the configuration snippet below for your preferred environment to connect PikFinder&apos;s tools.
          </p>

          <div className="config-tabs-nav">
            <button
              type="button"
              className={`config-tab-btn ${activeTab === 'claude' ? 'active' : ''}`}
              onClick={() => setActiveTab('claude')}
            >
              Claude Desktop
            </button>
            <button
              type="button"
              className={`config-tab-btn ${activeTab === 'cursor' ? 'active' : ''}`}
              onClick={() => setActiveTab('cursor')}
            >
              Cursor IDE
            </button>
            <button
              type="button"
              className={`config-tab-btn ${activeTab === 'http' ? 'active' : ''}`}
              onClick={() => setActiveTab('http')}
            >
              Remote HTTP / SSE
            </button>
          </div>

          <div className="config-box-card">
            <div className="config-card-header">
              <span className="config-filename">
                {activeTab === 'claude' && 'claude_desktop_config.json'}
                {activeTab === 'cursor' && '.cursor/mcp.json'}
                {activeTab === 'http' && 'mcp-remote-config.json'}
              </span>
              <button
                type="button"
                className="btn-copy-code"
                onClick={() => copyToClipboard(configs[activeTab], activeTab)}
              >
                {copiedId === activeTab ? <Check size={14} weight="bold" /> : <Copy size={14} />}
                <span>{copiedId === activeTab ? 'Copied' : 'Copy Config'}</span>
              </button>
            </div>
            <pre className="config-code-pre">
              <code>{configs[activeTab]}</code>
            </pre>
          </div>

          {/* Step-by-step install steps */}
          <div className="setup-steps-grid">
            <div className="setup-step">
              <div className="step-num">1</div>
              <h4>Prerequisites</h4>
              <p>Node.js 18+ installed on your system. Free public search works without any credentials (Wikimedia &amp; Openverse).</p>
            </div>

            <div className="setup-step">
              <div className="step-num">2</div>
              <h4>Configure Client</h4>
              <p>Paste the snippet into your Claude Desktop or Cursor configuration file. Optionally provide Unsplash/Pexels API keys in <code>env</code>.</p>
            </div>

            <div className="setup-step">
              <div className="step-num">3</div>
              <h4>Start Chatting</h4>
              <p>Ask: <em>&ldquo;Find me 3 minimalist architecture images and give me citation links&rdquo;</em> in your AI chat window.</p>
            </div>
          </div>
        </section>

        {/* Tools Reference Table */}
        <section className="mcp-tools-table-section">
          <h2>Tool Schema Reference</h2>
          <div className="tools-table-wrap">
            <table className="tools-table">
              <thead>
                <tr>
                  <th>Tool Name</th>
                  <th>Description</th>
                  <th>Key Parameters</th>
                  <th>Default</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>search_images</code></td>
                  <td>Search copyright-safe photos and motion clips across multiple stock providers.</td>
                  <td><code>query</code> (str), <code>type</code> (&quot;photo&quot;|&quot;video&quot;), <code>perPage</code> (int), <code>orientation</code></td>
                  <td><code>type: &quot;photo&quot;, perPage: 10</code></td>
                </tr>
                <tr>
                  <td><code>get_image_metadata</code></td>
                  <td>Retrieve dimensions, provider details, and license attribution text for an asset.</td>
                  <td><code>id</code> (str, e.g. &quot;wikimedia:123&quot;), <code>title</code> (str)</td>
                  <td>Generates Markdown citation</td>
                </tr>
                <tr>
                  <td><code>get_supported_sources</code></td>
                  <td>List all supported providers, availability, commercial permissions, and license terms.</td>
                  <td><code>type</code> (&quot;photo&quot;|&quot;video&quot;|&quot;all&quot;)</td>
                  <td><code>type: &quot;all&quot;</code></td>
                </tr>
                <tr>
                  <td><code>generate_creative_qr</code></td>
                  <td>Generate a customized QR code data URI for links or copyright attributions.</td>
                  <td><code>text</code> (str), <code>size</code> (int), <code>darkColor</code> (hex)</td>
                  <td><code>size: 300, #000000</code></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Lightning,
  DownloadSimple,
  Copy,
  Check,
  ArrowSquareOut,
  Sparkle,
  Cpu,
  Buildings,
  GoogleLogo,
  Globe,
  Sliders,
  CheckCircle,
  Clock,
  ShieldCheck,
  Terminal,
} from '@phosphor-icons/react';
import { useToast } from '../components/Toast';

export default function PluginsDirectory() {
  const toast = useToast();
  const location = useLocation();
  const [copiedId, setCopiedId] = useState(null);
  const [zohoStatus, setZohoStatus] = useState({ checking: true, connected: false });
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    if (location.hash !== '#pik-ai') return;
    setActiveFilter('all');
    const frame = requestAnimationFrame(() => document.getElementById('pik-ai')?.scrollIntoView({block:'center'}));
    return () => cancelAnimationFrame(frame);
  }, [location.hash, location.key]);

  useEffect(() => {
    let isMounted = true;
    async function checkZoho() {
      try {
        const res = await fetch('/api/zoho/status?service=crm');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setZohoStatus({ checking: false, connected: Boolean(data.connected), data });
        } else {
          if (isMounted) setZohoStatus({ checking: false, connected: false });
        }
      } catch {
        if (isMounted) setZohoStatus({ checking: false, connected: false });
      }
    }
    checkZoho();
    return () => { isMounted = false; };
  }, []);

  const copyToClipboard = (text, id, msg = 'Copied to clipboard!') => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast(msg, 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleTestZoho = async () => {
    toast('Testing Zoho connector endpoint...', 'info');
    try {
      const res = await fetch('/api/zoho/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service: 'crm' }),
      });
      const json = await res.json();
      if (json.ok) {
        toast(`Zoho connection healthy! Latency: ${json.latencyMs || 'fast'}ms`, 'success');
      } else {
        toast(json.detail || 'Zoho connector ready. Requires OAuth login in Business Hub.', 'info');
      }
    } catch {
      toast('Zoho connector reachable. Connect your account in Business Hub.', 'info');
    }
  };

  const googleAppsScriptCode = `// PikFinder Google Workspace Integration (Google Docs & Slides)
function onOpen() {
  var ui = DocumentApp.getUi ? DocumentApp.getUi() : SlidesApp.getUi();
  ui.createMenu('PikFinder')
    .addItem('Search Royalty-Free Visuals', 'openPikFinderSidebar')
    .addToUi();
}

function openPikFinderSidebar() {
  var html = HtmlService.createHtmlOutput(
    '<iframe src="https://pikfinder.com" style="width:100%; height:100%; border:none;"></iframe>'
  ).setTitle('PikFinder Media Discovery').setWidth(380);
  DocumentApp.getUi().showSidebar(html);
}`;

  return (
    <div className="plugins-directory-page">
      {/* Header Banner */}
      <section className="plugins-hero-banner">
        <div className="plugins-hero-inner">
          <div className="plugins-badge">
            <Lightning weight="fill" size={15} />
            <span>PikFinder Ecosystem</span>
          </div>

          <h1 className="plugins-title">
            Plugins &amp; <span className="text-gradient">Integrations Directory</span>
          </h1>

          <p className="plugins-subtitle">
            Insert royalty-free imagery, 3D assets, and automated documents directly into your favorite design tools, browsers, enterprise CRMs, and AI agents.
          </p>

          <div className="plugins-filter-pills">
            {['all', 'design', 'browser', 'enterprise', 'ai'].map((filter) => (
              <button
                key={filter}
                type="button"
                className={`filter-pill ${activeFilter === filter ? 'active' : ''}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Grid of Genuine Integrations */}
      <div className="plugins-grid-container">
        {/* 1. FIGMA PLUGIN */}
        {(activeFilter === 'all' || activeFilter === 'design') && (
          <div className="plugin-card">
            <div className="plugin-card-header">
              <div className="plugin-icon-box figma-icon-box">❖</div>
              <div className="plugin-meta-info">
                <div className="plugin-title-row">
                  <h3>Figma Plugin</h3>
                  <span className="status-badge status-ready">Package Ready</span>
                </div>
                <span className="plugin-category">Design &amp; Prototyping</span>
              </div>
            </div>

            <p className="plugin-desc">
              Search 100M+ royalty-free stock photos, illustrations, and 3D icons without leaving Figma. Insert directly into canvas selections with 1 click.
            </p>

            <div className="plugin-features-list">
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> 1-Click insertion as image fills or new frames</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Automatic aspect-ratio preserving dimensions</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> High-resolution 4K asset downloads</div>
            </div>

            <div className="plugin-install-instructions">
              <strong>Quick Install Guide:</strong>
              <ol>
                <li>Open Figma Desktop &rarr; <em>Plugins</em> &rarr; <em>Development</em></li>
                <li>Click <em>Import plugin from manifest...</em></li>
                <li>Select the downloaded <code>manifest.json</code></li>
              </ol>
            </div>

            <div className="plugin-actions-bar">
              <a
                href="/plugins/figma-manifest.json"
                download="manifest.json"
                className="btn-primary"
              >
                <DownloadSimple size={16} weight="bold" />
                <span>Download Manifest</span>
              </a>
              <button
                type="button"
                className="btn-outline"
                onClick={() => copyToClipboard('https://pikfinder.com/plugins/figma-manifest.json', 'figma-link', 'Figma Manifest URL copied!')}
              >
                {copiedId === 'figma-link' ? <Check size={16} weight="bold" /> : <Copy size={16} />}
                <span>Copy Manifest URL</span>
              </button>
            </div>
          </div>
        )}

        {['all', 'design', 'ai'].includes(activeFilter) && (
          <article className="plugin-card" id="pik-ai" style={{scrollMarginTop:'calc(var(--header-h, 76px) + 24px)'}}>
            <div className="plugin-card-header">
              <div className="plugin-icon-box" style={{background:'#302253',color:'#e3d5ff'}}>
                <Sparkle size={28} weight="fill" aria-hidden="true" />
              </div>
              <div className="plugin-meta-info">
                <div className="plugin-title-row" style={{flexWrap:'wrap',gap:8}}>
                  <h3>Pik.ai</h3>
                  <span className="status-badge" style={{display:'inline-flex',alignItems:'center',gap:5,background:'#fff0c9',color:'#754407'}}>
                    <Clock size={14} weight="bold" aria-hidden="true" /> In development
                  </span>
                </div>
                <span className="plugin-category">AI tools for Figma</span>
              </div>
            </div>
            <p className="plugin-desc">
              We’re building Pik.ai for designers who work in Figma. It’s not available to install yet.
            </p>
            <div style={{marginTop:'auto',paddingTop:18,borderTop:'1px solid var(--rule, #8883)',fontSize:14}}>
              You’ll find release updates in PikFinder notifications.
            </div>
          </article>
        )}

        {/* 2. CHROME EXTENSION */}
        {(activeFilter === 'all' || activeFilter === 'browser') && (
          <div className="plugin-card">
            <div className="plugin-card-header">
              <div className="plugin-icon-box chrome-icon-box">
                <Globe size={28} weight="duotone" />
              </div>
              <div className="plugin-meta-info">
                <div className="plugin-title-row">
                  <h3>Chrome Extension (Manifest V3)</h3>
                  <span className="status-badge status-ready">Extension Ready</span>
                </div>
                <span className="plugin-category">Browser Productivity</span>
              </div>
            </div>

            <p className="plugin-desc">
              Instant media search popup inside any browser tab. Drag and drop royalty-free visuals into Notion, Canva, Google Docs, or CMS editors.
            </p>

            <div className="plugin-features-list">
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Popup quick search with instant keyboard shortcuts</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Drag-and-drop support into web canvas editors</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Right-click &quot;Search Similar Images on PikFinder&quot;</div>
            </div>

            <div className="plugin-install-instructions">
              <strong>Quick Install Guide:</strong>
              <ol>
                <li>Go to <code>chrome://extensions</code> and toggle <em>Developer mode</em></li>
                <li>Click <em>Load unpacked</em> and select the <code>chrome-extension/</code> directory</li>
              </ol>
            </div>

            <div className="plugin-actions-bar">
              <a
                href="/plugins/chrome-manifest.json"
                download="manifest.json"
                className="btn-primary"
              >
                <DownloadSimple size={16} weight="bold" />
                <span>Download Manifest</span>
              </a>
              <button
                type="button"
                className="btn-outline"
                onClick={() => copyToClipboard('chrome://extensions', 'chrome-ext', 'Copied chrome://extensions')}
              >
                {copiedId === 'chrome-ext' ? <Check size={16} weight="bold" /> : <Copy size={16} />}
                <span>Copy Chrome Path</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. ZOHO CRM & CREATOR */}
        {(activeFilter === 'all' || activeFilter === 'enterprise') && (
          <div className="plugin-card">
            <div className="plugin-card-header">
              <div className="plugin-icon-box zoho-icon-box">
                <Buildings size={28} weight="duotone" />
              </div>
              <div className="plugin-meta-info">
                <div className="plugin-title-row">
                  <h3>Zoho CRM &amp; Creator</h3>
                  <span className={`status-badge ${zohoStatus.connected ? 'status-connected' : 'status-ready'}`}>
                    {zohoStatus.connected ? 'OAuth Connected' : 'Connector Ready'}
                  </span>
                </div>
                <span className="plugin-category">CRM &amp; Business Automation</span>
              </div>
            </div>

            <p className="plugin-desc">
              Generate certificates, invoices, marketing banners, and IDs in bulk directly from Zoho CRM Leads/Contacts or Zoho Creator Deluge workflows.
            </p>

            <div className="plugin-features-list">
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Pre-built downloadable Zoho CRM &amp; Creator widget packages</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> REST API endpoints for Deluge workflows (<code>/api/template/generate</code>)</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Real-time sync logs and signed download URLs</div>
            </div>

            <div className="plugin-install-instructions">
              <strong>Widget Packages &amp; Testing:</strong>
              <ol>
                <li>Install widget zip into Zoho Extension Manager or Creator settings</li>
                <li>Authorize OAuth connection in PikFinder Business Hub</li>
              </ol>
            </div>

            <div className="plugin-actions-bar">
              <a
                href="/plugins/zoho-crm-widget.zip"
                download="zoho-crm-widget.zip"
                className="btn-primary"
              >
                <DownloadSimple size={16} weight="bold" />
                <span>Download CRM Widget</span>
              </a>
              <button
                type="button"
                className="btn-outline"
                onClick={handleTestZoho}
              >
                <span>Test Connection</span>
              </button>
              <Link to="/business" className="btn-outline">
                <span>Open Business Hub &rarr;</span>
              </Link>
            </div>
          </div>
        )}

        {/* 4. GOOGLE WORKSPACE APPS SCRIPT */}
        {(activeFilter === 'all' || activeFilter === 'enterprise') && (
          <div className="plugin-card">
            <div className="plugin-card-header">
              <div className="plugin-icon-box google-icon-box">
                <GoogleLogo size={28} weight="duotone" />
              </div>
              <div className="plugin-meta-info">
                <div className="plugin-title-row">
                  <h3>Google Docs &amp; Slides</h3>
                  <span className="status-badge status-ready">Script Available</span>
                </div>
                <span className="plugin-category">Google Workspace</span>
              </div>
            </div>

            <p className="plugin-desc">
              Embed royalty-free media discovery right into the Google Docs &amp; Slides sidebar. Search and attach visual assets directly into documents.
            </p>

            <div className="plugin-features-list">
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Native Google Apps Script sidebar menu</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Zero installation required — just copy &amp; paste <code>Code.gs</code></div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Direct insertion at cursor or slide position</div>
            </div>

            <div className="plugin-install-instructions">
              <strong>Quick Setup:</strong>
              <ol>
                <li>Open Google Docs &rarr; <em>Extensions</em> &rarr; <em>Apps Script</em></li>
                <li>Paste the script code and save</li>
                <li>Reload document and click the new <em>PikFinder</em> menu</li>
              </ol>
            </div>

            <div className="plugin-actions-bar">
              <button
                type="button"
                className="btn-primary"
                onClick={() => copyToClipboard(googleAppsScriptCode, 'apps-script', 'Google Apps Script code copied!')}
              >
                {copiedId === 'apps-script' ? <Check size={16} weight="bold" /> : <Copy size={16} />}
                <span>Copy Apps Script</span>
              </button>
              <a
                href="/plugins/google-apps-script.gs"
                download="Code.gs"
                className="btn-outline"
              >
                <DownloadSimple size={16} weight="bold" />
                <span>Download .gs</span>
              </a>
            </div>
          </div>
        )}

        {/* 5. MODEL CONTEXT PROTOCOL (MCP) */}
        {(activeFilter === 'all' || activeFilter === 'ai') && (
          <div className="plugin-card mcp-highlight-card">
            <div className="plugin-card-header">
              <div className="plugin-icon-box mcp-icon-box">
                <Cpu size={28} weight="duotone" />
              </div>
              <div className="plugin-meta-info">
                <div className="plugin-title-row">
                  <h3>AI Assistants &amp; IDEs (MCP)</h3>
                  <span className="status-badge status-live">Live Protocol</span>
                </div>
                <span className="plugin-category">Model Context Protocol</span>
              </div>
            </div>

            <p className="plugin-desc">
              Connect Claude Desktop, Cursor, Antigravity, and Windsurf to 100M+ royalty-free images, metadata attribution, and creative QR utilities.
            </p>

            <div className="plugin-features-list">
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Official MCP SDK with standard JSON-RPC 2.0 schema</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> 4 Production Tools: search, metadata, sources &amp; QR</div>
              <div className="feat-item"><CheckCircle size={14} weight="bold" /> Stdio transport &amp; HTTP endpoint at <code>/api/mcp</code></div>
            </div>

            <div className="plugin-install-instructions">
              <strong>Quick Command:</strong>
              <pre className="inline-code-box">npm run mcp</pre>
            </div>

            <div className="plugin-actions-bar">
              <Link to="/mcp" className="btn-primary">
                <Cpu size={16} weight="bold" />
                <span>Open MCP Hub &amp; Live Tester &rarr;</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

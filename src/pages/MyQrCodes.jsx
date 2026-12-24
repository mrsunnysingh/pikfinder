import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  Plus,
  Copy,
  DownloadSimple,
  Pause,
  Play,
  PencilSimple,
  Trash,
  ArrowSquareOut,
  Check,
  X,
} from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import { useSeo } from '../hooks/useSeo';
import { useToast } from '../components/Toast';
import { SITE_URL } from '../tools/registry';
import {
  buildShortQrUrl,
  listMyQrCodes,
  createDynamicQrCode,
  updateDynamicQrCode,
  deleteDynamicQrCode,
  isValidPublicHttpsUrl,
} from '../lib/qrApi';

function QrThumb({ value, size = 76 }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const QRCode = (await import('qrcode')).default;
        const url = await QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: '#111118', light: '#ffffff' } });
        if (!cancelled) setSrc(url);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [value, size]);

  return src ? (
    <img src={src} alt={`QR preview for ${value}`} width={size} height={size} className="myqr-thumb" />
  ) : (
    <div className="myqr-thumb-placeholder" aria-hidden="true" />
  );
}

export default function MyQrCodes() {
  const { isLoggedIn, toggleAuthModal } = useContext(AppContext);
  const toast = useToast();

  useSeo({
    title: 'My QR Codes | PikFinder',
    description: 'Create, download, edit destinations, and pause your dynamic PikFinder QR codes.',
    canonical: `${SITE_URL}/qr-codes`,
  });

  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Create form
  const [newName, setNewName] = useState('');
  const [newDest, setNewDest] = useState('https://');
  const [creating, setCreating] = useState(false);

  // Edit row state
  const [editingSlug, setEditingSlug] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDest, setEditDest] = useState('');
  const [savingSlug, setSavingSlug] = useState(null);

  const load = async () => {
    if (!isLoggedIn) {
      setCodes([]);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const list = await listMyQrCodes();
      setCodes(list);
    } catch (err) {
      setLoadError(err.message || 'Could not load dynamic QR codes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!isValidPublicHttpsUrl(newDest)) {
      toast('Enter a valid public HTTPS URL (for example, https://example.com).', 'error');
      return;
    }
    setCreating(true);
    try {
      const created = await createDynamicQrCode({ name: newName, destination: newDest });
      setCodes((prev) => [created, ...prev]);
      setNewName('');
      setNewDest('https://');
      toast(`Created dynamic QR /q/${created.slug}`, 'success');
    } catch (err) {
      toast(err.message || 'Could not create QR code.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleStartEdit = (code) => {
    setEditingSlug(code.slug);
    setEditName(code.name || '');
    setEditDest(code.destination || 'https://');
  };

  const handleSaveEdit = async (slug) => {
    if (!isValidPublicHttpsUrl(editDest)) {
      toast('Enter a valid public HTTPS URL.', 'error');
      return;
    }
    setSavingSlug(slug);
    try {
      const updated = await updateDynamicQrCode({ slug, name: editName, destination: editDest });
      setCodes((prev) => prev.map((c) => (c.slug === slug ? updated : c)));
      setEditingSlug(null);
      toast('Updated destination without changing QR image or short URL.', 'success');
    } catch (err) {
      toast(err.message || 'Could not update QR code.', 'error');
    } finally {
      setSavingSlug(null);
    }
  };

  const handleTogglePause = async (code) => {
    setSavingSlug(code.slug);
    try {
      const updated = await updateDynamicQrCode({ slug: code.slug, paused: !code.paused });
      setCodes((prev) => prev.map((c) => (c.slug === code.slug ? updated : c)));
      toast(updated.paused ? 'QR code paused' : 'QR code resumed', 'success');
    } catch (err) {
      toast(err.message || 'Could not update pause state.', 'error');
    } finally {
      setSavingSlug(null);
    }
  };

  const handleDelete = async (code) => {
    setSavingSlug(code.slug);
    try {
      await deleteDynamicQrCode(code.slug);
      setCodes((prev) => prev.filter((c) => c.slug !== code.slug));
      toast('Deleted QR code', 'success');
    } catch (err) {
      toast(err.message || 'Could not delete QR code.', 'error');
    } finally {
      setSavingSlug(null);
    }
  };

  const handleDownload = async (code, format = 'png') => {
    const shortUrl = buildShortQrUrl(code.slug);
    try {
      const QRCode = (await import('qrcode')).default;
      const safeName = (code.name || code.slug).toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (format === 'svg') {
        const svg = await QRCode.toString(shortUrl, {
          type: 'svg',
          width: 1024,
          margin: 2,
          color: { dark: '#111118', light: '#ffffff' },
          errorCorrectionLevel: 'M',
        });
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pikfinder-dynamic-${safeName}.svg`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const dataUrl = await QRCode.toDataURL(shortUrl, {
          width: 1024,
          margin: 2,
          color: { dark: '#111118', light: '#ffffff' },
          errorCorrectionLevel: 'M',
        });
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `pikfinder-dynamic-${safeName}.png`;
        a.click();
      }
      toast(`Downloaded ${format.toUpperCase()} for /q/${code.slug}`, 'success');
    } catch {
      toast('Could not export QR file.', 'error');
    }
  };

  const handleCopyShort = async (slug) => {
    const shortUrl = buildShortQrUrl(slug);
    try {
      await navigator.clipboard.writeText(shortUrl);
      toast(`Copied ${shortUrl}`, 'success');
    } catch {
      toast('Could not copy link.', 'error');
    }
  };

  return (
    <div className="myqr-page">
      <div className="myqr-header">
        <div>
          <h1>My QR Codes</h1>
          <p>Create dynamic QR codes whose destination can change anytime without reprinting.</p>
        </div>
        <Link to="/tools/qr-code-generator" className="btn-outline">
          <QrCode size={16} aria-hidden="true" />
          Open QR Designer
        </Link>
      </div>

      {!isLoggedIn ? (
        <section className="myqr-empty-card">
          <QrCode size={32} weight="regular" aria-hidden="true" />
          <h2>Sign in to manage Dynamic QR codes</h2>
          <p>
            Static QR codes in our QR Generator work right away without an account. Sign in to create editable `/q/` short links, pause codes anytime, and view scan counts.
          </p>
          <div className="myqr-empty-actions">
            <button type="button" className="btn-primary" onClick={() => toggleAuthModal('login')}>
              Sign In
            </button>
            <Link to="/tools/qr-code-generator" className="btn-outline">
              Use Static QR Generator
            </Link>
          </div>
        </section>
      ) : (
        <>
          <form className="myqr-create-card" onSubmit={handleCreate}>
            <h2>New Dynamic QR</h2>
            <div className="myqr-create-grid">
              <label className="myqr-field">
                <span>Name</span>
                <input
                  type="text"
                  placeholder="Product Packaging Insert"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={80}
                />
              </label>
              <label className="myqr-field">
                <span>Destination URL (public HTTPS only)</span>
                <input
                  type="url"
                  required
                  placeholder="https://example.com/offer"
                  value={newDest}
                  onChange={(e) => setNewDest(e.target.value)}
                />
              </label>
              <div className="myqr-create-submit">
                <button type="submit" className="btn-primary" disabled={creating}>
                  <Plus size={16} weight="bold" aria-hidden="true" />
                  {creating ? 'Creating…' : 'Create Dynamic QR'}
                </button>
              </div>
            </div>
          </form>

          {loadError && <div className="tool-error" role="alert">{loadError}</div>}

          {loading ? (
            <div className="myqr-empty-card"><p>Loading your QR codes…</p></div>
          ) : codes.length === 0 ? (
            <section className="myqr-empty-card">
              <QrCode size={28} aria-hidden="true" />
              <h2>No dynamic QR codes yet</h2>
              <p>Create your first dynamic QR code above. Once downloaded or printed, you can update its HTTPS destination here without reprinting.</p>
            </section>
          ) : (
            <div className="myqr-list" role="list">
              {codes.map((code) => {
                const shortUrl = buildShortQrUrl(code.slug);
                const isEditing = editingSlug === code.slug;
                const busy = savingSlug === code.slug;
                return (
                  <article key={code.slug} className={`myqr-row ${code.paused ? 'is-paused' : ''}`} role="listitem">
                    <QrThumb value={shortUrl} size={76} />

                    <div className="myqr-row-main">
                      {isEditing ? (
                        <div className="myqr-edit-form">
                          <label className="myqr-field">
                            <span>Name</span>
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              maxLength={80}
                            />
                          </label>
                          <label className="myqr-field">
                            <span>Destination URL (HTTPS)</span>
                            <input
                              type="url"
                              value={editDest}
                              onChange={(e) => setEditDest(e.target.value)}
                            />
                          </label>
                          <div className="myqr-edit-actions">
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={busy}
                              onClick={() => handleSaveEdit(code.slug)}
                            >
                              <Check size={14} weight="bold" aria-hidden="true" /> Save
                            </button>
                            <button
                              type="button"
                              className="btn-outline"
                              onClick={() => setEditingSlug(null)}
                            >
                              <X size={14} aria-hidden="true" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="myqr-row-top">
                            <h3>{code.name}</h3>
                            <span className={`myqr-status ${code.paused ? 'is-paused' : 'is-active'}`}>
                              {code.paused ? 'Paused' : 'Active'}
                            </span>
                            <span className="myqr-scans">{Number(code.scanCount || 0)} scans</span>
                          </div>
                          <div className="myqr-short-line">
                            <code>{shortUrl}</code>
                            <button
                              type="button"
                              className="myqr-icon-btn"
                              onClick={() => handleCopyShort(code.slug)}
                              aria-label="Copy short URL"
                              title="Copy short URL"
                            >
                              <Copy size={14} aria-hidden="true" />
                            </button>
                            <a
                              href={code.shortPath}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="myqr-icon-btn"
                              aria-label="Test short QR redirect"
                              title="Test short QR redirect"
                            >
                              <ArrowSquareOut size={14} aria-hidden="true" />
                            </a>
                          </div>
                          <div className="myqr-dest-line">
                            Redirects to: <span>{code.destination}</span>
                          </div>
                        </>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="myqr-row-actions">
                        <button
                          type="button"
                          className="btn-outline myqr-btn-sm"
                          onClick={() => handleDownload(code, 'png')}
                        >
                          <DownloadSimple size={14} aria-hidden="true" /> PNG
                        </button>
                        <button
                          type="button"
                          className="btn-outline myqr-btn-sm"
                          onClick={() => handleDownload(code, 'svg')}
                        >
                          SVG
                        </button>
                        <button
                          type="button"
                          className="btn-outline myqr-btn-sm"
                          disabled={busy}
                          onClick={() => handleStartEdit(code)}
                        >
                          <PencilSimple size={14} aria-hidden="true" /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-outline myqr-btn-sm"
                          disabled={busy}
                          onClick={() => handleTogglePause(code)}
                        >
                          {code.paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                          {code.paused ? 'Resume' : 'Pause'}
                        </button>
                        <button
                          type="button"
                          className="myqr-del-btn"
                          disabled={busy}
                          onClick={() => handleDelete(code)}
                          aria-label={`Delete ${code.name}`}
                          title="Delete QR code"
                        >
                          <Trash size={15} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

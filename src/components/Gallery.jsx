import PhotoBatch from './search/PhotoBatch';
import { useState, useEffect, useCallback, useMemo, useContext, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Heart, DownloadSimple, ArrowSquareOut, LinkSimple } from '@phosphor-icons/react';
import { searchMedia } from '../lib/mediaApi';
import { trackDownload } from '../lib/analytics';
import { AppContext } from '../context/AppContext';
import { useToast } from './Toast';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { EmptyState, ErrorState, Skeleton } from './ui/States';
import JustifiedGallery from './ui/JustifiedGallery';

const USAGE_KEYWORDS = {
  'Hero Section': 'wide banner',
  'Blog Banner': 'banner',
  'LinkedIn Post': 'professional',
  'Instagram Post': 'square',
  'Website Background': 'background texture',
  'Mobile App': 'mobile screen',
  'Presentation': 'presentation slide',
};

// License checks run on each result's own license text.
const NON_COMMERCIAL = /\bNC\b|non-?commercial/i;
const PUBLIC_DOMAIN = /\bcc0\b|public domain|\bpdm\b/i;
function licenseMatches(item, want) {
  const lic = String(item.license || '');
  if (want === 'cc0') return PUBLIC_DOMAIN.test(lic);
  if (want === 'commercial') return !NON_COMMERCIAL.test(lic) && !/editorial/i.test(lic);
  return true;
}

const PROVIDER_NAMES = { unsplash: 'Unsplash', pexels: 'Pexels', pixabay: 'Pixabay', openverse: 'Openverse', wikimedia: 'Wikimedia', iconify: 'Iconify' };
const providerLabel = (key) => PROVIDER_NAMES[key] || key;
function listJoin(names) {
  try { return new Intl.ListFormat('en', { type: 'conjunction' }).format(names); } catch { return names.join(', '); }
}

function toLegacy(item) {
  return {
    id: item.id,
    urls: { regular: item.preview || item.thumbnail, full: item.downloadUrl || item.preview || item.thumbnail },
    alt_description: item.title,
    width: item.width,
    height: item.height,
    user: { name: item.creator, username: item.creator, profile_image: { medium: item.sourceLogo } },
    license: item.license,
    _normalized: item,
  };
}

function normalizeLookupPayload(id, data) {
  return {
    id: data.id || id,
    type: 'photo',
    title: data.title || 'Stock Asset',
    thumbnail: data.previewUrl || data.downloadUrl || '',
    preview: data.previewUrl || data.downloadUrl || '',
    downloadUrl: data.downloadUrl || data.previewUrl || '',
    source: data.source || 'Archive',
    creator: data.author || 'Creator',
    creatorProfile: data.authorUrl || '',
    originalUrl: data.downloadUrl || data.previewUrl || '',
    license: data.license || 'Free license',
    licenseUrl: 'https://creativecommons.org',
    attributionRequired: Boolean(data.attributionRequired),
    width: data.width || 1200,
    height: data.height || 900,
  };
}

export default function Gallery({
  initialQuery = '',
  type = 'photo',
  filters = {},
  selectedSources = [],
  page = 1,
  onPageChange,
  onClearFilters,
  onCountChange,
  onStatusChange,
  variant = 'default',
  compact = false,
  selectedAssetId = '',
  onSelectAsset,
  onCloseAsset,
}) {
  const { toggleFavorite, isFavorite, logDownload } = useContext(AppContext);
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [isFetching, setIsFetching] = useState(Boolean(initialQuery));
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);
  const [providerErrors, setProviderErrors] = useState(null);
  const [directAsset, setDirectAsset] = useState(null);
  const [directLoading, setDirectLoading] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const lastBaseKey = useRef('');

  const activeSources = useMemo(() => new Set(selectedSources), [selectedSources]);
  const filtersKey = JSON.stringify(filters);
  const sourcesKey = JSON.stringify(selectedSources);

  const runSearch = useCallback(async (baseQuery, mediaType, targetPage, filterOpts, sourceList, signal) => {
    let query = baseQuery;
    if (filterOpts.usage && filterOpts.usage !== 'any' && USAGE_KEYWORDS[filterOpts.usage]) {
      query += ` ${USAGE_KEYWORDS[filterOpts.usage]}`;
    }
    if (filterOpts.style && filterOpts.style !== 'any') {
      query += ` ${filterOpts.style}`;
    }

    const maxPages = Math.min(Math.max(1, Number(targetPage) || 1), 6);
    const merged = [];
    const seenIds = new Set();
    let lastErrors = null;
    let latestPageHadResults = false;

    for (let p = 1; p <= maxPages; p++) {
      const res = await searchMedia(query, {
        type: mediaType,
        page: p,
        perPage: 24,
        sources: sourceList.length ? sourceList : undefined,
        orientation: filterOpts.orientation,
        color: filterOpts.color,
        license: filterOpts.license === 'cc0' ? 'cc0' : undefined,
        sort: filterOpts.sort,
        signal,
      });
      if (res?.providerErrors && Object.keys(res.providerErrors).length) {
        lastErrors = { ...(lastErrors || {}), ...res.providerErrors };
      }
      const batch = Array.isArray(res?.results) ? res.results : [];
      if (p === maxPages) latestPageHadResults = batch.length > 0;
      for (const item of batch) {
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id);
          merged.push(item);
        }
      }
      if (batch.length === 0) break;
    }

    return { merged, latestPageHadResults, lastErrors };
  }, []);

  useEffect(() => {
    if (!initialQuery) return undefined;
    const controller = new AbortController();
    let active = true;

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setIsFetching(true);
        setError(null);
        setProviderErrors(null);
        // New query, type or filters: drop old results. Load more keeps them.
        const baseKey = `${initialQuery}|${type}|${filtersKey}|${sourcesKey}`;
        if (lastBaseKey.current !== baseKey) setItems([]);
        lastBaseKey.current = baseKey;
        return runSearch(initialQuery, type, page, JSON.parse(filtersKey), JSON.parse(sourcesKey), controller.signal);
      })
      .then((res) => {
        if (!active || !res) return;
        setItems(res.merged);
        setHasMore(res.latestPageHadResults);
        setProviderErrors(res.lastErrors);
        if (res.merged.length === 0 && res.lastErrors) {
          const names = Object.keys(res.lastErrors).join(', ');
          setError({ code: 'provider_failed', message: `Search failed from: ${names}.` });
        }
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setHasMore(false);
        setItems([]);
        setError({ message: err?.message || 'Could not reach search service.', code: err?.code });
      })
      .finally(() => {
        if (active) setIsFetching(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [initialQuery, type, page, filtersKey, sourcesKey, retryTick, runSearch]);

  const displayed = useMemo(() => {
    return items.filter((item) => {
      if (activeSources.size > 0 && !activeSources.has(item.source) && !activeSources.has(String(item.source || '').toLowerCase())) {
        return false;
      }
      if (filters.license && !licenseMatches(item, filters.license)) return false;
      if (filters.filetype && filters.filetype !== 'all') {
        const urlStr = String(item.downloadUrl || item.preview || '').toLowerCase();
        if (filters.filetype === 'svg' && item.type !== 'icon' && !urlStr.includes('.svg')) return false;
        if (filters.filetype === 'png' && !urlStr.includes('.png') && item.type !== 'icon') return false;
      }
      return true;
    });
  }, [items, activeSources, filters.filetype, filters.license]);

  useEffect(() => {
    onCountChange?.(displayed.length);
  }, [displayed.length, onCountChange]);

  // One status for the page header: loading, ok, empty (successful search) or failed.
  const failedKeys = providerErrors ? Object.keys(providerErrors) : [];
  const statusState = isFetching && items.length === 0
    ? 'loading'
    : error && displayed.length === 0
      ? 'failed'
      : displayed.length === 0
        ? (initialQuery ? 'empty' : 'idle')
        : 'ok';
  const failedKey = failedKeys.join(',');
  useEffect(() => {
    onStatusChange?.({ state: statusState, count: displayed.length, failed: failedKey ? failedKey.split(',') : [] });
  }, [statusState, displayed.length, failedKey, onStatusChange]);

  const matchedAsset = useMemo(
    () => (selectedAssetId ? items.find((i) => String(i.id) === String(selectedAssetId)) || null : null),
    [items, selectedAssetId]
  );

  useEffect(() => {
    if (!selectedAssetId || matchedAsset) return undefined;
    let alive = true;
    Promise.resolve()
      .then(() => {
        if (alive) setDirectLoading(true);
        return fetch(`/api/v1/images?id=${encodeURIComponent(selectedAssetId)}`);
      })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Lookup failed'))))
      .then((data) => {
        if (alive && data?.ok) setDirectAsset(normalizeLookupPayload(selectedAssetId, data));
      })
      .catch(() => {
        if (alive) setDirectAsset(null);
      })
      .finally(() => {
        if (alive) setDirectLoading(false);
      });
    return () => { alive = false; };
  }, [selectedAssetId, matchedAsset]);

  const activePreviewItem = selectedAssetId ? (matchedAsset || directAsset) : null;

  const downloadAsset = async (item, e, maxWidth = null) => {
    e?.stopPropagation?.();
    const url = item.downloadUrl || item.preview || item.thumbnail;
    if (!url) return;
    try {
      logDownload?.(toLegacy(item));
      trackDownload(item.source, item.type);
      let blob;
      if (maxWidth && item.type !== 'video' && item.type !== 'icon') {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = item.preview || url;
          });
          const scale = Math.min(1, maxWidth / (img.naturalWidth || maxWidth));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.naturalWidth || maxWidth) * scale));
          canvas.height = Math.max(1, Math.round((img.naturalHeight || maxWidth) * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
        } catch {
          blob = null;
        }
      }
      if (!blob) {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch blocked');
        blob = await res.blob();
      }
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const ext = item.type === 'video' ? 'mp4' : item.type === 'icon' ? 'svg' : 'jpg';
      a.href = objUrl;
      a.download = `pikfinder-${(item.title || 'asset').replace(/[^a-z0-9]+/gi, '-').slice(0, 48).toLowerCase()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
      window.dispatchEvent(new CustomEvent('pikfinder:task-completed'));
      toast('Download started');
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
      window.dispatchEvent(new CustomEvent('pikfinder:task-completed'));
    }
  };

  const failedProviderNames = failedKeys.map(providerLabel);
  const activeFilterEntries = Object.entries(filters).filter(([k, v]) => Boolean(v) && k !== 'sort');
  const isLibrary = variant === 'library';
  const retry = () => setRetryTick((t) => t + 1);

  return (
    <section aria-label="Search results" className={isLibrary ? 'sx-results' : undefined} style={isLibrary ? undefined : { paddingBlock: '24px 64px' }}>
      {failedProviderNames.length > 0 && displayed.length > 0 && (
        <p className="sx-notice" role="status">
          Showing partial results. {listJoin(failedProviderNames)} did not respond.{' '}
          <button type="button" className="sx-link" onClick={retry}>Try again</button>
        </p>
      )}

      {isFetching && items.length === 0 && (
        <div className="sx-skeleton-grid" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="sx-skeleton" style={{ aspectRatio: i % 3 === 0 ? '3 / 4' : i % 3 === 1 ? '4 / 3' : '1 / 1' }} />
          ))}
        </div>
      )}

      {!isFetching && error && displayed.length === 0 && (
        isLibrary ? (
          <div className="sx-state" role="alert">
            <p className="sx-state-title">Search is not responding</p>
            <p className="sx-state-text">
              {error.code === 'no_providers'
                ? `No ${type} sources are set up in this environment.`
                : failedProviderNames.length
                  ? `${listJoin(failedProviderNames)} did not return results. Your query and filters are saved.`
                  : 'We could not reach the search service. Your query and filters are saved.'}
            </p>
            <button type="button" className="sx-btn sx-btn-secondary" onClick={retry}>Try again</button>
          </div>
        ) : (
          <ErrorState
            title="Could not load search results"
            description={error.code === 'no_providers' ? `No ${type} providers are configured in this environment.` : error.message}
            onRetry={retry}
          />
        )
      )}

      {!isFetching && !error && initialQuery && displayed.length === 0 && (
        isLibrary ? (
          <div className="sx-state">
            <p className="sx-state-title">No {type === 'photo' ? 'photos' : type === 'video' ? 'videos' : 'icons'} found for "{initialQuery}"</p>
            <p className="sx-state-text">
              {activeFilterEntries.length > 0 ? 'Remove a filter or try a broader word.' : 'Try a broader word or another media type.'}
            </p>
            {activeFilterEntries.length > 0 && (
              <button type="button" className="sx-btn sx-btn-secondary" onClick={onClearFilters}>Clear filters</button>
            )}
          </div>
        ) : (
          <EmptyState
            title={`No ${type} results for "${initialQuery}"`}
            description={activeFilterEntries.length > 0 ? 'Try removing one of the active filters.' : 'Try a broader keyword or switch to another media tab.'}
            action={activeFilterEntries.length > 0 ? (
              <Button variant="primary" size="sm" onClick={onClearFilters}>Clear all filters</Button>
            ) : null}
          />
        )
      )}

      {displayed.length > 0 && (
        <PhotoBatch enabled={isLibrary && type === "photo"} items={displayed} key={JSON.stringify([initialQuery,type,filtersKey,sourcesKey])}>
        <JustifiedGallery
          items={displayed}
          isFavorite={isFavorite}
          onToggleFavorite={(item) => toggleFavorite(toLegacy(item))}
          onDownload={downloadAsset}
          onOpen={(item) => {
            setDirectAsset(item);
            onSelectAsset?.(item);
          }}
          desktopRowHeight={compact ? 172 : isLibrary ? 260 : 240}
          tabletRowHeight={compact ? 138 : isLibrary ? 200 : 160}
          gap={isLibrary ? 8 : 14}
          mobileColumns={compact ? 3 : isLibrary ? 2 : 1}
        />
        </PhotoBatch>
      )}

      {displayed.length > 0 && hasMore && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32, gap: 12, alignItems: 'center' }}>
          <Button
            variant="secondary"
            size="md"
            loading={isFetching}
            loadingText="Loading…"
            onClick={() => onPageChange?.(page + 1)}
          >
            Load more
          </Button>
        </div>
      )}

      {selectedAssetId && !activePreviewItem && directLoading && (
        <Dialog open onClose={onCloseAsset} title="Loading asset preview">
          <div style={{ padding: 32 }}>
            <Skeleton height={360} />
          </div>
        </Dialog>
      )}

      {activePreviewItem && (
        <AssetPreviewDialog key={activePreviewItem.id}
          item={activePreviewItem}
          relatedPool={items}
          favorite={isFavorite(activePreviewItem.id)}
          onToggleFavorite={() => toggleFavorite(toLegacy(activePreviewItem))}
          onDownload={(maxWidth, e) => downloadAsset(activePreviewItem, e, maxWidth)}
          onSelectRelated={(nextItem) => {
            setDirectAsset(nextItem);
            onSelectAsset?.(nextItem);
          }}
          onClose={onCloseAsset}
        />
      )}
    </section>
  );
}


const filler = new Set('the and for with from that this over under into near against image photo picture stock view showing background beautiful stunning high quality free close featuring'.split(' '));
function subjects(asset) {
  const tags = Array.isArray(asset.tags) ? asset.tags.map(t=>t?.title || t).join(' ') : asset.tags || '';
  const words = (tags+' '+(asset.title||'')).toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) || [];
  return [...new Set(words.filter(w=>!filler.has(w)))].slice(0,12);
}
function rankRelated(item, pool) {
  const terms = new Set(subjects(item));
  const shape = a=>Math.sign(a.width-a.height);
  return pool.filter(r=>String(r.id)!==String(item.id) && r.type===item.type)
    .map(r=>({r,score: subjects(r).filter(t=>terms.has(t)).length*4 + Number(shape(item)===shape(r)) + Number(Boolean(item.creator)&&item.creator===r.creator)}))
    .sort((a,b)=>b.score-a.score).slice(0,6).map(entry=>entry.r);
}

function AssetPreviewDialog({
  item,
  relatedPool,
  favorite,
  onToggleFavorite,
  onDownload,
  onSelectRelated,
  onClose,
}) {
  const toast = useToast();
  const [sizeChoice, setSizeChoice] = useState('original');
  const [fetchedRelated, setFetchedRelated] = useState([]);

  const keywords = subjects(item).slice(0,4).join(' ');
  const poolMatches = useMemo(()=>rankRelated(item,relatedPool || []),[item,relatedPool]);
  useEffect(() => {
    if (poolMatches.length >= 3 || !keywords || item.type==='icon') return;
    let alive = true;
    searchMedia(keywords, {type:item.type,perPage:12})
      .then(res=>{if(alive)setFetchedRelated(res?.results || [])})
      .catch(()=>{if(alive)setFetchedRelated([])});
    return ()=>{alive=false};
  },[keywords,item.type,poolMatches.length]);
  const related = poolMatches.length>=3 ? poolMatches : rankRelated(item,[...new Map([...poolMatches,...fetchedRelated].map(r=>[r.id,r])).values()]);
  const maxWidth = sizeChoice === 'large' ? 1600 : sizeChoice === 'medium' ? 1000 : null;
  const dimsText = item.width && item.height ? `${item.width} x ${item.height} px` : 'Original resolution';

  return (
    <Dialog open onClose={onClose} labelledBy="asset-preview-title" maxWidth={1040}>
      <div className="lt-preview-grid">
        <div className="lt-preview-stage" style={item.type === 'icon' ? { backgroundColor: '#FFFFFF' } : undefined}>
          {item.type === 'video' ? (
            <video src={item.preview} poster={item.thumbnail || undefined} controls autoPlay loop />
          ) : (
            <img
              src={item.preview || item.thumbnail}
              alt={`${item.title || 'Stock asset'} by ${item.creator || 'Creator'}`}
              width={item.width || 800}
              height={item.height || 600}
            />
          )}
        </div>

        <div className="lt-preview-sidebar">
          <div>
            <p className="lt-meta" style={{ margin: '0 0 6px' }}>{item.source}</p>
            <h2 id="asset-preview-title" className="lt-h2">{item.title || 'Untitled Asset'}</h2>
            <p className="lt-body-s" style={{ marginTop: 6, marginBottom: 0 }}>
              Creator:{' '}
              {item.creatorProfile ? (
                <a href={item.creatorProfile} target="_blank" rel="noopener noreferrer nofollow" style={{ color: 'var(--accent-strong)' }}>
                  {item.creator}
                </a>
              ) : (
                <strong>{item.creator || 'Contributor'}</strong>
              )}
            </p>
          </div>

          <div style={{ borderTop: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)', paddingBlock: 12, display: 'grid', gap: 6, fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="lt-meta">License</span>
              <a
                href={item.licenseUrl || '/license'}
                target={item.licenseUrl?.startsWith('http') ? '_blank' : undefined}
                rel={item.licenseUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                style={{ color: 'var(--accent-strong)', textAlign: 'right' }}
              >
                {item.license || 'Free commercial license'}
              </a>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="lt-meta">Dimensions</span>
              <span className="lt-tabular" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{dimsText}</span>
            </div>
          </div>

          {item.type === 'photo' && (
            <div className="lt-field">
              <label className="lt-label" htmlFor="preview-size-select">Download size</label>
              <select
                id="preview-size-select"
                className="lt-select"
                value={sizeChoice}
                onChange={(e) => setSizeChoice(e.target.value)}
              >
                <option value="original">Original ({dimsText})</option>
                <option value="large">Large (max 1600 px)</option>
                <option value="medium">Medium (max 1000 px)</option>
              </select>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Button variant="primary" size="lg" onClick={(e) => onDownload(maxWidth, e)}>
              <DownloadSimple size={18} aria-hidden="true" />
              Download
            </Button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Button variant="secondary" size="md" aria-pressed={favorite} onClick={onToggleFavorite}>
                <Heart size={16} weight={favorite ? 'fill' : 'regular'} aria-hidden="true" />
                {favorite ? 'Saved' : 'Save'}
              </Button>

              {item.type !== 'video' ? (
                <Link
                  to={`/studio?img=${encodeURIComponent(item.preview || item.thumbnail)}`}
                  className="lt-btn lt-btn-secondary lt-btn-md"
                >
                  Edit in Studio
                </Link>
              ) : (
                <a
                  href={item.originalUrl || item.preview}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="lt-btn lt-btn-secondary lt-btn-md"
                >
                  <ArrowSquareOut size={16} aria-hidden="true" />
                  Source
                </a>
              )}
            </div>

            <Button
              variant="tertiary"
              size="sm"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                toast('Copied shareable preview link');
              }}
            >
              <LinkSimple size={15} aria-hidden="true" />
              Copy preview link
            </Button>
          </div>

          {keywords && <Link className="lt-btn lt-btn-secondary lt-btn-md" to={'/search?'+new URLSearchParams({q:keywords,type:item.type||'photo'})}>
            Find similar {item.type==='video'?'videos':item.type==='icon'?'icons':'photos'}
          </Link>}
          {related.length > 0 && (
            <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 12 }}>
              <p className="lt-meta" style={{ margin: '0 0 8px' }}>Related results</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {related.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectRelated(r)}
                    aria-label={`Preview ${r.title || 'related asset'}`}
                    style={{ padding: 0, border: '1px solid var(--rule)', borderRadius: 2, overflow: 'hidden', background: 'var(--surface-sunken)', cursor: 'pointer', aspectRatio: '4 / 3' }}
                  >
                    <img
                      src={r.thumbnail || r.preview}
                      alt={r.title || 'Related asset'}
                      loading="lazy"
                      width={160}
                      height={120}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}

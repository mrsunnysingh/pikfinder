import SearchPins from '../components/SearchPins';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MagnifyingGlass, X, SlidersHorizontal } from '@phosphor-icons/react';
import Gallery from '../components/Gallery';
import FilterSheet from '../components/search/FilterSheet';
import { useSeo } from '../hooks/useSeo';
import { SITE_URL } from '../tools/registry';
import '../styles/search.css';
import '../styles/discoveryPanel.css';

const VALID_TYPES = new Set(['photo', 'video', 'icon']);
const TYPE_TABS = [
  { value: 'photo', label: 'Photos' },
  { value: 'video', label: 'Videos' },
  { value: 'icon', label: 'Icons' },
];

// Only filters that change results. Orientation, color and source go to providers;
// license is checked against each result's own license.
const SEARCH_FILTERS = [
  {
    key: 'orientation',
    label: 'Orientation',
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'Any' },
      { value: 'landscape', label: 'Landscape' },
      { value: 'portrait', label: 'Portrait' },
      { value: 'square', label: 'Square' },
    ],
  },
  {
    key: 'color',
    label: 'Color',
    defaultValue: 'any',
    options: [
      { value: 'any', label: 'Any' },
      { value: 'black', label: 'Black' },
      { value: 'white', label: 'White' },
      { value: 'blue', label: 'Blue' },
      { value: 'green', label: 'Green' },
      { value: 'purple', label: 'Violet' },
      { value: 'red', label: 'Red' },
      { value: 'yellow', label: 'Yellow' },
    ],
  },
  {
    key: 'license',
    label: 'License',
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'Any' },
      { value: 'commercial', label: 'Commercial use' },
      { value: 'cc0', label: 'Public domain' },
    ],
  },
  {
    key: 'sources',
    label: 'Source',
    defaultValue: 'all',
    options: [
      { value: 'all', label: 'All sources' },
      { value: 'pexels', label: 'Pexels' },
      { value: 'pixabay', label: 'Pixabay' },
      { value: 'unsplash', label: 'Unsplash' },
      { value: 'openverse', label: 'Openverse' },
      { value: 'wikimedia', label: 'Wikimedia' },
    ],
  },
];

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevant' },
  { value: 'newest', label: 'Newest' },
];

const FILTER_KEYS = SEARCH_FILTERS.map((f) => f.key);
const STALE_KEYS = ['people', 'filetype', 'fileType'];

function readFilters(params) {
  const out = {};
  for (const f of SEARCH_FILTERS) {
    const raw = params.get(f.key);
    out[f.key] = f.options.some((o) => o.value === raw) ? raw : f.defaultValue;
  }
  return out;
}

const numberFmt = new Intl.NumberFormat();

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').trim();
  const type = VALID_TYPES.has(params.get('type')) ? params.get('type') : 'photo';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const sort = params.get('sort') === 'newest' ? 'newest' : 'relevance';
  const assetId = params.get('asset') || '';

  const [compact,setCompact]=useState(false);
  const inputRef = useRef(null);
  const filterBtnRef = useRef(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const [status, setStatus] = useState({ state: 'idle', count: 0, failed: [] });

  // Neutral library surface for the shared header while Search is open.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.surface = 'library';
    return () => { delete root.dataset.surface; };
  }, []);

  const filterValues = useMemo(() => readFilters(params), [params]);
  const activeFilters = SEARCH_FILTERS.filter((f) => filterValues[f.key] !== f.defaultValue);

  const pinnedParams = new URLSearchParams({ q, type });
  for (const { key } of activeFilters) pinnedParams.set(key, filterValues[key]);
  if (sort !== 'relevance') pinnedParams.set('sort', sort);

  // Shape passed to the results component.
  const galleryFilters = useMemo(() => {
    const clean = {};
    if (filterValues.orientation !== 'all') clean.orientation = filterValues.orientation;
    if (filterValues.color !== 'any') clean.color = filterValues.color;
    if (filterValues.license !== 'all') clean.license = filterValues.license;
    if (sort !== 'relevance') clean.sort = sort;
    return clean;
  }, [filterValues, sort]);

  const selectedSources = useMemo(
    () => (filterValues.sources !== 'all' ? [filterValues.sources] : []),
    [filterValues.sources]
  );

  useSeo({
    title: q ? `${q} photos, videos and icons | PikFinder` : 'Search free photos, videos and icons | PikFinder',
    description: 'Search free photos, videos and icons from Pexels, Pixabay, Unsplash, Openverse and Wikimedia Commons, with the source and license shown for every result.',
    canonical: `${SITE_URL}/search${q ? `?q=${encodeURIComponent(q)}` : ''}`,
  });

  const update = useCallback((mutate) => {
    const next = new URLSearchParams(params);
    STALE_KEYS.forEach((k) => next.delete(k));
    mutate(next);
    setParams(next);
  }, [params, setParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const value = (inputRef.current?.value || '').trim();
    update((next) => {
      if (value) next.set('q', value);
      else next.delete('q');
      next.delete('page');
      next.delete('asset');
    });
    inputRef.current?.blur();
  };

  const clearQuery = () => {
    if (inputRef.current) inputRef.current.value = '';
    inputRef.current?.focus();
  };

  const setType = (value) => update((next) => {
    if (value === 'photo') next.delete('type');
    else next.set('type', value);
    next.delete('page');
  });

  const applyFilters = (draft) => update((next) => {
    for (const f of SEARCH_FILTERS) {
      if (draft[f.key] && draft[f.key] !== f.defaultValue) next.set(f.key, draft[f.key]);
      else next.delete(f.key);
    }
    next.delete('page');
  });

  const removeFilter = (key) => update((next) => {
    next.delete(key);
    next.delete('page');
  });

  const clearFilters = () => update((next) => {
    FILTER_KEYS.forEach((k) => next.delete(k));
    next.delete('page');
  });

  const setSort = (value) => update((next) => {
    if (value === 'relevance') next.delete('sort');
    else next.set('sort', value);
    next.delete('page');
  });

  const statusText = !q
    ? ''
    : status.state === 'loading'
      ? 'Searching…'
      : status.state === 'failed'
        ? 'Search unavailable'
        : status.state === 'empty'
          ? 'No results'
          : status.state === 'ok'
            ? `${numberFmt.format(status.count)} ${status.count === 1 ? 'result' : 'results'}`
            : '';

  return (
    <div className="sx-page pf-discovery" data-browse={!q}>
      <div className="sx-top">
        <div className="sx-wrap">
          {!q && <div className="discover-intro">
            <h1>Find free stock <span>{type==='video'?'videos':type==='icon'?'icons':'photos'}</span></h1>
            <p>Search by subject, mood or style. Check the source and license on each result.</p>
          </div>}
          {q && <h1 style={{fontSize:'clamp(20px, 2.2vw, 32px)',letterSpacing:'-.035em',overflowWrap:'anywhere',margin:'0 0 14px',color:'var(--sx-ink)'}}>{q}</h1>}
          <form className="sx-query" onSubmit={handleSubmit} role="search" aria-label="Search the library">
            <MagnifyingGlass className="sx-query-icon" size={18} aria-hidden="true" />
            <label htmlFor="sx-q" className="sr-only">Search photos, videos and icons</label>
            <input
              key={q}
              ref={inputRef}
              id="sx-q"
              name="q"
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck="false"
              defaultValue={q}
              placeholder={type==='video'?'Search videos':type==='icon'?'Search icons':'Search photos'}
            />
            {q && (
              <button type="button" className="sx-query-clear" onClick={clearQuery} aria-label="Clear search text">
                <X size={16} aria-hidden="true" />
              </button>
            )}
            <button type="submit" className="sx-query-submit">Search</button>
          </form>

          <div className="sx-row">
          <div className="sx-tabs" role="group" aria-label="Media type">
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                className="sx-tab"
                aria-pressed={type === tab.value}
                onClick={() => setType(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {q && (
            <div className="sx-bar">
              <p className="sx-status" role="status" aria-live="polite">{statusText}</p>
              <div className="sx-bar-controls">
                <button
                  ref={filterBtnRef}
                  type="button"
                  className="sx-control"
                  aria-haspopup="dialog"
                  aria-expanded={sheetOpen}
                  onClick={() => setSheetOpen(true)}
                >
                  <SlidersHorizontal size={16} aria-hidden="true" />
                  Filters
                  {activeFilters.length > 0 && <span className="sx-count">{activeFilters.length}</span>}
                </button>
                <label className="sx-control sx-sort">
                  <span className="sr-only">Sort results</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort results">
                    {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
              </div>
            </div>
          )}
          </div>

          {activeFilters.length > 0 && (
            <div className="sx-chips" aria-label="Active filters">
              {activeFilters.map((f) => {
                const opt = f.options.find((o) => o.value === filterValues[f.key]);
                return (
                  <button
                    key={f.key}
                    type="button"
                    className="sx-chip"
                    onClick={() => removeFilter(f.key)}
                    aria-label={`Remove filter ${f.label}: ${opt?.label}`}
                  >
                    {opt?.label}
                    <X size={12} weight="bold" aria-hidden="true" />
                  </button>
                );
              })}
              <button type="button" className="sx-chip-clear" onClick={clearFilters}>Clear all</button>
            </div>
          )}
        </div>
      </div>

      <div className="sx-wrap">
        {q && !assetId && <div className="pf-view-row">
        {type==='photo' && <div className="photo-shapes" role="group" aria-label="Photo orientation">
          {SEARCH_FILTERS.find(f=>f.key==='orientation').options.map(opt=>
            <button key={opt.value} aria-pressed={filterValues.orientation===opt.value}
              onClick={()=>applyFilters({...filterValues,orientation:opt.value})}>{opt.value==='all'?'All shapes':opt.label}</button>)}
        </div>}
        <div className="photo-shapes pf-density" role="group" aria-label="Result size">
          <button aria-pressed={!compact} onClick={()=>setCompact(false)}>Large</button>
          <button aria-pressed={compact} onClick={()=>setCompact(true)}>Compact</button>
        </div></div>}
        {!assetId && <SearchPins key={pinnedParams.toString()} url={q ? '/search?' + pinnedParams : null} />}
        {q || assetId ? (
          <Gallery
            initialQuery={q}
            type={type}
            filters={galleryFilters}
            selectedSources={selectedSources}
            page={page}
            onPageChange={(p) => update((next) => { if (p > 1) next.set('page', String(p)); else next.delete('page'); })}
            onClearFilters={clearFilters}
            onStatusChange={setStatus}
            selectedAssetId={assetId}
            onSelectAsset={(item) => update((next) => next.set('asset', String(item.id)))}
            onCloseAsset={() => update((next) => next.delete('asset'))}
            compact={compact}
            variant="library"
          />
        ) : (
          <div className="sx-start">
            <h2 className="sx-start-title">Explore by theme</h2>
            <div className="sx-start-links">
              {(type==='icon'?['Nature','Business','Communication','Travel']:['Mountain landscapes','Modern architecture','Abstract shapes','Ocean waves']).map((ex) => (
                <button key={ex} type="button" className="discover-theme" onClick={() => update((next) => { next.set('q', ex); next.delete('page'); })}>
                  <span aria-hidden="true"/>{ex}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <FilterSheet
        open={sheetOpen}
        filters={SEARCH_FILTERS}
        values={filterValues}
        onApply={applyFilters}
        onClose={closeSheet}
        returnFocusRef={filterBtnRef}
      />
    </div>
  );
}

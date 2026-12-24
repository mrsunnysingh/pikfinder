import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MagnifyingGlass } from '@phosphor-icons/react';
import Gallery from '../components/Gallery';
import SearchFilters from '../components/SearchFilters';
import { useSeo } from '../hooks/useSeo';
import { SITE_URL } from '../tools/registry';

const VALID_TYPES = new Set(['photo', 'video', 'icon']);
const FILTER_KEYS = ['orientation', 'color', 'ai', 'license', 'people', 'fileType', 'sort'];
const TYPE_TABS = [
  { value: 'photo', label: 'Photos' },
  { value: 'video', label: 'Videos' },
  { value: 'icon', label: 'Icons' },
];

// Public search results page. Persists query, media tab, and all filters in URL
// parameters so browser reload preserves the exact view. No ads on raw grids.
export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const urlType = VALID_TYPES.has(params.get('type')) ? params.get('type') : 'photo';
  const [term, setTerm] = useState(q);
  const [localType, setLocalType] = useState(urlType);
  const type = q ? urlType : localType;

  useEffect(() => { setTerm(q); }, [q]);

  const filters = useMemo(() => {
    const f = {};
    for (const key of FILTER_KEYS) {
      const val = params.get(key);
      if (val) f[key] = val;
    }
    return f;
  }, [params]);

  const selectedSources = useMemo(() => {
    const raw = params.get('sources') || '';
    return raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [];
  }, [params]);

  const setFilters = (updater) => {
    const nextFilters = typeof updater === 'function' ? updater(filters) : (updater || {});
    const nextParams = new URLSearchParams(params);
    for (const key of FILTER_KEYS) {
      const val = nextFilters[key];
      if (val) nextParams.set(key, val);
      else nextParams.delete(key);
    }
    setParams(nextParams, { replace: true });
  };

  const setSelectedSources = (nextList) => {
    const nextParams = new URLSearchParams(params);
    if (nextList && nextList.length) nextParams.set('sources', nextList.join(','));
    else nextParams.delete('sources');
    setParams(nextParams, { replace: true });
  };

  const setType = (nextType) => {
    const safeType = VALID_TYPES.has(nextType) ? nextType : 'photo';
    setLocalType(safeType);
    const nextParams = new URLSearchParams(params);
    nextParams.set('type', safeType);
    if (q) setParams(nextParams, { replace: true });
  };

  useSeo({
    title: q ? `${q} - Search | PikFinder` : 'Discover & Search Free Media | PikFinder',
    description: 'Search millions of free, copyright-safe photos, videos, and icons across Unsplash, Pexels, Pixabay, Openverse, and Wikimedia with clear licensing.',
    canonical: `${SITE_URL}/search${q ? `?q=${encodeURIComponent(q)}` : ''}`,
  });

  const submit = (e) => {
    e.preventDefault();
    const next = term.trim();
    if (!next) return;
    const nextParams = new URLSearchParams(params);
    nextParams.set('q', next);
    nextParams.set('type', type);
    setParams(nextParams);
  };

  return (
    <div className="search-page">
      <div className="search-page-bar">
        <div className="search-bar-inner">
          <form className="search-input-wrapper search-page-input" onSubmit={submit} role="search" aria-label="Search stock media">
            <MagnifyingGlass className="search-icon" aria-hidden="true" />
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search free photos, videos & icons…"
              aria-label="Search media"
              autoComplete="off"
            />
            <button type="submit" className="search-submit-btn" aria-label="Submit search">
              <MagnifyingGlass weight="bold" aria-hidden="true" />
            </button>
          </form>

          <div className="search-type-tabs" role="tablist" aria-label="Media format">
            {TYPE_TABS.map((tTab) => (
              <button
                key={tTab.value}
                type="button"
                role="tab"
                aria-selected={type === tTab.value}
                className={`search-type-tab ${type === tTab.value ? 'is-active' : ''}`}
                onClick={() => setType(tTab.value)}
              >
                {tTab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="search-page-body">
        <div className="search-page-head">
          <h1>{q ? <>Results for “{q}”</> : 'Discover free stock media'}</h1>
        </div>

        <SearchFilters filters={filters} setFilters={setFilters} type={type} setType={setType} hideTitle />

        {q ? (
          <Gallery
            initialQuery={q}
            type={type}
            filters={filters}
            selectedSources={selectedSources}
            onSourcesChange={setSelectedSources}
            showHeader={false}
          />
        ) : (
          <div className="studio-empty" style={{ maxWidth: 460, margin: '40px auto' }}>
            <MagnifyingGlass size={28} aria-hidden="true" />
            <p>Start typing above to search millions of free photos, videos, and icons.</p>
          </div>
        )}
      </div>
    </div>
  );
}

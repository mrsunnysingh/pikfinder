import '../styles/carouselDesigner.css';
import SearchPins from '../components/SearchPins';
import {ClientProjects} from '../components/QuickExport';
import '../styles/creative.css';
import '../styles/workspaceHome.css';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { listMyQrCodes } from '../lib/qrApi';
import { loadCustom } from '../business/customTemplates';
import {
  MagnifyingGlass,
  Wrench,
  PaintBrush,
  QrCode,
  FolderSimple,
  Heart,
  ClockCounterClockwise,
  ArrowRight,
} from '@phosphor-icons/react';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardHome() {
  const { isLoggedIn, user, favorites, searchHistory, downloadHistory } = useContext(AppContext);
  const navigate = useNavigate();
  const [panel,setPanel] = useState('Projects');
  const [term, setTerm] = useState('');
  const owner=isLoggedIn?user?.uid:null;
  const [qrState,setQrState]=useState(null);
  const qrLoaded=Boolean(owner && qrState?.owner===owner);
  const qrCodes=qrLoaded?qrState.list:[];

  const favList = Array.isArray(favorites) ? favorites.filter(Boolean) : [];
  const searchList = useMemo(()=>Array.isArray(searchHistory) ? searchHistory.filter(Boolean) : [],[searchHistory]);
  const downList = Array.isArray(downloadHistory) ? downloadHistory.filter(Boolean) : [];

  useEffect(() => {
    let cancelled = false;
    if (!owner) return;
    listMyQrCodes()
      .then(list=>{if(!cancelled)setQrState({owner,list:Array.isArray(list)?list:[]});})
      .catch(()=>{if(!cancelled)setQrState({owner,list:[]});});
    return () => { cancelled = true; };
  }, [owner]);

  const firstName = useMemo(() => String(user?.name || 'there').split(' ')[0], [user]);

  const goSearch = (q) => {
    const query = String(q ?? term ?? '').trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
  };

  // Ordered by actual per-user signals when available, falling back cleanly to core priority:
  // Search, Free Tools, Studio, QR codes, Saved Collections.
  const coreActions = useMemo(() => {
    const items = [
      {
        id: 'search',
        label: 'Discover',
        desc: 'Stock photos, videos, and icons',
        to: '/search',
        icon: MagnifyingGlass,
        score: searchList.length,
      },
      {
        id: 'tools',
        label: 'Free Tools',
        desc: 'Compress, cut out backgrounds, edit PDFs',
        to: '/tools',
        icon: Wrench,
        score: 0,
      },
      {
        id: 'studio',
        label: 'Studio',
        desc: 'Design templates and export graphics',
        to: '/studio',
        icon: PaintBrush,
        score: 0,
      },
      {
        id: 'qr',
        label: 'My QR Codes',
        desc: qrCodes.length ? `${qrCodes.length} dynamic links` : 'Editable short QR codes',
        to: '/qr-codes',
        icon: QrCode,
        score: qrCodes.length,
      },
      {
        id: 'collections',
        label: 'Collections',
        desc: favList.length ? `${favList.length} saved favorites` : 'Organize your saved assets',
        to: '/collections',
        icon: FolderSimple,
        score: favList.length,
      },
    ];
    // Preserve core priority order by default; boost sections with active personal usage above zero.
    return [...items].sort((a, b) => {
      if ((a.score > 0 || b.score > 0) && b.score !== a.score) {
        return b.score - a.score;
      }
      return 0;
    });
  }, [searchList.length, qrCodes.length, favList.length]);

  const recentFavorites = favList.slice(-4).reverse();

  // Real saved designs / Studio session draft stored locally (no fake items)
  const recentProjects = useMemo(() => {
    const out = [];
    try {
      const rawSession = localStorage.getItem('pikfinder-studio-autosave-v1');
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        if (parsed && Array.isArray(parsed.layers) && parsed.layers.length > 0) {
          out.push({
            id: 'session-draft',
            name: parsed.projectName || 'Studio session draft',
            meta: `${parsed.layers.length} layers`,
            to: '/studio',
          });
        }
      }
    } catch { /* ignore */ }
    for (const tpl of loadCustom().slice(0, 4)) {
      out.push({
        id: tpl.id,
        name: tpl.name || 'Saved template',
        meta: tpl.category || 'Custom template',
        to: `/studio?custom=${encodeURIComponent(tpl.id)}`,
      });
    }
    return out.slice(0, 4);
  }, []);
  const recentSearches = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const q of searchList) {
      const cleaned = String(q || '').trim();
      const key = cleaned.toLowerCase();
      if (!cleaned || seen.has(key)) continue;
      seen.add(key);
      out.push(cleaned);
      if (out.length >= 6) break;
    }
    return out;
  }, [searchList]);

  return (
    <div className="dash-clean pf-dashboard">
      <section className="work-cover">
        <div className="work-kicker">{user?.isPremium?(user.isAdmin?'Admin · Creator Pro':'Creator Pro'):'Personal workspace'}</div>
        <h1>{greeting()}{firstName !== 'there' && ', ' + firstName}</h1>
      <form className="dash-search-row" onSubmit={(e) => { e.preventDefault(); goSearch(); }}>
        <MagnifyingGlass size={18} aria-hidden="true" />
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search stock photos, videos, or icons…"
          aria-label="Search PikFinder workspace"
        />
        <button type="submit" className="btn-outline dash-compact-btn">
          Search
        </button>
      </form>

        {user?.isPremium?<Link to="/dashboard/social-exports">Open social exports <ArrowRight size={16}/></Link>:<Link to="/studio">Start a design <ArrowRight size={16}/></Link>}
      </section>
      {user?.isPremium&&<div className="cd-launch">
        <Link to="/dashboard/carousel"><b>Carousel designer</b><span>Turn text into slides, a PDF or a vertical video.</span></Link>
        <Link to="/dashboard/social-exports"><b>Social exports</b><span>Crop one design for multiple feeds or split a panorama.</span></Link>
      </div>}
      <SearchPins/>
      {/* Priority Tools & Workspaces (ordered by actual user usage + core workflow) */}
      <section className="dash-section" aria-labelledby="dash-core-heading">
        <div className="dash-section-head">
          <h2 id="dash-core-heading" className="dash-h2">Quick actions</h2>
        </div>
        <div className="dash-core-list">
          {coreActions.map(({ id, label, desc, to, icon: Icon }) => (
            <Link key={id} to={to} className="dash-core-item">
              <span className="dash-core-icon"><Icon size={18} aria-hidden="true" /></span>
              <span className="dash-core-copy">
                <strong>{label}</strong>
                <span>{desc}</span>
              </span>
              <ArrowRight size={15} className="dash-core-arrow" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="work-library">
        <div className="work-options" role="group" aria-label="Your work">
          {['Projects','Designs','Favorites','QR codes'].map(item=>
            <button key={item} type="button" aria-pressed={panel===item} onClick={()=>setPanel(item)}>{item}</button>)}
        </div>
        <div hidden={panel!=='Projects'}><ClientProjects/></div>
      <div className="work-content">
        {/* Recent Projects (Studio & Saved Templates) */}
        <section hidden={panel!=='Designs'} className="dash-panel" aria-labelledby="dash-projects-heading">
          <div className="dash-section-head">
            <h2 id="dash-projects-heading" className="dash-h2">Studio designs & templates</h2>
            <Link to="/studio" className="dash-link-btn">Open Studio</Link>
          </div>
          {recentProjects.length > 0 ? (
            <ul className="dash-qr-list">
              {recentProjects.map((proj) => (
                <li key={proj.id} className="dash-qr-row">
                  <div className="dash-qr-meta">
                    <strong>{proj.name}</strong>
                    <span>{proj.meta}</span>
                  </div>
                  <Link to={proj.to} className="btn-outline dash-compact-btn">Resume</Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dash-empty-box">
              <p>Projects and saved templates you create in Studio will appear here.</p>
              <Link to="/studio" className="btn-outline dash-compact-btn">New design</Link>
            </div>
          )}
        </section>

        {/* Saved Favorites */}
        <section hidden={panel!=='Favorites'} className="dash-panel" aria-labelledby="dash-fav-heading">
          <div className="dash-section-head">
            <h2 id="dash-fav-heading" className="dash-h2">Saved Favorites</h2>
            <Link to="/favorites" className="dash-link-btn">View all</Link>
          </div>
          {recentFavorites.length > 0 ? (
            <div className="dash-assets">
              {recentFavorites.map((p, idx) => {
                const imgUrl = p?.urls?.regular || p?.urls?.small || p?.url || p?.src || (typeof p === 'string' ? p : '');
                const title = p?.alt_description || p?.title || p?.description || 'Saved asset';
                return (
                  <Link key={p?.id || idx} to="/favorites" className="dash-asset">
                    {imgUrl && <img src={imgUrl} alt={title} loading="lazy" />}
                    <span className="dash-asset-title">{title}</span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="dash-empty-box">
              <p>No saved assets yet. Save photos, icons, or videos while searching to find them here.</p>
              <Link to="/search" className="btn-outline dash-compact-btn">Browse media</Link>
            </div>
          )}
        </section>

        {/* My Dynamic QR Codes */}
        <section hidden={panel!=='QR codes'} className="dash-panel" aria-labelledby="dash-qr-heading">
          <div className="dash-section-head">
            <h2 id="dash-qr-heading" className="dash-h2">My QR Codes</h2>
            <Link to="/qr-codes" className="dash-link-btn">Manage</Link>
          </div>
          {qrCodes.length > 0 ? (
            <ul className="dash-qr-list">
              {qrCodes.slice(0, 4).map((q) => (
                <li key={q.slug} className="dash-qr-row">
                  <div className="dash-qr-meta">
                    <strong>{q.name}</strong>
                    <span>{q.destination}</span>
                  </div>
                  <Link to="/qr-codes" className="dash-link-btn">/q/{q.slug}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dash-empty-box">
              <p>
                {!isLoggedIn
                  ? 'Sign in to create editable dynamic QR codes whose destination can change without reprinting.'
                  : qrLoaded
                    ? 'You have not created any dynamic QR codes yet.'
                    : 'Checking your QR codes…'}
              </p>
              <Link to={isLoggedIn ? '/qr-codes' : '/tools/qr-code-generator'} className="btn-outline dash-compact-btn">
                Create QR code
              </Link>
            </div>
          )}
        </section>
      </div>

      </section>
      {/* Real Activity Counters (only actual stored user state — zero invented stats) */}
      <section className="dash-metrics-strip" aria-label="Account summary">
        <Link to="/favorites" className="dash-metric-pill">
          <Heart size={15} aria-hidden="true" />
          <span>Favorites: <strong>{favList.length}</strong></span>
        </Link>
        <Link to="/qr-codes" className="dash-metric-pill">
          <QrCode size={15} aria-hidden="true" />
          <span>Dynamic QR Codes: <strong>{qrCodes.length}</strong></span>
        </Link>
        <Link to="/search" className="dash-metric-pill">
          <ClockCounterClockwise size={15} aria-hidden="true" />
          <span>Searches: <strong>{searchList.length}</strong></span>
        </Link>
        <div className="dash-metric-pill">
          <span>Downloads recorded: <strong>{downList.length}</strong></span>
        </div>
      </section>

      {/* Recent Searches (only if real searches exist) */}
      {recentSearches.length > 0 && (
        <section className="dash-section" aria-labelledby="dash-recent-search">
          <h2 id="dash-recent-search" className="dash-h2">Recent searches</h2>
          <div className="dash-recent-chips">
            {recentSearches.map((q) => (
              <button key={q} type="button" className="dash-compact-btn btn-outline" onClick={() => goSearch(q)}>
                {q}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

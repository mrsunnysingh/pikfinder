import HomeVideo from '../components/HomeVideo';
import {useSeo} from '../hooks/useSeo';
import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { MagnifyingGlass, ArrowUpRight, LinkSimple } from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import { useToast } from '../components/Toast';
import { searchMedia } from '../lib/mediaApi';
import { fetchCommunityPosts } from '../community/communityService';
import { Button } from '../components/ui/Button';
import QuickExport, { ClientProjects, ReviewPage, CampaignPanel } from '../components/QuickExport';
import '../styles/creative.css';
import '../styles/imageFeature.css';
import { Skeleton } from '../components/ui/States';
import JustifiedGallery from '../components/ui/JustifiedGallery';

const EXAMPLE_QUERIES = ['Architecture', 'Coffee', 'Wilderness'];
const CURATED_LIBRARY_QUERY = 'architecture interior';

const IMAGE_PREP_TOOLS = [
  {
    name: 'Compress Image',
    slug: '/tools/compress-image',
    desc: 'Shrink JPG, PNG, WebP, or AVIF to a quality level or exact KB target.',
    local: true,
  },
  {
    name: 'Background Remover',
    slug: '/tools/background-remover',
    desc: 'Cut out subjects into transparent PNGs on your own device.',
    local: true,
  },
  {
    name: 'Resize Image',
    slug: '/tools/resize-image',
    desc: 'Set exact pixel dimensions or passport and social size presets.',
    local: true,
  },
  {
    name: 'Crop Image',
    slug: '/tools/crop-image',
    desc: 'Trim frames to 1:1, 16:9, or custom ratios cleanly.',
    local: true,
  },
  {
    name: 'Image Format Converter',
    slug: '/tools/image-format-converter',
    desc: 'Convert between JPG, PNG, WebP, AVIF, HEIC, and SVG.',
    local: true,
  },
  {
    name: 'Remove Metadata',
    slug: '/tools/remove-metadata',
    desc: 'Inspect and strip EXIF camera info and GPS tags from photos.',
    local: true,
  },
  {name:'Image to Link',slug:'/tools/image-to-link',desc:'Create a direct, public image URL and manage your uploads.',local:false},
];

const DOC_PREP_TOOLS = [
  {
    name: 'Compress PDF',
    slug: '/tools/compress-pdf',
    desc: 'Reduce scanned or image-heavy PDFs for email and portals.',
    local: true,
  },
  {
    name: 'PDF to JPG',
    slug: '/tools/pdf-to-jpg',
    desc: 'Export individual PDF pages as JPG images.',
    local: true,
  },
  {
    name: 'Image to PDF',
    slug: '/tools/image-to-pdf',
    desc: 'Arrange multiple images into a single downloadable PDF.',
    local: true,
  },
  {
    name: 'Pik PDF Editor',
    slug: '/pdf-editor',
    desc: 'Annotate, reorder, fill forms, and export PDF pages.',
    local: true,
  },
  {
    name: 'QR Code Generator',
    slug: '/tools/qr-code-generator',
    desc: 'Generate static print codes or signed-in dynamic links.',
    local: false,
  },
];

const solutions={
  agencies:{
    label:'Agencies',brand:'Fieldwork Studio',title:'One client brief, a full set of posts.',
    intro:'Choose a saved client brand and turn a content calendar into matching visuals. Export a PDF for review or individual PNGs for delivery.',
    rows:[['The autumn edit','A new season of natural fabrics and soft tailoring.','PREVIEW','See the collection'],['Studio open day','Meet the makers behind this season’s pieces.','SATURDAY','Reserve a spot']],
    link:'/dashboard',action:'Open workspace'
  },
  ecommerce:{
    label:'Online stores',brand:'Market & Mill',title:'Turn a price list into product offers.',
    intro:'Map product names, descriptions and prices to a reusable design. Preview each offer before you export the batch.',
    rows:[['Everyday tote','Heavy cotton canvas with an inside pocket.','₹899','Shop bags'],['Weekend duffel','Room for two days away. Made from recycled nylon.','₹2,499','Explore travel gear']],
    link:'/tools/product-image-studio',action:'Prepare product photos'
  },
  marketing:{
    label:'Marketing teams',brand:'The Workshop',title:'Build event posts from your schedule.',
    intro:'Start with a spreadsheet or select records from a connected Zoho account. Make square, portrait or story designs from the same schedule.',
    rows:[['Design critique','Bring a work in progress for a guided group review.','SESSION 01','Book a seat'],['Portfolio clinic','Get feedback on your next case study.','SESSION 02','Join the session']],
    link:'/business',action:'Open business tools'
  }
};

function SolutionPage({solution}){
  return <section className="lt-container pf-solution">
    <Link to="/">← PikFinder</Link>
    <p className="pf-label">{solution.label} / Sample campaign</p>
    <h1>{solution.title}</h1>
    <p>{solution.intro}</p>
    <div className="pf-toolbar"><Link className="pf-primary" to={solution.link}>{solution.action}</Link><Link to="/contact">Discuss your workflow</Link></div>
    <CampaignPanel solution={solution}/>
    <p>CSV files are processed in your browser. Zoho imports need a connected account. The examples use fictional data.</p>
  </section>;
}

export default function Home() {
  useSeo({title:'PikFinder | Free Stock Photos, Design Studio & PDF Editor',description:'Find stock photos, videos and icons. Design social posts in Pik Studio, edit PDFs online and prepare branded documents for your clients.',canonical:'https://www.pikfinder.com/'});
  const params=new URLSearchParams(useLocation().search);
  const review=params.get('review'),team=params.get('solution');
  if(review!==null)return <ReviewPage id={review}/>;
  return Object.hasOwn(solutions,team)?<SolutionPage key={team} solution={solutions[team]}/>:<DiscoveryHome/>;
}

function DiscoveryHome() {
  const navigate = useNavigate();
  const showToast = useToast();
  const { isFavorite, toggleFavorite, isLoggedIn, toggleAuthModal } = useContext(AppContext);

  const [query, setQuery] = useState('');
  const [mediaType, setMediaType] = useState('photo');
  const [projectsOpened,setProjectsOpened]=useState(false);
  const [libraryItems, setLibraryItems] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [communityPosts, setCommunityPosts] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    searchMedia(CURATED_LIBRARY_QUERY, { type: 'photo', perPage: 9, signal: controller.signal })
      .then((data) => {
        if (!active) return;
        const items = Array.isArray(data?.results) ? data.results : [];
        if (items.length > 0) {

          setLibraryItems(items.slice(0, 9));
          setLibraryError('');
        } else if (data?.providerErrors) {
          const failedNames = Object.keys(data.providerErrors).join(', ');
          setLibraryError(failedNames || "No results");
        } else {
          setLibraryError("No results");
        }
      })
      .catch((err) => {
        if (active && err?.name !== 'AbortError') {
          setLibraryError(err?.message || 'Could not load live library preview.');
        }
      })
      .finally(() => {
        if (active) setLibraryLoading(false);
      });

    fetchCommunityPosts({ tab: 'latest', page: 1, limitCount: 3, liveOnly: true })
      .then((res) => {
        const list = Array.isArray(res?.posts) ? res.posts.filter(post => post?.postId).slice(0, 3) : [];
        if (active && list.length > 0) setCommunityPosts(list);
      })
      .catch(() => { /* omit community band if empty or offline */ });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryCount]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate(`/search?type=${mediaType}`);
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}&type=${mediaType}`);
  };

  const handleExampleClick = (term) => {
    navigate(`/search?q=${encodeURIComponent(term)}&type=${mediaType}`);
  };

  const handleTileDownload = async (item, e) => {
    e?.stopPropagation();
    try {
      const url = item.downloadUrl || item.preview || item.thumbnail;
      if (!url) return;
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(item.title || 'pikfinder-asset').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.jpg`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.dispatchEvent(new CustomEvent('pikfinder:task-completed'));
      showToast('Download started');
    } catch {
      showToast('Could not start download', 'error');
    }
  };

  return (
    <div style={{ backgroundColor: 'var(--canvas)', color: 'var(--ink)' }}>
      {/* Section 1: 5/7 Editorial Hero */}
      <section className="home-hero-band pf-intro" aria-labelledby="home-hero-heading">
        <div className="lt-container">
          <div className="lt-split">
            <div className="lt-col-5 home-hero-left">
              <div className="pf-label">PikFinder / Creative workspace</div>
              <h1 id="home-hero-heading" className="lt-display-xl home-hero-title">
                Find your shot.<br /><em>Make it fit.</em>
              </h1>
              <p className="lt-body" style={{ margin: 0 }}>
                Search stock photos, videos and icons. Turn your picks into social posts, website images and client-ready designs.
              </p>

              <form className="home-search-bar" onSubmit={handleSearchSubmit} role="search" aria-label="Search free stock media">
                <div className="home-search-input-wrap">
                  <MagnifyingGlass size={18} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} aria-hidden="true" />
                  <label htmlFor="home-hero-search" className="sr-only">Search stock media</label>
                  <input
                    id="home-hero-search"
                    name="q"
                    type="search"
                    className="home-search-input"
                    placeholder="Search assets"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                <label htmlFor="home-media-select" className="sr-only">Media type</label>
                <select
                  id="home-media-select"
                  className="lt-select"
                  style={{ width: 'auto', border: 'none', backgroundColor: 'var(--surface-sunken)', minHeight: 40 }}
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value)}
                >
                  <option value="photo">Photos</option>
                  <option value="video">Videos</option>
                  <option value="icon">Icons</option>
                </select>
                <Button type="submit" variant="primary" size="md">
                  Search
                </Button>
              </form>

              <div className="home-example-links">
                <span>Try</span>
                {EXAMPLE_QUERIES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="home-example-link"
                    onClick={() => handleExampleClick(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            <div className="pf-workspace-entry">
                {isLoggedIn ? <Link to="/dashboard">Return to your workspace <ArrowUpRight size={16}/></Link> :
                <><button type="button" onClick={()=>toggleAuthModal('signup','home_workspace')}>Create a free account <ArrowUpRight size={16}/></button>
                <span>Save favorites and organize client collections.</span></>}
              </div>
            </div>

            <QuickExport />
          </div>
        </div>
      </section>

      <div className="lt-container">
        <Link to="/tools/image-to-link" className="pf-image-feature">
          <span className="pf-link-symbol"><LinkSimple size={30} weight="bold"/></span>
          <span className="pf-link-copy"><strong>Image to Link</strong>
            <span>Share a JPG, PNG or WebP with one public link. No sign-in needed to view.</span>
          </span>
          <span className="pf-link-action">Create a free link <ArrowUpRight size={18}/></span>
        </Link>
      </div>
      <nav className="lt-container pf-shortcuts" aria-label="Quick tools">
        {IMAGE_PREP_TOOLS.filter((_,i)=>[0,1,2,4].includes(i)).map(tool=><Link key={tool.slug} to={tool.slug}>{tool.name.replace('Image Format Converter','Convert image')} <ArrowUpRight size={17}/></Link>)}
      </nav>
      <div className="lt-container">
        <CampaignPanel/>
          <nav aria-label="Business examples" className="pf-usecases">
            <span>Try a workflow</span>
            {Object.entries(solutions).map(([id,team])=><Link key={id} to={'/?solution='+id}>{team.label} <ArrowUpRight size={14}/></Link>)}
          </nav>
          <details className="pf-project-drawer" onToggle={e=>{if(e.currentTarget.open)setProjectsOpened(true)}}>
          <summary>Client projects <span>Logos, watermarks &amp; saved export settings</span></summary>
          {projectsOpened && <ClientProjects/>}
        </details>
      </div>
      <HomeVideo/>
      {/* Section 2: In the library now (Justified contact sheet) */}
      <section className="lt-band-64" aria-labelledby="home-library-heading">
        <div className="lt-container">
          <div className="home-section-head">
            <div>
              <p className="lt-meta" style={{ margin: '0 0 6px' }}>Photo collection / 01</p>
              <h2 id="home-library-heading" className="lt-h1">Architectural interiors</h2>
            </div>
            <Link
              to={`/search?q=${encodeURIComponent(CURATED_LIBRARY_QUERY)}&type=photo`}
              className="lt-btn lt-btn-tertiary lt-btn-sm"
            >
              Open search
            </Link>
          </div>

          {libraryLoading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
              <Skeleton height={220} />
              <Skeleton height={220} />
              <Skeleton height={220} />
              <Skeleton height={220} />
            </div>
          ) : libraryError && libraryItems.length === 0 ? (
            <p className="home-library-notice" role="status">
              Live results could not load right now.{' '}
              <button
                type="button"
                className="lt-btn lt-btn-tertiary lt-btn-sm"
                onClick={() => {
                  setLibraryLoading(true);
                  setRetryCount((c) => c + 1);
                }}
              >
                Try again
              </button>
            </p>
          ) : (
            <JustifiedGallery
              items={libraryItems}
              isFavorite={isFavorite}
              onToggleFavorite={(item) => toggleFavorite({
                id: item.id,
                previewURL: item.thumbnail || item.preview,
                largeImageURL: item.downloadUrl || item.preview,
                tags: item.title,
                user: item.creator,
                source: item.source,
                license: item.license,
              })}
              onDownload={handleTileDownload}
              onOpen={(item) => navigate(`/search?q=${encodeURIComponent(CURATED_LIBRARY_QUERY)}&type=photo&asset=${encodeURIComponent(item.id)}`)}
              desktopRowHeight={240}
              tabletRowHeight={160}
            />
          )}
        </div>
      </section>

      {/* Section 3: Prepare files (Editorial 2-column index, no card grid) */}
      <section className="lt-band-96" aria-labelledby="home-prepare-heading">
        <div className="lt-container">
          <div className="home-section-head">
            <div>
              <h2 id="home-prepare-heading" className="lt-h1">Image and PDF tools</h2>
              <p className="lt-body" style={{ margin: '8px 0 0' }}>
                Resize, cut out, convert, and trim documents cleanly before uploading or sending.
              </p>
            </div>
            <Link to="/tools" className="lt-btn lt-btn-tertiary lt-btn-sm">
              All free tools
            </Link>
          </div>

          <div className="prepare-index-grid">
            <div>
              <h3 className="prepare-col-title">Images</h3>
              {IMAGE_PREP_TOOLS.map((tool) => (
                <Link key={tool.slug} to={tool.slug} className="prepare-row">
                  <span>
                    <span className="prepare-row-name">{tool.name}</span>
                    <span className="prepare-row-desc">{tool.desc}</span>
                  </span>
                  {tool.local && <span className="lt-meta" style={{ whiteSpace: 'nowrap' }}>Runs in your browser</span>}
                </Link>
              ))}
            </div>

            <div>
              <h3 className="prepare-col-title">PDFs</h3>
              {DOC_PREP_TOOLS.map((tool) => (
                <Link key={tool.slug} to={tool.slug} className="prepare-row">
                  <span>
                    <span className="prepare-row-name">{tool.name}</span>
                    <span className="prepare-row-desc">{tool.desc}</span>
                  </span>
                  {tool.local ? (
                    <span className="lt-meta" style={{ whiteSpace: 'nowrap' }}>Runs in your browser</span>
                  ) : (
                    <span className="lt-meta" style={{ whiteSpace: 'nowrap' }}>Static + dynamic</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Studio (Full-bleed surface-sunken band) */}
      <section className="lt-band-96 lt-band-sunken" aria-labelledby="home-studio-heading">
        <div className="lt-container">
          <div className="lt-split" style={{ alignItems: 'center' }}>
            <div className="lt-col-7">
              <div className="home-studio-stage">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid var(--rule)', backgroundColor: 'var(--surface)' }}>
                  <span className="lt-meta">STUDIO WORKSPACE · 1200 x 850</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className="lt-meta">ZOOM 100%</span>
                    <span className="lt-badge lt-badge-accent">EXPORT READY</span>
                  </div>
                </div>
                <div style={{ padding: 20, backgroundColor: 'var(--surface-sunken)' }}>
                  <div style={{ border: '1px solid var(--rule)', borderRadius: 14, backgroundColor: 'var(--surface)', padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'center' }}>
                    <img
                      src="/demos/amber.jpg"
                      alt="Amber perfume bottle on a stone plinth"
                      width={600}
                      height={600}
                      loading="lazy"
                      style={{ width: '100%', height: 'auto', borderRadius: 2, display: 'block' }}
                    />
                    <div style={{ border: '2px solid var(--accent)', padding: 5, position: 'relative', containerType: 'inline-size' }}>
                      <img
                        src="/demos/amber.jpg"
                        alt="Perfume campaign with a custom wordmark"
                        width={600}
                        height={600}
                        loading="lazy"
                        style={{ width: '100%', height: 'auto', filter: 'saturate(.8) contrast(1.08)', borderRadius: 2, display: 'block' }}
                      />
                      <span aria-hidden="true" style={{position:'absolute',inset:5,display:'grid',placeItems:'center',background:'linear-gradient(transparent 65%, #29150485)',color:'white',font:"500 8cqw Georgia, serif",letterSpacing:'.12em'}}>ORO</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lt-col-5">
              <p className="lt-meta" style={{ margin: '0 0 8px' }}>Pik Studio</p>
              <h2 id="home-studio-heading" className="lt-h1">Edit without leaving the tab</h2>
              <ul className="home-studio-list">
                <li>Place stock images alongside custom headings, vector shapes, and QR blocks.</li>
                <li>Start from editable quote, invoice, certificate, or social templates.</li>
                <li>Export clean PNG, JPG, SVG, or print-ready PDF files with zero watermarks.</li>
              </ul>
              <Link to="/studio" className="lt-btn lt-btn-secondary lt-btn-md">
                Open Studio
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: For Zoho teams */}
      <section className="lt-band-64" aria-labelledby="home-zoho-heading">
        <div className="lt-container">
          <div className="lt-split" style={{ alignItems: 'center' }}>
            <div className="lt-col-5">
              <p className="lt-meta" style={{ margin: '0 0 8px' }}>For Zoho teams</p>
              <h2 id="home-zoho-heading" className="lt-h1">Turn a Zoho deal into a branded quote</h2>
              <p className="lt-body" style={{ margin: '12px 0 20px' }}>
                Convert deal contacts, line items, and totals into a structured PDF quote ready for customer review, without retyping figures across apps.
              </p>
              <Link to="/pikfinder-for-zoho" className="lt-btn lt-btn-primary lt-btn-md">
                Explore Zoho pilot
              </Link>
            </div>

            <div className="lt-col-7">
              <div className="zoho-deal-pair">
                <div className="zoho-mini-sheet">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span className="lt-meta">Zoho Deal Record</span>
                    <span className="lt-badge">Sample data</span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: 4 }}>Northwind Architecture Studio</div>
                  <div className="lt-meta" style={{ marginBottom: 12 }}>DEAL-DEMO-4082 · Priya Nair</div>
                  <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                    <span>3 line items</span>
                    <strong className="lt-tabular" style={{ fontFamily: 'var(--font-mono)' }}>$11,880.00</strong>
                  </div>
                </div>

                <div className="zoho-mini-sheet" style={{ borderColor: 'var(--accent-strong)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span className="lt-meta" style={{ color: 'var(--accent-strong)' }}>Quote Preview</span>
                    <span className="lt-badge lt-badge-accent">PDF ready</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: 4 }}>QT-DEMO-2026-104</div>
                  <div className="lt-body-s" style={{ marginBottom: 12 }}>Valid until 18 Jan 2027 · 8% tax calculated</div>
                  <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 8, fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                    Branded header, line-item totals, PDF export
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Developer and agency solutions + Figma integration */}
      <section className="lt-band-64 lt-band-sunken" aria-labelledby="home-solutions-heading">
        <div className="lt-container">
          <div className="home-section-head">
            <div>
              <p className="lt-meta" style={{ margin: '0 0 6px' }}>Developers &amp; Agencies</p>
              <h2 id="home-solutions-heading" className="lt-h1">Use PikFinder in your workflow</h2>
            </div>
            <Link to="/plugins" className="lt-btn lt-btn-tertiary lt-btn-sm">
              All integrations
            </Link>
          </div>

          <div className="zoho-deal-pair">
            <div className="zoho-mini-sheet">
              <div className="lt-meta" style={{ marginBottom: 8 }}>Developer API &amp; MCP</div>
              <h3 className="lt-h3" style={{ marginBottom: 8 }}>Search API &amp; AI Assistants</h3>
              <p className="lt-body-s" style={{ margin: '0 0 16px' }}>
                Query multi-provider stock media programmatically via REST endpoints or connect AI coding tools via MCP.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link to="/developers" className="lt-btn lt-btn-secondary lt-btn-sm">Developers API</Link>
                <Link to="/mcp" className="lt-btn lt-btn-tertiary lt-btn-sm">MCP Hub</Link>
              </div>
            </div>

            <div className="zoho-mini-sheet">
              <div className="lt-meta" style={{ marginBottom: 8 }}>Figma Integration</div>
              <h3 className="lt-h3" style={{ marginBottom: 8 }}>PikFinder for Figma</h3>
              <p className="lt-body-s" style={{ margin: '0 0 16px' }}>
                Search royalty-free photography and insert licensed assets directly onto your Figma frames without leaving the canvas.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a
                  href="https://www.figma.com/community/plugin/1663285303127319860"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lt-btn lt-btn-secondary lt-btn-sm"
                >
                  Open Figma Plugin
                </a>
                <Link to="/plugins" className="lt-btn lt-btn-tertiary lt-btn-sm">Setup guide</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Account benefits */}
      <section className="lt-band-64" aria-labelledby="home-account-heading">
        <div className="lt-container">
          <div className="lt-split" style={{ alignItems: 'center' }}>
            <div className="lt-col-7">
              <p className="lt-meta" style={{ margin: '0 0 8px' }}>Workspace Account</p>
              <h2 id="home-account-heading" className="lt-h1">Keep your assets and client work organized</h2>
              <p className="lt-body" style={{ margin: '12px 0 0' }}>
                Basic search and browser tools work immediately without an account. Sign up free when you want to sync work across sessions.
              </p>
            </div>
            <div className="lt-col-5">
              <ul className="home-studio-list" style={{ marginTop: 0 }}>
                <li>Save collections across stock searches and projects.</li>
                <li>Reuse export settings and dynamic QR code links.</li>
                <li>Organize client projects and branded document templates.</li>
              </ul>
              <Link to="/dashboard" className="lt-btn lt-btn-primary lt-btn-md">
                Open workspace
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Community (real recent posts only; omitted if empty) */}
      {communityPosts.length > 0 && (
        <section className="lt-band-128" aria-labelledby="home-community-heading">
          <div className="lt-container">
            <div className="home-section-head">
              <div>
                <p className="lt-meta" style={{ margin: '0 0 6px' }}>Community</p>
                <h2 id="home-community-heading" className="lt-h1">Recent shared work</h2>
              </div>
              <Link to="/community" className="lt-btn lt-btn-tertiary lt-btn-sm">
                Open Community
              </Link>
            </div>

            <div className="home-community-grid">
              {communityPosts.map((post, i) => {
                const imgUrl = post.imageAttachments?.[0]?.url || post.imageUrl || post.mediaUrl || '';
                const aspect = i === 0 ? '4 / 3' : i === 1 ? '1 / 1' : '3 / 4';
                return (
                  <Link key={post.postId} to={`/community/post/${encodeURIComponent(post.postId)}`} className="home-community-item">
                    {imgUrl && (
                      <img
                        src={imgUrl}
                        alt={post.title || 'Community post'}
                        width={600}
                        height={450}
                        loading="lazy"
                        style={{ aspectRatio: aspect }}
                      />
                    )}
                    <span style={{ fontWeight: 600, fontSize: '1rem' }}>{post.title}</span>
                    <span className="lt-meta">{post.authorName || 'Contributor'}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

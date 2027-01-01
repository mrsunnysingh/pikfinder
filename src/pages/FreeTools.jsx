import '../styles/toolDesk.css';
import React, { useContext, useMemo, useState } from 'react';
import {kits} from '../lib/indiaTools';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MagnifyingGlass, ArrowRight } from '@phosphor-icons/react';
import { CATEGORIES, TOOLS, toolPath, SITE_URL } from '../tools/registry';
import { useSeo } from '../hooks/useSeo';
import { AppContext } from '../context/AppContext';
import AdBanner from '../components/AdBanner';

export default function FreeTools() {
  const {isLoggedIn,toggleAuthModal}=useContext(AppContext);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useSeo({
    title: 'Free Image & PDF Tools | Compress, Resize & Convert | PikFinder',
    description: 'Find tools to compress photos to a specific file size, resize images, convert JPG and WebP files, edit PDFs and prepare image batches for your website.',
    canonical: `${SITE_URL}/tools`,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS;
    return TOOLS.filter(tool=>{
      const text=[tool.name,tool.short,tool.description,tool.slug,...(tool.keywords||[])].join(' ').toLowerCase().replace(/[-_]/g,' ');
      return q.split(/[\s_-]+/).every(word=>text.includes(word));
    });
  }, [query]);

  const grouped = useMemo(() => {
    const list = selectedCategory === 'all'
      ? CATEGORIES
      : CATEGORIES.filter((c) => c.id === selectedCategory);
    return list.map((cat) => ({
      ...cat,
      tools: filtered.filter((tool) => tool.category === cat.id),
    })).filter((cat) => cat.tools.length > 0);
  }, [filtered, selectedCategory]);

  return (
    <div className="tool-directory">
      <header className="directory-intro">
        <div className="directory-lead">
          <div><small>PIKFINDER / TOOLBOX</small>
            <h1>Free image tools</h1>
            <p>Resize a photo, remove a background or prepare a whole folder for the web.</p>
            <div style={{display:'flex',flexWrap:'wrap',gap:14,marginBlock:16}}>
              {Object.values(kits).map(k=><Link key={k.path} to={k.path}>{k.name} · ₹{k.price}</Link>)}
              <Link to="/tools/product-image-studio">Seller photo packs · Pro</Link>
            </div>
            <Link to="/marriage-biodata-maker">Create a marriage biodata PDF <ArrowRight/></Link>
          </div>
          <Link to="/tools/smart-batch-processor">Process multiple images <ArrowRight/></Link>
        </div>
        <div className="directory-search"><MagnifyingGlass size={22}/>
          <input type="search" aria-label="Search tools" placeholder="Search tools by name or task" value={query} onChange={e=>setQuery(e.target.value)}/>
          <span role="status">{grouped.reduce((sum,g)=>sum+g.tools.length,0)} tools</span>
        </div>
        {/* Category Filter Pills */}
        <div className="directory-categories" role="group" aria-label="Tool category">
          <button
            type="button"
            className={`quick-chip ${selectedCategory === 'all' ? 'quick-chip-accent' : ''}`}
            aria-pressed={selectedCategory==='all'} onClick={() => setSelectedCategory('all')}
          >
            All Tools ({TOOLS.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`quick-chip ${selectedCategory === cat.id ? 'quick-chip-accent' : ''}`}
              aria-pressed={selectedCategory===cat.id} onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.name.split('&')[0].trim()}
            </button>
          ))}
        </div>
      </header>

      <main style={{ padding: '0 5% 100px', maxWidth: '1400px', margin: '0 auto', minHeight: '60vh' }}>
        {grouped.length === 0 && (
          <div style={{ textAlign: 'center', margin: '80px auto', maxWidth: '420px', color: 'var(--text-muted)' }}>
            <div style={{ background: 'var(--bg-elevated)', width: '64px', height: '64px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-xs)' }}>
              <MagnifyingGlass size={30} color="var(--primary)" />
            </div>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text)', marginBottom: '8px', fontWeight: 700 }}>No tools found</h3>
            <p style={{ fontSize: '0.94rem', lineHeight: 1.5 }}>We couldn't find any tools matching &quot;{query}&quot;. Try searching for &quot;compress&quot;, &quot;crop&quot;, or &quot;pdf&quot;.</p>
            <button onClick={() => { setQuery(''); setSelectedCategory('all'); }} className="btn-outline" style={{ marginTop: '20px' }}>Reset Filters</button>
          </div>
        )}

        {grouped.map((cat, ci) => (
          <React.Fragment key={cat.id}>
            <section style={{ marginBottom: '64px' }}>
              <div style={{ marginBottom: '24px', borderBottom: '1px solid var(--border)', paddingBottom: '16px' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text)', marginBottom: '6px' }}>{cat.name}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem', margin: 0 }}>{cat.blurb}</p>
              </div>
              <div className="directory-grid">
                {cat.tools.map((tool, i) => (
                  <motion.div
                    key={tool.slug}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(ci * 0.02 + i * 0.015, 0.3) }}
                  >
                    <Link className="directory-card" to={toolPath(tool)} style={{
                      display: 'flex', flexDirection: 'column', height: '100%',
                      padding: '24px', background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-lg)', textDecoration: 'none', transition: 'all var(--dur) var(--ease-out)',
                      boxShadow: 'var(--shadow-xs)',
                    }}
                    >
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text)', marginBottom: '8px' }}>{tool.short}</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '16px', flex: 1, lineHeight: 1.5 }}>{tool.description.split('.')[0]}.</p>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', fontSize: '0.88rem', fontWeight: 600 }}>
                        <span>Open tool</span> <ArrowRight weight="bold" size={13} />
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </section>
            {ci === 1 && !query.trim() && selectedCategory === "all" && <AdBanner placement="tools" />}
          </React.Fragment>
        ))}

        <aside className="tool-next">
          <div><strong>Working on a client project?</strong><p>Group your reference photos in collections and keep your favorite assets together.</p></div>
          {isLoggedIn ? <Link to="/collections">Open collections</Link> : <button type="button" onClick={()=>toggleAuthModal('signup','tool_directory')}>Create a free account</button>}
        </aside>
        <section className="tool-seo-section tool-guide-copy" style={{ maxWidth: '860px', margin: '48px auto 0' }}>
          <h2>Choose a tool for your file</h2>
          <p>For forms with an upload limit, start with Compress Image and choose a target size. For a website, resize to the display width before converting to WebP.</p>
          <p>For a folder of product photos, use Smart Batch Processor to apply the same settings and download a size report. Check the processing details on each tool before using sensitive files.</p></section>
      </main>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MagnifyingGlass, ArrowRight } from '@phosphor-icons/react';
import { CATEGORIES, TOOLS, toolPath, SITE_URL } from '../tools/registry';
import { useSeo } from '../hooks/useSeo';
import AdBanner from '../components/AdBanner';

export default function FreeTools() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useSeo({
    title: 'Free Image Tools: Compress, Resize, Convert & Edit | PikFinder',
    description: `${TOOLS.length}+ free online image tools: compress to exact KB sizes, resize, crop, convert formats, remove backgrounds, make PDFs, and more. No signup, files never leave your browser.`,
    canonical: `${SITE_URL}/tools`,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS;
    return TOOLS.filter(
      (tool) =>
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords?.some((k) => k.includes(q))
    );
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
    <>
      <header className="page-header" style={{ padding: '60px 4% 36px', textAlign: 'center' }}>
        <h1 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', fontWeight: 800, marginBottom: '12px' }}>Free Creator Tools</h1>
        <p className="text-pretty" style={{ color: 'var(--text-muted)', maxWidth: '640px', margin: '0 auto 32px', fontSize: '1.05rem', lineHeight: 1.55 }}>
          {TOOLS.length} privacy-first tools for images, PDFs, and design. Zero file uploads, no watermarks, and no sign-up required.
        </p>
        
        <div style={{ maxWidth: '540px', margin: '0 auto', position: 'relative' }}>
          <MagnifyingGlass size={20} style={{ position: 'absolute', left: '18px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="search"
            placeholder="Search 50+ tools... e.g. compress, upscale, heic"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search tools"
            style={{ 
              width: '100%', padding: '14px 18px 14px 50px', fontSize: '0.98rem',
              background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-pill)', color: 'var(--text)', outline: 'none',
              boxShadow: 'var(--shadow-sm)', transition: 'all 0.2s'
            }}
            onFocus={(e) => { e.target.style.borderColor = 'var(--primary)'; e.target.style.boxShadow = '0 0 0 3px var(--accent-soft)'; }}
            onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.boxShadow = 'var(--shadow-sm)'; }}
          />
        </div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '960px', margin: '24px auto 0' }}>
          <button
            type="button"
            className={`quick-chip ${selectedCategory === 'all' ? 'quick-chip-accent' : ''}`}
            onClick={() => setSelectedCategory('all')}
          >
            All Tools ({TOOLS.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`quick-chip ${selectedCategory === cat.id ? 'quick-chip-accent' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '22px' }}>
                {cat.tools.map((tool, i) => (
                  <motion.div
                    key={tool.slug}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(ci * 0.02 + i * 0.015, 0.3) }}
                  >
                    <Link to={toolPath(tool)} style={{
                      display: 'flex', flexDirection: 'column', height: '100%',
                      padding: '24px', background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-lg)', textDecoration: 'none', transition: 'all var(--dur) var(--ease-out)',
                      boxShadow: 'var(--shadow-xs)',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'var(--shadow-xs)'; }}
                    >
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text)', marginBottom: '8px' }}>{tool.short}</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '16px', flex: 1, lineHeight: 1.5 }}>{tool.description.split('.')[0]}.</p>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', fontSize: '0.88rem', fontWeight: 600 }}>
                        <span>Open Tool</span> <ArrowRight weight="bold" size={13} />
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </section>
            {ci === 1 && <AdBanner slot="" style={{ marginBottom: '64px' }} />}
          </React.Fragment>
        ))}

        <section className="tool-seo-section tool-guide-copy" style={{ maxWidth: '860px', margin: '48px auto 0' }}>
          <h2>Why Creators Trust PikFinder’s Browser-Based Toolkit</h2>
          <p>
            Most online image utilities ask you to upload personal photos, ID documents, or confidential client artwork onto remote servers just to compress a JPEG, convert an iPhone HEIC shot, or strip GPS metadata. PikFinder takes a privacy-first approach: every compressor, resizer, format converter, OCR text scanner, QR generator, PDF utility, and AI background remover runs 100% locally inside your web browser using HTML5 Canvas and WebAssembly.
          </p>
          <p>
            Because files never leave your device, processing starts immediately with zero upload queues, zero bandwidth limits, and complete peace of mind for passports, signatures, invoices, and unreleased brand graphics. You never hit surprise export paywalls, forced account registrations, or ugly corner watermarks.
          </p>
          <p>
            Need to meet strict upload requirements on exam portals, banking KYC systems, or CMS dashboards? Use our exact-target tools like Compress Image to 20KB, Compress Image to 50KB, Compress Image to 1MB, or Increase Image Size when forms enforce minimum byte rules. Preparing assets for faster websites and better Core Web Vitals? Convert heavy PNGs and JPGs into lightweight WebP or AVIF, extract brand colors with the Palette Extractor, or design complete graphics inside Creator Studio.
          </p>
        </section>
      </main>
    </>
  );
}

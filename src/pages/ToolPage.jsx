import React, { Suspense, useMemo, useState, useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { CaretRight, CheckCircle } from '@phosphor-icons/react';
import { getToolBySlug, getRelatedTools, toolPath, SITE_URL } from '../tools/registry';
import { getToolGuide } from '../tools/toolGuides';
import { ENGINES } from '../tools/engines';
import { useSeo, buildToolJsonLd } from '../hooks/useSeo';
import ToolShell from '../tools/ToolShell';

function EngineFallback() {
  return (
    <div className="loader" style={{ padding: 60 }}>
      <div className="spinner"></div>
      <p>Loading tool...</p>
    </div>
  );
}

export default function ToolPage() {
  const { slug } = useParams();
  const tool = getToolBySlug(slug);

  const url = `${SITE_URL}/tools/${slug}`;
  const jsonLd = useMemo(() => (tool ? buildToolJsonLd(tool, url) : null), [tool, url]);

  useSeo({
    title: tool ? tool.seoTitle || `${tool.name} - Free Online Tool | PikFinder` : 'Tool not found | PikFinder',
    description: tool?.description,
    canonical: url,
    jsonLd,
  });

  const [done, setDone] = useState(false);
  useEffect(() => {
    const onDone = () => {
      setDone(true);
    };
    window.addEventListener('pikfinder:downloaded', onDone);
    return () => window.removeEventListener('pikfinder:downloaded', onDone);
  }, []);
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 2600); return () => clearTimeout(t); }, [done]);
  // Reset toast when user switches tools
  useEffect(() => { setDone(false); }, [slug]);

  if (!tool) return <Navigate to="/tools" replace />;
  if (tool.engine === 'external') return <Navigate to={tool.route} replace />;

  const Engine = ENGINES[tool.engine];
  const related = getRelatedTools(tool);
  const guide = getToolGuide(tool.slug);

  return (
    <div className="tool-page">
      <nav className="tool-breadcrumb" aria-label="Breadcrumb">
        <Link to="/tools">Free Tools</Link>
        <CaretRight size={12} />
        <span>{tool.short}</span>
      </nav>

      <header className="tool-page-header">
        <h1>{tool.name}</h1>
        <p className="text-pretty">{tool.description}</p>
      </header>

      <ToolShell>
        <Suspense fallback={<EngineFallback />}>
          {Engine ? <Engine key={slug} {...tool.presetProps} /> : <EngineFallback />}
        </Suspense>
      </ToolShell>

      {['compress-image','compress-pdf','image-to-pdf','pdf-to-jpg'].includes(slug) && (
        <section className="tool-seo-section">
          <h2>Using this tool for free</h2>
          <p>This browser tool requires no installation or payment. Creator Pro is an optional ad-free plan. <Link to="/pricing">Compare plans</Link>.</p>
          <p>Keep your original file and check the result before sharing it. {slug.startsWith('compress') && 'The final size depends on your source file and settings.'}</p>
          <p>Provided by <Link to="/about">PikFinder</Link>. <Link to="/privacy">Privacy policy</Link> · <Link to="/terms">Terms</Link> · <Link to="/contact">Contact support</Link></p>
        </section>
      )}
      {done && (
        <div className="tool-toast" role="status">
          <CheckCircle size={18} weight="fill" /> Downloaded - the tool is ready for your next file.
        </div>
      )}

      {guide && (
        <section className="tool-seo-section tool-guide-copy">
          <h2>{guide.heading}</h2>
          {guide.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {guide.tips?.length > 0 && (
            <>
              <h3>{guide.tipsHeading || 'Best practices'}</h3>
              <ul className="tool-guide-tips">
                {guide.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {tool.howTo?.length > 0 && (
        <section className="tool-seo-section">
          <h2>How to use {tool.name}</h2>
          <ol className="tool-howto">
            {tool.howTo.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      {tool.faq?.length > 0 && (
        <section className="tool-seo-section">
          <h2>Frequently asked questions</h2>
          <div className="tool-faq">
            {tool.faq.map((f, i) => (
              <details key={i}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="tool-seo-section">
          <h2>Related tools</h2>
          <div className="tool-related">
            {related.map((r) => (
              <Link key={r.slug} to={toolPath(r)} className="tool-related-card">
                <strong>{r.short}</strong>
                <span>{r.description.split('.')[0]}.</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

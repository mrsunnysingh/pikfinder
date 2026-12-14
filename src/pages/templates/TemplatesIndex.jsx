import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../../hooks/useSeo';
import { BUSINESS_TEMPLATES } from '../../business/templates';
import { PREMIUM_TEMPLATES } from '../../business/premiumTemplates';
import { renderTemplate } from '../../lib/render/renderTemplate';
import { sceneToSvg } from '../../lib/render/sceneToSvg.node.js';
import { TEMPLATE_SEO, SITE } from './seoData';
import EmailCapture from '../../components/EmailCapture';

// Premium (modern) designs are shown first, base templates as a fallback.
const CATALOGUE = [...PREMIUM_TEMPLATES, ...BUSINESS_TEMPLATES];

function sampleSvg(businessCategory) {
  const t = CATALOGUE.find((x) => x.category === businessCategory);
  if (!t) return { svg: '', dims: { w: 4, h: 3 } };
  const data = {};
  (t.fields || []).forEach((f) => { data[f.key] = f.sample; });
  try { return { svg: sceneToSvg({ dims: t.dims, bg: t.bg, layers: renderTemplate(t.layers, data) }), dims: t.dims }; }
  catch { return { svg: '', dims: t.dims }; }
}

export default function TemplatesIndex() {
  const canonical = `${SITE}/templates`;
  useSeo({
    title: 'Free Templates - Certificates, Invoices, Flyers & More | PikFinder',
    description: 'Browse free, professionally designed templates for certificates, invoices, business cards, flyers, gift certificates, coupons, proposals and more. Customize online and download - no signup, no watermark.',
    canonical,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Free Templates',
      url: canonical,
      description: 'Free, customizable templates for business and personal use.',
    },
  });

  return (
    <div className="tpl-seo page-shell">
      <header className="tpl-seo-head">
        <h1>Free Templates</h1>
        <p>Professionally designed, fully editable templates for every occasion - certificates, invoices, cards, flyers and more. Customize online in minutes and download a print-ready PDF or high-resolution PNG. No signup, no watermark.</p>
      </header>

      <div className="tpl-seo-cat-grid">
        {TEMPLATE_SEO.map((c) => {
          const { svg } = sampleSvg(c.businessCategory);
          return (
            <Link key={c.slug} to={`/templates/${c.slug}`} className="tpl-seo-cat-card">
              <span className="tpl-seo-preview">
                <span
                  className="tpl-seo-preview-inner"
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              </span>
              <span className="tpl-seo-cat-body">
                <strong>{c.name}</strong>
                <em>Browse & customize →</em>
              </span>
            </Link>
          );
        })}
      </div>

      <section className="tpl-seo-guide" style={{ marginTop: '48px' }}>
        <h2>Customizable, Watermark-Free Templates for Businesses and Creators</h2>
        <p>
          Whether you are a freelancer sending a client invoice, an educator preparing graduation certificates, a restaurant refreshing seasonal menus, or a startup building event flyers and employee ID badges, starting from a clean grid saves hours of layout guesswork. Every template category above opens directly inside PikFinder Creator Studio with editable text, typography, brand colors, logos, and stock imagery.
        </p>
        <p>
          Unlike subscription-locked design platforms that let you build a layout and then charge to download a clean PDF, PikFinder exports high-resolution PNG and print-ready vector PDF files free with no watermarks and no mandatory sign-up. You can tailor a single certificate or business card in under two minutes, or pair your design with our Document Generator to produce hundreds of personalized documents automatically from a CSV spreadsheet or Zoho CRM records.
        </p>
        <p>
          Browse any category above to preview layouts, read category-specific print and formatting tips, and launch straight into customization.
        </p>
      </section>

      <EmailCapture source="templates-index" />
    </div>
  );
}

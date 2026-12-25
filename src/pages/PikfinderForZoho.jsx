import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  DownloadSimple,
  FileText,
  PaperPlaneTilt,
} from '@phosphor-icons/react';
import { useSeo } from '../hooks/useSeo';
import { SITE_URL } from '../tools/registry';
import { useToast } from '../components/Toast';

// Strictly dummy CRM deal datasets labeled "Demo" (zero customer records)
const DEMO_DEALS = [
  {
    id: 'zd-4082',
    dealNumber: 'DEAL-DEMO-4082',
    quoteNumber: 'QT-DEMO-2026-104',
    company: 'Northwind Architecture Studio (Demo)',
    contact: 'Priya Nair',
    email: 'priya.demo@example.com',
    stage: 'Proposal / Quote',
    date: '19 Dec 2026',
    validUntil: '18 Jan 2027',
    taxRate: 0.08,
    notes: 'Includes studio brand kit licensing and Q1 kickoff onboarding.',
    items: [
      { id: 1, description: 'Team Brand Kit & Template Rollout', qty: 1, rate: 4800 },
      { id: 2, description: 'Custom Proposal & Certificate Templates', qty: 4, rate: 950 },
      { id: 3, description: 'Workflow Onboarding & Zoho Mapping Session', qty: 2, rate: 1200 },
    ],
  },
  {
    id: 'zd-4119',
    dealNumber: 'DEAL-DEMO-4119',
    quoteNumber: 'QT-DEMO-2026-119',
    company: 'Harbor Roast Supply (Demo)',
    contact: 'Daniel Brooks',
    email: 'daniel.demo@example.com',
    stage: 'Negotiation / Review',
    date: '19 Dec 2026',
    validUntil: '15 Jan 2027',
    taxRate: 0.05,
    notes: 'Quarterly packaging insert assets and dynamic QR print batch.',
    items: [
      { id: 1, description: 'Retail Packaging Print Assets Pack', qty: 6, rate: 650 },
      { id: 2, description: 'Dynamic QR Campaign Labels Setup', qty: 1, rate: 1400 },
      { id: 3, description: 'Quarterly Brand Review', qty: 1, rate: 900 },
    ],
  },
];

const STEPS = [
  { id: 'deal', label: '1. Deal' },
  { id: 'quote', label: '2. Quote' },
  { id: 'crm', label: '3. CRM' },
];

function formatUsd(n) {
  return `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function PikfinderForZoho() {
  const toast = useToast();
  const [selectedDealId, setSelectedDealId] = useState(DEMO_DEALS[0].id);
  const [activeStep, setActiveStep] = useState('quote'); // 'deal' | 'quote' | 'crm'
  const [savedToCrm, setSavedToCrm] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useSeo({
    title: 'PikFinder for Zoho — Turn a Zoho Deal Into a Branded Quote',
    description: 'Interactive pilot demo showing a sample Zoho Deal to Branded Quote PDF and CRM save workflow. Request a paid pilot with Zoho Writer.',
    canonical: `${SITE_URL}/pikfinder-for-zoho`,
  });

  const deal = useMemo(
    () => DEMO_DEALS.find((d) => d.id === selectedDealId) || DEMO_DEALS[0],
    [selectedDealId]
  );

  const totals = useMemo(() => {
    const subtotal = deal.items.reduce((sum, it) => sum + it.qty * it.rate, 0);
    const tax = subtotal * deal.taxRate;
    const total = subtotal + tax;
    return { subtotal, tax, total };
  }, [deal]);

  const advance = (step) => {
    setActiveStep(step);
    if (window.matchMedia('(max-width: 760px)').matches) {
      const workflow = document.getElementById('zoho-workflow');
      workflow.focus({ preventScroll: true });
      workflow.scrollIntoView({ block: 'start' });
    }
  };

  const handleSelectDeal = (id) => {
    setSelectedDealId(id);
    setSavedToCrm(false);
  };

  // Generates a real sample A4 PDF of the dummy quote using existing pdf-lib
  const handleDownloadDemoPdf = async () => {
    setDownloadingPdf(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

      const ink = rgb(0.07, 0.07, 0.09);
      const muted = rgb(0.36, 0.36, 0.41);
      const accent = rgb(0.345, 0.278, 0.839);

      page.drawText('DEMO QUOTE — SAMPLE DATA ONLY', { x: 48, y: 792, size: 9, font: fontBold, color: accent });
      page.drawText('PikFinder Studio Quote', { x: 48, y: 766, size: 22, font: fontBold, color: ink });
      page.drawText(`${deal.quoteNumber}  |  Deal: ${deal.dealNumber}`, { x: 48, y: 744, size: 10, font: fontReg, color: muted });

      page.drawText(`Prepared for: ${deal.company}`, { x: 48, y: 706, size: 11, font: fontBold, color: ink });
      page.drawText(`Attention: ${deal.contact} (${deal.email})`, { x: 48, y: 690, size: 10, font: fontReg, color: muted });
      page.drawText(`Issue Date: ${deal.date}   Valid Until: ${deal.validUntil}`, { x: 48, y: 674, size: 10, font: fontReg, color: muted });

      let y = 626;
      page.drawText('LINE ITEM', { x: 48, y, size: 9, font: fontBold, color: muted });
      page.drawText('QTY', { x: 360, y, size: 9, font: fontBold, color: muted });
      page.drawText('RATE', { x: 420, y, size: 9, font: fontBold, color: muted });
      page.drawText('AMOUNT', { x: 495, y, size: 9, font: fontBold, color: muted });
      y -= 10;
      page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, thickness: 1, color: rgb(0.88, 0.87, 0.84) });

      for (const item of deal.items) {
        y -= 26;
        page.drawText(item.description.slice(0, 52), { x: 48, y, size: 10, font: fontReg, color: ink });
        page.drawText(String(item.qty), { x: 365, y, size: 10, font: fontReg, color: muted });
        page.drawText(formatUsd(item.rate), { x: 420, y, size: 10, font: fontReg, color: muted });
        page.drawText(formatUsd(item.qty * item.rate), { x: 495, y, size: 10, font: fontBold, color: ink });
      }

      y -= 24;
      page.drawLine({ start: { x: 340, y }, end: { x: 547, y }, thickness: 1, color: rgb(0.88, 0.87, 0.84) });
      y -= 22;
      page.drawText(`Subtotal: ${formatUsd(totals.subtotal)}`, { x: 380, y, size: 10, font: fontReg, color: muted });
      y -= 18;
      page.drawText(`Tax (${Math.round(deal.taxRate * 100)}%): ${formatUsd(totals.tax)}`, { x: 380, y, size: 10, font: fontReg, color: muted });
      y -= 24;
      page.drawText(`Total: ${formatUsd(totals.total)}`, { x: 380, y, size: 14, font: fontBold, color: accent });

      page.drawText(`Notes: ${deal.notes}`, { x: 48, y: 120, size: 9, font: fontReg, color: muted });
      page.drawText('Generated by PikFinder for Zoho (Demo Preview). Production workflow runs via Zoho Writer.', {
        x: 48, y: 64, size: 8, font: fontReg, color: muted,
      });

      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${deal.quoteNumber.toLowerCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast('Downloaded sample Demo Quote PDF', 'success');
    } catch {
      toast('Could not generate sample PDF', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="zoho-pilot-page">
      <header className="zoho-pilot-hero">
        <div className="zoho-pilot-kicker">
          <Buildings size={16} aria-hidden="true" />
          <span>PikFinder for Zoho</span>
          <span className="zoho-demo-badge">Demo</span>
        </div>
        <h1>Turn a Zoho deal into a branded quote.</h1>
        <p className="zoho-pilot-lead">
          Choose a sample deal, check the totals and download a quote PDF. Try the CRM step without changing any live records.
        </p>
        <div className="zoho-pilot-cta-row">
          <button type="button" className="btn-primary" onClick={() => {
            setActiveStep('deal');
            document.getElementById('zoho-workflow').focus({preventScroll:true});
            document.getElementById('zoho-workflow').scrollIntoView({block:'start'});
          }}>Try a sample deal <ArrowRight size={16} aria-hidden="true" /></button>
          <Link to="/contact?topic=zoho-pilot" className="btn-outline">
            Request a paid pilot <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Interactive Deal -> Quote Preview -> Save to CRM Walkthrough */}
      <section id="zoho-workflow" tabIndex={-1} className="zoho-flow-section" data-step={activeStep} aria-label="Interactive Zoho Quote Workflow Demo">
        <div className="zoho-flow-toolbar">
          <div className="zoho-step-tabs" role="group" aria-label="Workflow steps">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={activeStep === s.id}
                className={`zoho-step-tab ${activeStep === s.id ? 'is-active' : ''}`}
                onClick={() => setActiveStep(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="zoho-deal-picker">
            <label htmlFor="zoho-demo-deal">Sample deal:</label>
            <select
              id="zoho-demo-deal"
              value={selectedDealId}
              onChange={(e) => handleSelectDeal(e.target.value)}
            >
              {DEMO_DEALS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.company}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="zoho-split-grid">
          {/* Left Column: Deal Record & Step Controls */}
          <div className="zoho-deal-card">
            <div className="zoho-card-head">
              <div>
                <span className="zoho-demo-badge">Demo Data</span>
                <h2>{deal.company}</h2>
              </div>
              <span className="zoho-stage-pill">{deal.stage}</span>
            </div>

            <dl className="zoho-meta-grid">
              <div>
                <dt>Deal ID</dt>
                <dd>{deal.dealNumber}</dd>
              </div>
              <div>
                <dt>Primary Contact</dt>
                <dd>{deal.contact}</dd>
              </div>
              <div>
                <dt>Quote Ref</dt>
                <dd>{deal.quoteNumber}</dd>
              </div>
              <div>
                <dt>Estimated Total</dt>
                <dd>{formatUsd(totals.total)}</dd>
              </div>
            </dl>

            <div className="zoho-line-table-wrap">
              <table className="zoho-line-table">
                <thead>
                  <tr>
                    <th>Line Item</th>
                    <th className="num">Qty</th>
                    <th className="num">Rate</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {deal.items.map((it) => (
                    <tr key={it.id}>
                      <td>{it.description}</td>
                      <td className="num">{it.qty}</td>
                      <td className="num">{formatUsd(it.rate)}</td>
                      <td className="num">{formatUsd(it.qty * it.rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="zoho-step-actions">
              {activeStep === 'deal' && (
                <button type="button" className="btn-primary" onClick={() => advance('quote')}>
                  Generate Quote Preview <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
              {activeStep === 'quote' && (
                <>
                  <button
                    type="button"
                    className="btn-outline"
                    disabled={downloadingPdf}
                    onClick={handleDownloadDemoPdf}
                  >
                    <DownloadSimple size={15} aria-hidden="true" />
                    {downloadingPdf ? 'Generating…' : 'Download Demo PDF'}
                  </button>
                  <button type="button" className="btn-primary" onClick={() => advance('crm')}>
                    Next: Save to CRM <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </>
              )}
              {activeStep === 'crm' && (
                <div className="zoho-crm-sim">
                  {!savedToCrm ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        setSavedToCrm(true);
                        toast('Simulated Save to CRM (Demo data only)', 'success');
                      }}
                    >
                      <PaperPlaneTilt size={15} aria-hidden="true" />
                      Simulate Save to CRM (Demo)
                    </button>
                  ) : (
                    <div className="zoho-crm-saved" role="status">
                      <CheckCircle size={18} weight="fill" aria-hidden="true" />
                      <span>
                        <strong>Demo complete:</strong> {deal.quoteNumber}.pdf staged on {deal.dealNumber}. Production pilots run the real document merge in Zoho Writer and attach via Zoho CRM API.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Branded PDF Preview Sheet */}
          <div className="zoho-pdf-sheet" aria-label="Branded Quote PDF Preview (Demo)">
            <div className="zoho-pdf-banner">
              <span><FileText size={14} aria-hidden="true" /> Branded PDF Preview</span>
              <span className="zoho-demo-badge">Demo</span>
            </div>

            <div className="zoho-pdf-paper">
              <div className="zoho-pdf-top">
                <div>
                  <div className="zoho-pdf-brand">PikFinder Quote</div>
                  <div className="zoho-pdf-sub">Prepared from {deal.dealNumber}</div>
                </div>
                <div className="zoho-pdf-meta">
                  <strong>{deal.quoteNumber}</strong>
                  <span>Issued {deal.date}</span>
                  <span>Valid until {deal.validUntil}</span>
                </div>
              </div>

              <div className="zoho-pdf-billto">
                <span>BILL TO</span>
                <strong>{deal.company}</strong>
                <span>{deal.contact} · {deal.email}</span>
              </div>

              <table className="zoho-pdf-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th className="num">Qty</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {deal.items.map((it) => (
                    <tr key={it.id}>
                      <td>{it.description}</td>
                      <td className="num">{it.qty}</td>
                      <td className="num">{formatUsd(it.qty * it.rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="zoho-pdf-totals">
                <div><span>Subtotal</span><span>{formatUsd(totals.subtotal)}</span></div>
                <div><span>Tax ({Math.round(deal.taxRate * 100)}%)</span><span>{formatUsd(totals.tax)}</span></div>
                <div className="zoho-pdf-grand"><span>Total</span><span>{formatUsd(totals.total)}</span></div>
              </div>

              <div className="zoho-pdf-foot">
                <p>{deal.notes}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Scope & Pilot Request CTA */}
      <section className="zoho-scope-footer">
        <div className="zoho-scope-copy">
          <h2>How paid pilots work</h2>
          <p>
            This demo runs locally on sample data and does not connect to a live Zoho org yet. For teams joining the paid pilot, we configure the real merge workflow on <strong>Zoho Writer</strong> and attach finished quote PDFs directly inside your Zoho CRM deals.
          </p>
        </div>
        <Link to="/contact?topic=zoho-pilot" className="btn-primary">
          Request a paid pilot <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

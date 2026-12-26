import CircleApprovals from './CircleApprovals';
import '../styles/owner.css';
// src/pages/Admin.jsx
// Owner-only dashboard. Shows real customer + revenue + Zoho signup data
// pulled from /api/admin (which verifies the caller is ADMIN_UID).

import { useCallback, useContext, useEffect, useState } from 'react';
import {
  Users,
  CurrencyInr,
  Crown,
  EnvelopeSimple,
  ChatCircleText,
  ClockCounterClockwise,
  ArrowClockwise,
  Lock,
  ChartBar,
  Article,
  Buildings,
  X,
  DownloadSimple,
} from '@phosphor-icons/react';
import { fetchAdminData } from '../lib/adminApi';
import { AppContext } from '../context/AppContext';
import AdminBlog from './AdminBlog';

function downloadCsv(head, rows, filename) {
  const esc = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fmtDate = (s) => {
  if (!s) return '-';
  try { return new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }
  catch { return String(s); }
};
const money = (n, cur) => {
  const sym = cur === 'INR' ? '₹' : cur === 'USD' ? '$' : `${cur} `;
  return `${sym}${Number(n || 0).toLocaleString()}`;
};

function Kpi({ icon, label, value, onClick }) {
  return (
    <button
      type="button"
      className={`admin-kpi${onClick ? ' clickable' : ''}`}
      onClick={onClick}
      disabled={!onClick}
    >
      <div className="admin-kpi-icon">{icon}</div>
      <div className="admin-kpi-value">{value}</div>
      <div className="admin-kpi-label">{label}</div>
    </button>
  );
}

const DRILL_TITLES = {
  customers: 'All customers',
  premium: 'Premium members',
  subscribers: 'Newsletter subscribers',
  paidOrders: 'Paid orders',
  waitlist: 'Waitlist signups',
  contacts: 'Contact messages',
  zohoSignups: 'Zoho signups & connections',
};

function DrillModal({ which, data, onClose }) {
  const [term, setTerm] = useState('');
  const lists = data.lists || {};
  let head = [];
  let rows = [];

  if (which === 'customers' || which === 'premium') {
    head = ['Name', 'Email', 'Username', 'Plan', 'Joined'];
    rows = (lists[which] || []).map((u) => [u.name, u.email, u.username || '-', u.isPremium ? 'Premium' : 'Free', fmtDate(u.at)]);
  } else if (which === 'subscribers') {
    head = ['Email', 'Joined'];
    rows = (lists.subscribers || []).map((s) => [s.email, fmtDate(s.at)]);
  } else if (which === 'paidOrders') {
    head = ['Customer', 'Plan', 'Amount', 'When'];
    rows = (data.recentPayments || []).map((p) => [p.email, p.plan, money(p.amount, p.currency), fmtDate(p.at)]);
  } else if (which === 'waitlist') {
    head = ['Name', 'Email', 'Profession', 'When'];
    rows = (data.recentSignups || []).map((s) => [s.name, s.email, s.profession || '-', fmtDate(s.at)]);
  } else if (which === 'contacts') {
    head = ['Name', 'Email', 'Category', 'Message', 'When'];
    rows = (data.recentContacts || []).map((m) => [m.name, m.email, m.category || '-', m.message, fmtDate(m.at)]);
  } else if (which === 'zohoSignups') {
    head = ['Type', 'Name', 'Email', 'Details', 'When'];
    rows = (lists.zohoSignups || []).map((z) => [z.type, z.name, z.email, z.detail, fmtDate(z.at)]);
  }

  const total = rows.length;
  const needle = term.trim().toLowerCase();
  if (needle) rows = rows.filter(row => row.join(' ').toLowerCase().includes(needle));
  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={DRILL_TITLES[which]} className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-head">
          <h3>{DRILL_TITLES[which] || 'Details'} <span className="admin-modal-count">{rows.length}</span></h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              className="lt-btn lt-btn-secondary lt-btn-sm"
              onClick={() => downloadCsv(head, rows, `pikfinder-${which}-${new Date().toISOString().slice(0, 10)}.csv`)}
              disabled={!rows.length}
              title="Export to Excel/CSV"
            >
              <DownloadSimple size={15} /> Export CSV
            </button>
            <button className="admin-modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>
        </div>
        <div className="owner-search">
          <input autoFocus type="search" placeholder="Search this report" aria-label="Search this report" value={term} onChange={e=>setTerm(e.target.value)}/>
          <small role="status">{rows.length} of {total}</small>
        </div>
        <div className="admin-modal-body">
          {rows.length === 0 ? (
            <p className="admin-none">{needle ? 'No matching records. Try another search.' : 'Nothing here yet.'}</p>
          ) : (
            <table className="admin-table">
              <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>{r.map((cell, j) => <td key={j} className={head[j] === 'Message' || head[j] === 'Details' ? 'admin-msg' : undefined}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === 'sample') {
    const at = Date.UTC(2026,11,24,9);
    const customers = ['Avery Chen','Sam Rivera','Jo Singh','Alex Park'].map((name,i)=>({name,email:'demo'+i+'@example.com',at:at-i*86400000,isPremium:i===0}));
    const pilot = {...customers[1],message:'Interested in a quote template.',category:'Zoho Pilot'};
    const crm = {...customers[0],service:'crm',dc:'in',status:'connected',connectedAt:at};
    const payment = {email:customers[0].email,plan:'Premium',amount:499,currency:'INR',at};
    const zohoSignups = [{...crm,type:'CRM',detail:'CRM connected'},{...pilot,type:'Pilot',detail:pilot.message}];
    return <OwnerReports preview d={{counts:{customers:4,premium:1,paidOrders:1,contacts:1,subscribers:2,waitlist:1,zohoSignups:2},
      lists:{customers,premium:customers.slice(0,1),zohoSignups,subscribers:customers.slice(0,2)},recentSignups:[customers[2]],recentPayments:[payment],recentContacts:[pilot],zohoConnections:[crm],zohoPilots:[pilot],revenue:{INR:499}}}/>;
  }
  return <OwnerAccess/>;
}

function OwnerAccess() {
  const { user, toggleAuthModal } = useContext(AppContext);
  const [state, setState] = useState({ loading: true, error: null, data: null });


  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetchAdminData();
      setState({ loading: false, error: null, data, updated: Date.now() });
    } catch (e) {
      setState({ loading: false, error: e, data: null });
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminData()
      .then((data) => { if (active) setState({ loading: false, error: null, data, updated: Date.now() }); })
      .catch((e) => { if (active) setState({ loading: false, error: e, data: null }); });
    return () => { active = false; };
  }, [user?.uid]);

  if (state.loading) {
    return (
      <div className="admin-page">
        <div className="admin-empty"><div className="admin-spinner" /> Loading your dashboard…</div>
      </div>
    );
  }

  if (state.error) {
    const why = state.error.why || state.error.message;
    const denied = state.error.status === 403;
    const notSignedIn = why === 'not_signed_in';
    const noAdminConfigured = why === 'no_admin_configured';

    return (
      <div className="admin-page">
        <div className="admin-denied">
          <span className="owner-tag">PikFinder / Admin</span><Lock size={36} weight="regular" />
          <h2>{notSignedIn ? 'Sign in required' : denied ? 'Access restricted' : 'Could not load'}</h2>
          <p>
            {notSignedIn
              ? 'Sign in with your owner account to view the Admin Dashboard.'
              : noAdminConfigured
                ? 'Owner access has not been configured for this environment.'
                : denied
                  ? 'This dashboard is only for the site owner. Switch to your owner account to continue.'
                  : 'Something went wrong loading the data. Please try again.'}
          </p>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12 }}>
            {notSignedIn ? (
              <button className="lt-btn lt-btn-primary lt-btn-md" onClick={() => toggleAuthModal('login')}>Sign in</button>
            ) : (
              <button className="lt-btn lt-btn-secondary lt-btn-md" onClick={load}><ArrowClockwise size={16} /> Retry</button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <OwnerReports d={state.data || {}} load={load} updated={state.updated}/>;
}

function OwnerReports({ d, load, updated, preview = false }) {
  const [tab, setTab] = useState(()=>!preview&&window.location.hash==='#pikcircle'?'circle':'overview');
  const [drill, setDrill] = useState(null);
  useEffect(() => {
    if (!drill) return;
    const handle = e => { if (e.key === 'Escape') setDrill(null); };
    window.addEventListener('keydown',handle);
    return () => window.removeEventListener('keydown',handle);
  },[drill]);
  const c = d.counts || {};
  const rev = d.revenue || {};
  const revEntries = Object.entries(rev);
  const zohoConnections = d.zohoConnections || [];
  const zohoPilots = d.zohoPilots || [];

  return (
    <div className="admin-page">
      <div className="admin-head">
        <div>
          <span className="owner-tag">{preview ? 'Design preview / Sample data only' : 'PikFinder / Owner'}</span>
          <h1>{tab==='circle'?'PikCircle approvals':tab==='overview'?'Business overview':tab==='zoho'?'Zoho activity':'Blog manager'}</h1>
          <p className="admin-sub">{preview ? 'Fictional records. No live account is connected.' : 'Last refreshed at ' + new Date(updated).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</p>
        </div>
        {!preview && tab !== 'circle' && tab !== 'blog' && (
          <button className="lt-btn lt-btn-secondary lt-btn-sm" onClick={load}>
            <ArrowClockwise size={15} /> Refresh
          </button>
        )}
      </div>

      <div className="admin-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'overview'} className={tab === 'overview' ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab('overview')}>
          <ChartBar size={16} /> Overview
        </button>
        <button role="tab" aria-selected={tab === 'zoho'} className={tab === 'zoho' ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab('zoho')}>
          <Buildings size={16} /> Zoho ({c.zohoSignups ?? 0})
        </button>
        <button role="tab" aria-selected={tab === 'blog'} className={tab === 'blog' ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab('blog')}>
          <Article size={16} /> Blog
        </button>
        {!preview&&<button role="tab" aria-selected={tab==='circle'} className={tab==='circle'?'admin-tab active':'admin-tab'} onClick={()=>setTab('circle')}><Users size={16}/> PikCircle Approvals</button>}
      </div>

      {tab === 'circle' ? <CircleApprovals/> : tab === 'blog' ? (
        preview ? <p className="admin-card">Sign in as the owner to manage articles.</p> : <AdminBlog />
      ) : tab === 'zoho' ? (
        <div className="admin-grid">
          <section className="admin-card admin-card-wide">
            <div className="admin-card-head">
              <div>
                <h3>Zoho Connected Accounts</h3>
                <p className="admin-sub" style={{ marginTop: 2 }}>Accounts linked to PikFinder through Zoho.</p>
              </div>
              <button
                className="lt-btn lt-btn-secondary lt-btn-sm"
                onClick={() => downloadCsv(
                  ['Name', 'Email', 'Service', 'Data Center', 'Org ID', 'Status', 'Connected At'],
                  zohoConnections.map((z) => [z.name, z.email, z.service, z.dc, z.orgId, z.status, fmtDate(z.connectedAt)]),
                  `pikfinder-zoho-connections-${new Date().toISOString().slice(0, 10)}.csv`
                )}
                disabled={!zohoConnections.length}
              >
                <DownloadSimple size={15} /> Export CSV
              </button>
            </div>
            {zohoConnections.length === 0 ? (
              <p className="admin-none">No Zoho connected accounts yet.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Service</th>
                      <th>Data Center</th>
                      <th>Org ID</th>
                      <th>Status</th>
                      <th>Connected</th>
                    </tr>
                  </thead>
                  <tbody>
                    {zohoConnections.map((z, i) => (
                      <tr key={`${z.uid}-${z.service}-${i}`}>
                        <td>{z.name}</td>
                        <td>{z.email}</td>
                        <td><span className="admin-badge is-draft">{z.service.toUpperCase()}</span></td>
                        <td>{z.dc}</td>
                        <td>{z.orgId}</td>
                        <td>
                          <span className={`admin-badge ${z.status === 'connected' ? 'is-live' : 'is-draft'}`}>
                            {z.status}
                          </span>
                        </td>
                        <td>{fmtDate(z.connectedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-card admin-card-wide">
            <div className="admin-card-head">
              <div>
                <h3>Zoho Paid Pilot Requests</h3>
                <p className="admin-sub" style={{ marginTop: 2 }}>Teams requesting a Zoho deal-to-quote PDF pilot via the Contact page.</p>
              </div>
              <button
                className="lt-btn lt-btn-secondary lt-btn-sm"
                onClick={() => downloadCsv(
                  ['Name', 'Email', 'Message', 'Submitted'],
                  zohoPilots.map((p) => [p.name, p.email, p.message, fmtDate(p.at)]),
                  `pikfinder-zoho-pilots-${new Date().toISOString().slice(0, 10)}.csv`
                )}
                disabled={!zohoPilots.length}
              >
                <DownloadSimple size={15} /> Export CSV
              </button>
            </div>
            {zohoPilots.length === 0 ? (
              <p className="admin-none">No Zoho pilot requests yet.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Details</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {zohoPilots.map((p, i) => (
                      <tr key={i}>
                        <td>{p.name}</td>
                        <td>{p.email}</td>
                        <td className="admin-msg">{p.message}</td>
                        <td>{fmtDate(p.at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <>
          <div className="admin-kpis">
            <section className="owner-revenue">
              <span>Revenue collected</span>
              {revEntries.length ? revEntries.map(([cur,amt])=><strong key={cur}>{money(amt,cur)}</strong>) : <strong>No payments</strong>}
            </section>
            <Kpi icon={<Users size={20} weight="regular" />} label="Total customers" value={c.customers ?? 0} onClick={() => setDrill('customers')} />
            <Kpi icon={<Buildings size={20} weight="regular" />} label="Zoho signups" value={c.zohoSignups ?? 0} onClick={() => setDrill('zohoSignups')} />
            <Kpi icon={<Crown size={20} weight="regular" />} label="Premium members" value={c.premium ?? 0} onClick={() => setDrill('premium')} />
            <Kpi icon={<CurrencyInr size={20} weight="regular" />} label="Paid orders" value={c.paidOrders ?? 0} onClick={() => setDrill('paidOrders')} />
            <Kpi icon={<EnvelopeSimple size={20} weight="regular" />} label="Subscribers" value={c.subscribers ?? 0} onClick={() => setDrill('subscribers')} />
            <Kpi icon={<ClockCounterClockwise size={20} weight="regular" />} label="Waitlist" value={c.waitlist ?? 0} onClick={() => setDrill('waitlist')} />
            <Kpi icon={<ChatCircleText size={20} weight="regular" />} label="Contact messages" value={c.contacts ?? 0} onClick={() => setDrill('contacts')} />
          </div>

          {drill && <DrillModal which={drill} data={d} onClose={() => setDrill(null)} />}



          <div className="admin-grid">
            <section className="admin-card admin-card-wide">
              <div className="admin-card-head">
                <h3>Recent Zoho signups &amp; connections</h3>
                <button type="button" className="lt-btn lt-btn-tertiary lt-btn-sm" onClick={() => setTab('zoho')}>
                  View all
                </button>
              </div>
              {(d.lists?.zohoSignups || []).length === 0 ? (
                <p className="admin-none">No Zoho signups or connected accounts yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Type</th><th>Name</th><th>Email</th><th>Details</th><th>When</th></tr></thead>
                    <tbody>
                      {d.lists.zohoSignups.slice(0, 8).map((z, i) => (
                        <tr key={i}>
                          <td><span className="admin-badge is-draft">{z.type}</span></td>
                          <td>{z.name}</td>
                          <td>{z.email}</td>
                          <td className="admin-msg">{z.detail}</td>
                          <td>{fmtDate(z.at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-card">
              <h3>Recent payments</h3>
              {(d.recentPayments || []).length === 0 ? (
                <p className="admin-none">No payments yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Customer</th><th>Plan</th><th>Amount</th><th>When</th></tr></thead>
                    <tbody>
                      {d.recentPayments.map((p, i) => (
                        <tr key={i}>
                          <td>{p.email}</td>
                          <td>{p.plan}</td>
                          <td>{money(p.amount, p.currency)}</td>
                          <td>{fmtDate(p.at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-card">
              <h3>Recent waitlist signups</h3>
              {(d.recentSignups || []).length === 0 ? (
                <p className="admin-none">No signups yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Name</th><th>Email</th><th>Profession</th><th>When</th></tr></thead>
                    <tbody>
                      {d.recentSignups.map((s, i) => (
                        <tr key={i}>
                          <td>{s.name}</td>
                          <td>{s.email}</td>
                          <td>{s.profession || '-'}</td>
                          <td>{fmtDate(s.at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-card admin-card-wide">
              <h3>Recent contact messages</h3>
              {(d.recentContacts || []).length === 0 ? (
                <p className="admin-none">No messages yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Name</th><th>Email</th><th>Category</th><th>Message</th><th>When</th></tr></thead>
                    <tbody>
                      {d.recentContacts.map((m, i) => (
                        <tr key={i}>
                          <td>{m.name}</td>
                          <td>{m.email}</td>
                          <td>{m.category || '-'}</td>
                          <td className="admin-msg">{m.message}</td>
                          <td>{fmtDate(m.at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

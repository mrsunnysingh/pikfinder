import './recordReview.css';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, MagnifyingGlass, ArrowClockwise } from '@phosphor-icons/react';
import { SERVICE_META } from './serviceMeta';
import { getModules, getFields, getRecords } from './zohoClient';
import { autoMapFields, applyMap } from './autoMap';
import { loadMapping, saveMapping } from './mappingStore';

// Modal: pick a Zoho module → records → review field mapping → fill one or bulk.
export default function RecordPicker({ template, connectedServices, onFill, onBulk, onClose }) {
  const placeholders = template.fields.map((f) => f.key);
  const labelFor = Object.fromEntries(template.fields.map((f) => [f.key, f.label]));

  const [service, setService] = useState(connectedServices[0] || 'crm');
  const [modules, setModules] = useState([]);
  const [module, setModule] = useState('');
  const [fields, setFields] = useState([]);
  const [records, setRecords] = useState([]);
  const [map, setMap] = useState({});
  const [savedUsed, setSavedUsed] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [bulkFormat, setBulkFormat] = useState('png');
  const [loading, setLoading] = useState('');   // 'modules' | 'records' | ''
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  const request = useRef(0);
  const [syncError,setSyncError]=useState('');
  const [reviewId,setReviewId]=useState('');
  const [reviewed,setReviewed]=useState(false);
  // Load modules when service changes.
  useEffect(() => {
    let alive = true;
    request.current++;setFilter('');setMap({});setSyncError('');setReviewed(false);
    setLoading('modules'); setError(''); setModules([]); setModule(''); setRecords([]); setSelected(new Set());
    getModules(service).then(({ ok, data }) => {
      if (!alive) return;
      if (ok && data?.modules?.length) setModules(data.modules);
      else setError(data?.error ? String(data.error).replace(/_/g, ' ') : 'No modules available.');
    }).catch(() => alive && setError('Could not load modules.')).finally(() => alive && setLoading(''));
    return () => { alive = false; request.current++; };
  }, [service]);

  const loadModule = useCallback(async (mod) => {
    const ticket=++request.current;
    setFilter('');setRecords([]);setMap({});setFields([]);setReviewId('');setSyncError('');setReviewed(false);setLoading('');
    setModule(mod); setError(''); setSelected(new Set());
    if (!mod) return;
    setLoading('records');
    try {
      const f = await getFields(service, mod);
      if(ticket!==request.current)return;
      if(!f.ok){setError('Could not load fields. Select the module again.');return}
      const fieldList = f.ok ? (f.data.fields || []) : [];
      setFields(fieldList);
      // Prefer a previously saved mapping; otherwise auto-match by name.
      const saved = loadMapping(service, mod, template.id);
      const { map: autoMap } = autoMapFields(placeholders, fieldList);
      const active = saved ? Object.fromEntries(placeholders.map(key=>[key,fieldList.some(f=>f.key===saved[key])?saved[key]:''])) : autoMap;
      setMap(active);
      setSavedUsed(Boolean(saved));
      // Fetch a page of records, requesting only mapped CRM fields when possible.
      const fieldsParam = service === 'crm' ? Object.values(active).filter(Boolean).join(',') : undefined;
      const r = await getRecords(service, mod, { page: 1, fields: fieldsParam });
      if(ticket!==request.current)return;
      if (r.ok) setRecords(r.data.records || []);
      else setError(String(r.data?.error || 'Could not load records').replace(/_/g, ' '));
    } catch { if(ticket===request.current)setError('Could not load records.'); }
    finally { if(ticket===request.current)setLoading(''); }
  }, [service, placeholders]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (recId) => {setReviewed(false);setSelected((s) => {
    const n = new Set(s);
    n.has(recId) ? n.delete(recId) : n.add(recId);
    return n;
  });};

  const shownRecords = filter
    ? records.filter((r) => String(r.label).toLowerCase().includes(filter.toLowerCase()))
    : records;

  const chosen = records.filter((r) => selected.has(r.id));

  const refreshRows=async next=>{
    const ticket=++request.current;
    setLoading('records');setSyncError('');setReviewed(false);
    try{
      const keys=[...new Set(Object.values(next).filter(Boolean))];
      const r=await getRecords(service,module,{page:1,fields:service==='crm'?keys.join(','):undefined});
      if(ticket!==request.current)return;
      if(!r.ok)throw Error();
      const rows=r.data.records||[];
      setRecords(rows);
      setSelected(previous=>new Set(rows.filter(row=>previous.has(row.id)).map(row=>row.id)));
    }catch{
      if(ticket===request.current)setSyncError('Could not refresh the selected fields. Reload before continuing.');
    }finally{if(ticket===request.current)setLoading('')}
  };
  const changeMap=(ph,fieldKey)=>{
    const next={...map,[ph]:fieldKey};
    setMap(next);setSavedUsed(false);setReviewed(false);
    if(service==='crm' && fieldKey && !Object.values(map).includes(fieldKey))refreshRows(next);
  };
  const reviewedRows=chosen.map(record=>{
    const values=applyMap(map,record.fields||{});
    const missing=placeholders.filter(key=>!String(values[key]??'').trim());
    return {record,values,missing};
  });
  const preview=reviewedRows.find(row=>String(row.record.id)===reviewId)||reviewedRows[0];
  const incomplete=reviewedRows.filter(row=>row.missing.length);
  const allVisible=shownRecords.length>0&&shownRecords.every(row=>selected.has(row.id));
  const toggleVisible=()=>{
    const next=new Set(selected);
    for(const row of shownRecords){
      if(allVisible)next.delete(row.id);else next.add(row.id);
    }
    setSelected(next);setReviewed(false);
  };
  const blocked=!chosen.length || !!loading || !!error || !!syncError || !placeholders.some(key=>map[key]) || (chosen.length>1 && incomplete.length>0 && !reviewed);

  const doUse = () => {
    if (blocked) return;
    if (module) saveMapping(service, module, template.id, map); // remember for next time
    if (chosen.length === 1) {
      onFill(applyMap(map, chosen[0].fields));
    } else {
      onBulk(chosen, map, bulkFormat);
    }
    onClose();
  };

  return (
    <div className="biz-modal-overlay" onClick={onClose}>
      <div className="biz-modal" onClick={(e) => e.stopPropagation()}>
        <div className="biz-modal-head">
          <h3>Fill from Zoho</h3>
          <button className="biz-modal-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        <div className="biz-modal-body">
          <div className="biz-pick-row">
            <label>
              <span>Source</span>
              <select value={service} onChange={(e) => setService(e.target.value)}>
                {connectedServices.map((s) => <option key={s} value={s}>{SERVICE_META[s]?.label || s}</option>)}
              </select>
            </label>
            <label>
              <span>Module</span>
              <select value={module} onChange={(e) => loadModule(e.target.value)} disabled={loading === 'modules' || !modules.length}>
                <option value="">{loading === 'modules' ? 'Loading…' : 'Select…'}</option>
                {modules.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
              </select>
            </label>
          </div>

          {error && <div className="biz-flash err" style={{ margin: '4px 0 10px' }}>{error}</div>}

          {module && !error && (
            <>
              {/* Field mapping review */}
              <div className="biz-mapbox">
                <div className="biz-mapbox-title">Field mapping <span>{savedUsed ? 'using your saved mapping' : 'auto-matched - adjust if needed'}</span></div>
                <div className="biz-maprows">
                  {placeholders.map((ph) => (
                    <div key={ph} className="biz-maprow">
                      <code>{labelFor[ph] || ph}</code>
                      <span className="biz-maparrow" aria-hidden="true">&rarr;</span>
                      <select aria-label={labelFor[ph]||ph} disabled={!!loading} value={map[ph] || ''} onChange={(e) => changeMap(ph, e.target.value)}>
                        <option value=""> -  none  - </option>
                        {fields.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Records */}
              <div className="biz-reclist-head">
                <div className="biz-search">
                  <MagnifyingGlass size={15} />
                  <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter records…" />
                </div>
                <button className="btn-outline" onClick={() => refreshRows(map)} disabled={loading === 'records'}>
                  <ArrowClockwise size={14} /> {loading === 'records' ? 'Loading…' : 'Reload'}
                </button>
              </div>

              {syncError && <p role="alert">{syncError}</p>}
              {!loading && !syncError && records.length>0 && <div className="zr-actions">
                <button type="button" disabled={!shownRecords.length} onClick={toggleVisible}>{allVisible?'Deselect':'Select'} visible ({shownRecords.length})</button>
                {chosen.length>0 && <button type="button" onClick={()=>{setSelected(new Set());setReviewed(false)}}>Clear selection</button>}
              </div>}
              <div className="biz-reclist">
                {loading === 'records' && <p className="biz-conn-loading">Loading records…</p>}
                {loading !== 'records' && shownRecords.length === 0 && <p className="biz-conn-loading">No records found.</p>}
                {shownRecords.map((r) => (
                  <label key={r.id} className={`biz-rec ${selected.has(r.id) ? 'on' : ''}`}>
                    <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                    <span className="biz-rec-label">{r.label}</span>
                  </label>
                ))}
              </div>
              {preview && !loading && !syncError && <section className="zr-preview" aria-label="Mapped field preview">
                <strong>Review mapped values</strong>
                <select aria-label="Preview selected record" value={String(preview.record.id)} onChange={e=>setReviewId(e.target.value)}>
                  {reviewedRows.map(({record,missing})=><option key={record.id} value={String(record.id)}>{record.label} ({missing.length} blank)</option>)}
                </select>
                <dl>{placeholders.map(key=><div key={key}><dt>{labelFor[key]||key}</dt><dd>{preview.missing.includes(key)?<em>{map[key]?'Empty':'Not mapped'}</em>:String(preview.values[key])}</dd></div>)}</dl>
                {!placeholders.some(key=>map[key])?<p>Map at least one field to continue.</p>:incomplete.length>0?<div>
                  <p>{incomplete.length} of {chosen.length} selected records have blank fields.</p>
                  {chosen.length>1 && <label><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/> Generate with blank fields</label>}
                </div>:<p>All mapped values are present.</p>}
              </section>}
            </>
          )}
        </div>

        <div className="biz-modal-foot">
          <span className="biz-modal-count">{chosen.length} selected</span>
          {chosen.length > 1 && (
            <label className="biz-bulk-fmt">
              Format
              <select value={bulkFormat} onChange={(e) => setBulkFormat(e.target.value)}>
                <option value="png">PNG</option>
                <option value="pdf">PDF</option>
                <option value="svg">SVG</option>
              </select>
            </label>
          )}
          <button className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={blocked} onClick={doUse}>
            {chosen.length > 1 ? `Generate ${chosen.length} (zip)` : 'Fill form'}
          </button>
        </div>
      </div>
    </div>
  );
}

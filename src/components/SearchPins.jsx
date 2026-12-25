import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { PushPin, LinkSimple, Check, X } from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import '../styles/searchPins.css';

function readPins(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data.filter(s => typeof s === 'string' && s.startsWith('/search?q=')).slice(0, 8) : [];
  } catch { return []; }
}

export default function SearchPins(props) {
  const { user, isLoggedIn, toggleAuthModal } = useContext(AppContext);
  const storageKey = 'pf.searchPins.v1.' + (isLoggedIn ? user?.uid || 'pending' : 'guest');
  return <Pins key={storageKey} {...props} storageKey={storageKey}
    signup={isLoggedIn ? null : () => toggleAuthModal('signup')} />;
}

function Pins({ storageKey, signup, url, library }) {
  const [editing,setEditing]=useState('');
  const [draft,setDraft]=useState('');
  const namesKey=storageKey+'.names';
  const [names,setNames]=useState(()=>{
    try {return JSON.parse(localStorage.getItem(namesKey))||{}} catch {return {}}
  });
  function nameSearch(e){
    e.preventDefault();
    if(!draft.trim())return;
    const updated={...names,[editing]:draft.trim()};
    try{
      localStorage.setItem(namesKey,JSON.stringify(updated));
      setNames(updated);
      setEditing('');
      setNotice('Name saved in this browser.');
    }catch{setNotice('Could not save the name.')}
  }
  const [pins, setPins] = useState(() => readPins(storageKey));
  const [notice, setNotice] = useState('');
  const pinned = pins.includes(url);
  function toggle(link) {
    const current = readPins(storageKey);
    const remove = current.includes(link);
    if (!remove && current.length >= 8) return setNotice('Unpin a search first. You can keep up to 8.');
    const next = remove ? current.filter(s => s !== link) : [link, ...current];
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setPins(next);
      if(remove){
        const updated={...names};
        delete updated[link];
        setEditing('');
        setNames(updated);
        localStorage.setItem(namesKey,JSON.stringify(updated));
      }
      setNotice(remove ? 'Search unpinned.' : 'Pinned in this browser.');
    } catch { setNotice('Browser storage unavailable. Copy the search link instead.'); }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin + url);
      setNotice('Search link copied.');
    } catch { setNotice('Select and copy the link below.'); }
  }
  if (url) return <div className="pf-pins">
    <button aria-pressed={pinned} onClick={() => toggle(url)}>{pinned ? <Check/> : <PushPin/>}{pinned ? 'Pinned' : 'Pin search'}</button>
    <button onClick={copy}><LinkSimple/>Copy search link</button>
    <small role="status">{notice}</small>
    {notice.startsWith('Select') && <input aria-label="Search link" readOnly onFocus={e=>e.target.select()} value={location.origin + url}/>}
    {pinned && signup && <button className="pf-pin-join" onClick={signup}>Sign up free to save images in collections</button>}
  </div>;
  if (!pins.length && !notice) return library ? <div className="pf-pins"><strong>Smart collections</strong><Link to="/search">Pin a search to save its filters here</Link></div> : null;
  return <section className="pf-pins" aria-label="Pinned searches">
    <strong>{library?'Smart collections':'Pinned searches'} <small>Saved on this browser. Open to refresh results.</small></strong>
    {pins.map(link => {
      const params = new URLSearchParams(link.split('?')[1]);
      const label = [params.get('q'), ...Array.from(params.values()).slice(1)].join(' / ');
      if(editing===link)return <form key={link} onSubmit={nameSearch}>
        <input aria-label="Collection name" maxLength={50} value={draft} onChange={e=>setDraft(e.target.value)} required/>
        <button disabled={!draft.trim()}>Save</button><button type="button" onClick={()=>setEditing('')}>Cancel</button>
      </form>;
      return <span key={link}><Link to={link} title={label}>{names[link]||label}</Link>{library && <button onClick={()=>{setDraft(names[link]||params.get('q'));setEditing(link)}}>Rename</button>}<button aria-label={'Unpin ' + label} onClick={()=>toggle(link)}><X/></button></span>;
    })}
    <small role="status">{notice}</small>
  </section>;
}

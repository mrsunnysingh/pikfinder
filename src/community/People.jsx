import {createPortal} from 'react-dom';
import './verified.css';
import {useState,useEffect,useContext,createContext} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {SealCheck,MagnifyingGlass,ArrowUpRight,Plus} from '@phosphor-icons/react';
import {AppContext} from '../context/AppContext';
import {directory,searchPeople,byId} from './directory';
export const Member=createContext(null);
export function Badge({person}){
  const [pop,show]=useState(null);
  useEffect(()=>{
    if(!pop)return;
    const dismiss=()=>show(null);
    const escape=e=>{if(e.key==='Escape')dismiss()};
    const timer=setTimeout(dismiss,2600);
    window.addEventListener('keydown',escape);
    window.addEventListener('scroll',dismiss,true);
    return()=>{clearTimeout(timer);window.removeEventListener('keydown',escape);window.removeEventListener('scroll',dismiss,true)};
  },[pop]);
  if(person?.verified!==true)return null;
  const label=person.official?'Official PikCircle admin':'Verified creator';
  function activate(e){
    e.preventDefault();e.stopPropagation();
    const r=e.currentTarget.getBoundingClientRect();
    show({id:Date.now(),left:Math.max(122,Math.min(innerWidth-122,r.left+r.width/2)),top:r.top>105?r.top-90:r.bottom+10});
  }
  return <span className="pc-trust" role="button" tabIndex={0} aria-label={label} aria-expanded={!!pop}
    onClick={activate} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')activate(e)}}>
    <SealCheck key={pop?.id||0} weight="fill" className={pop?'pc-bounce':''}/>
    {pop&&createPortal(<span key={pop.id} role="status" className="pc-proof" style={{left:pop.left,top:pop.top}}>
      <i aria-hidden="true">&#10022;</i><i aria-hidden="true">&#10022;</i>
      <strong>{label}</strong><span>@{person.username}</span>
    </span>,document.body)}
  </span>;
}
export function Author({uid,name,handle=false,avatar=false,...props}){
  const {me}=useContext(Member);
  const [p,set]=useState(null);
  useEffect(()=>{let active=true;byId(uid).then(x=>{if(active)set(x)});return()=>{active=false}},[uid]);
  const person=me&&me.uid===uid?me:p?.uid===uid?p:null;
  if(avatar)return <img {...props} referrerPolicy="no-referrer" src={person?.avatarUrl||'/favicon.svg'} alt={person?.displayName||''}/>;
  if(!person)return handle?null:<>{typeof name==="string"?name:"Creator"}</>;
  return handle?'@'+person.username:<>{person.displayName}<Badge person={person}/></>;
}
export function CircleFrame({children}){
  const {pathname}=useLocation();
  const {user}=useContext(AppContext);
  const [member,set]=useState(null),[error,fail]=useState(''),[retry,again]=useState(0);
  useEffect(()=>{
    let active=true;
    set(null);fail('');
    if(user?.uid)directory('',{op:'join'}).then(data=>{if(active)set(data)}).catch(e=>{if(active)fail(e.message)});
    return()=>{active=false};
  },[user?.uid,user?.name,user?.photoURL,retry]);
  const current=member?.profile?.uid===user?.uid?member:null;
  return <Member.Provider value={{me:current?.profile,admin:current?.admin,pending:current?.pending,refresh:()=>again(n=>n+1)}}>
    <header className="pc-intro">
      <Link to="/community" className="pc-word"><i aria-hidden="true"/>PikCircle</Link>
      <div className="pc-links">{current&&<Link to={'/community/profile/'+current.profile.username}><img width="28" height="28" style={{borderRadius:"50%",objectFit:"cover",verticalAlign:"middle"}} src={current.profile.avatarUrl} alt=""/> {current.profile.displayName}<Badge person={current.profile}/></Link>}
      <Link className="pc-publish" to="/community/create"><Plus size={17} weight="bold"/>New post</Link></div>
    </header>
    {current&&!current.profile.customHandle&&pathname==='/community'&&<div className="pc-choose">
      <span>Make your profile easy to find with a unique @username.</span>
      <Link to={'/community/profile/'+current.profile.username+'?choose=1'}>Choose username &rarr;</Link>
    </div>}
    {error&&<p role="alert">{error} <button onClick={()=>again(n=>n+1)}>Retry</button></p>}
    {children}
  </Member.Provider>
}
export function People(){
  const {me}=useContext(Member);
  const [q,query]=useState(''),[items,list]=useState([]),[status,say]=useState(''),[retry,again]=useState(0);
  useEffect(()=>{
    let live=true;
    say('Searching...');list([]);
    const t=setTimeout(()=>searchPeople(q).then(rows=>{
      if(live){list(rows);say(rows.length?'':q?'No creators found.':'No public profiles yet.')}
    }).catch(()=>{if(live)say('Directory unavailable.')}),220);
    return()=>{clearTimeout(t);live=false};
  },[q,me?.username,me?.revision,retry]);
  return <aside className="pc-directory">
    <h2>Find a creator</h2>
    <label><MagnifyingGlass size={19}/><input type="search" aria-label="Search by public name or handle" value={q} maxLength={64} placeholder="Name or @handle" onChange={e=>query(e.target.value)}/></label>
    <small>{q?'Search results':'Recently joined'}</small>
    <div className="pc-results">
    {status&&<p role="status">{status} {status.includes('unavailable')&&<button onClick={()=>again(n=>n+1)}>Retry</button>}</p>}
    {items.map(p=><Link key={p.uid} to={'/community/profile/'+p.username}>
      <img src={p.avatarUrl} referrerPolicy="no-referrer" alt="" width="40" height="40"/>
      <span><strong>{p.displayName}<Badge person={p}/></strong><small>@{p.username}</small></span><ArrowUpRight size={16}/>
    </Link>)}</div>
  </aside>
}

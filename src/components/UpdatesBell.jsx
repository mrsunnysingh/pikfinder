import {useContext,useEffect,useRef,useState} from 'react';
import {Bell} from '@phosphor-icons/react';
import {Link} from 'react-router-dom';
import {AppContext} from '../context/AppContext';
import {TOOLS} from '../tools/registry';
import {buildNotifications,getReadIds,markRead} from '../lib/notifications';
import '../styles/updatesBell.css';

export default function UpdatesBell(){
  const {user,searchHistory}=useContext(AppContext);
  return user?.uid?<Feed key={user.uid} user={user} history={searchHistory}/>:null;
}
function Feed({user,history}){
  const [feed,setFeed]=useState([]);
  const [now,setNow]=useState(Date.now);
  const [open,setOpen]=useState(false);
  const [read,setRead]=useState(()=>getReadIds(user.uid));
  const root=useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    async function refresh(){
      setNow(Date.now());
      try{
        const res=await fetch('/product-updates.json',{cache:'no-store',signal:controller.signal});
        if(res.ok){const items=await res.json();if(Array.isArray(items))setFeed(items)}
      }catch{/* keep the current feed offline */}
    }
    function sync(){setRead(getReadIds(user.uid))}
    refresh();
    const interval=setInterval(()=>{if(!document.hidden)refresh()},300000);
    window.addEventListener('focus',refresh);
    window.addEventListener('storage',sync);
    return ()=>{controller.abort();clearInterval(interval);window.removeEventListener('focus',refresh);window.removeEventListener('storage',sync)};
  },[user.uid]);
  useEffect(()=>{
    if(!open)return;
    function close(e){if(!root.current?.contains(e.target))setOpen(false)}
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
  },[open]);
  const items=buildNotifications(user,history,feed,TOOLS,now);
  const unread=items.filter(n=>!read.includes(n.id));
  return <div className="pf-updates" ref={root} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);root.current.querySelector('button').focus()}}}>
    <button className="pf-bell" aria-label={'Notifications, '+unread.length+' unread'} aria-expanded={open}
      onClick={()=>{setNow(Date.now());setOpen(!open)}}><Bell size={21}/>{unread.length>0&&<sup>{unread.length>9?'9+':unread.length}</sup>}</button>
    {open&&<section aria-label="Notifications" className="pf-feed">
      <div><strong>Notifications</strong>{unread.length>0&&<button onClick={()=>setRead(markRead(user.uid,items.map(i=>i.id)))}>Mark all read</button>}</div>
      {items.map(n=><Link key={n.id} to={n.link} data-unread={!read.includes(n.id)} onClick={()=>{setRead(markRead(user.uid,[n.id]));setOpen(false)}}>
        <strong>{n.title}</strong><span>{n.body}</span></Link>)}
    </section>}
  </div>
}

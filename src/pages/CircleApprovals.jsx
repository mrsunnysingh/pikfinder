import {useState,useEffect} from 'react';
import {directory} from '../community/directory';

export default function CircleApprovals(){
  const [filter,setFilter]=useState('pending'),[page,setPage]=useState({people:[]});
  const [after,cursor]=useState(''),[reload,refresh]=useState(0),[busy,wait]=useState(true);
  const [notice,message]=useState('');
  useEffect(()=>{
    let current=true;
    wait(true);
    directory('',{op:'queue',filter,after}).then(data=>{
      if(current)setPage(data);
    }).catch(e=>{if(current){setPage({people:[]});message(e.message)}})
      .finally(()=>{if(current)wait(false)});
    return()=>{current=false};
  },[filter,after,reload]);
  function reset(value){
    setFilter(value);cursor('');refresh(n=>n+1);message('');
  }
  async function decide(p,action){
    const approve=action==='Approve';
    const note=approve?'':window.prompt('Feedback for @'+p.username+' (up to 240 characters). Explain what needs to change.');
    if(!approve&&!note?.trim())return;
    if(!window.confirm(approve?'Confirm you checked identity, portfolio ownership, original work and community conduct for @'+p.username+'?':action+' verification for @'+p.username+'?'))return;
    wait(true);
    try{
      await directory('',{op:'verify',reviewed:approve,note,uid:p.uid,revision:p.revision,username:p.username,value:action==='Approve'});
      cursor('');refresh(n=>n+1);message('Updated @'+p.username+'.');
    }catch(e){message(e.message);wait(false)}
  }
  return <section className="admin-card">
    <h3>Creator verification</h3>
    <p>Check the creator’s profile and portfolio before granting a badge. Open the profile checklist. Approve only pending creators whose identity, portfolio and original posts you have reviewed. Payment is never required.</p>
    <div className="admin-tabs">
      {['pending','verified','all'].map((v,i)=><button key={v} disabled={busy} aria-pressed={filter===v} className={'admin-tab'+(filter===v?' active':'')} onClick={()=>reset(v)}>{['Pending','Verified','All creators'][i]}</button>)}
      <button className="admin-tab" disabled={busy} onClick={()=>reset(filter)}>Refresh</button>
    </div>
    <p role="status">{busy?'Loading creators...':notice}</p>
    {!busy&&!page.people.length&&<p>{filter==='pending'?'No pending requests. Creators must complete the checklist and apply first.':'No creators here yet.'}</p>}
    {!busy&&page.people.map(p=><article key={p.uid} style={{display:'flex',alignItems:'center',gap:14,padding:'18px 0',flexWrap:'wrap',borderTop:'1px solid var(--rule)'}}>
      <img src={p.avatarUrl} referrerPolicy="no-referrer" width="44" height="44" style={{borderRadius:'50%',objectFit:'cover'}} alt=""/>
      <div style={{flex:'1 1 190px',overflowWrap:'anywhere'}}>
        <strong>{p.displayName}</strong> @{p.username}
        <div>{p.verified?'Verified':p.pending?'Pending review':'Member'} · <a href={'https://pikcircle.pikfinder.com/community/profile/'+p.username} target="_blank" rel="noopener noreferrer">Open profile</a></div>
      </div>
      {p.own?<small>Your account</small>:<>
        {p.pending&&<button className="lt-btn lt-btn-secondary lt-btn-sm" onClick={()=>decide(p,'Decline')}>Decline</button>}
        {(p.pending||p.verified)&&<button className="lt-btn lt-btn-primary lt-btn-sm" onClick={()=>decide(p,p.verified?'Revoke':'Approve')}>{p.verified?'Revoke badge':'Approve badge'}</button>}
      </>}
    </article>)}
    {!busy&&after&&<button className="admin-tab" onClick={()=>reset(filter)}>First page</button>}
    {!busy&&page.more&&<button className="admin-tab" onClick={()=>cursor(page.people.at(-1).uid)}>Next page</button>}
  </section>
}

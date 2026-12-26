import {auth} from '../firebase';
const endpoint='/api/admin?circle=1';
export async function directory(query='',body){
  const response=await fetch(endpoint+query,body?{method:'POST',headers:{
    Authorization:'Bearer '+await auth.currentUser.getIdToken(),'Content-Type':'application/json'
  },body:JSON.stringify(body)}:{});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data)throw Error(data?.error||'Creator directory unavailable. Try again.');
  return data;
}
export async function searchPeople(value=''){
  return (await directory('&q='+encodeURIComponent(value.trim()))).people;
}
export async function findCreator(id){
  if(id.startsWith('id-'))return (await directory('&ids='+encodeURIComponent(id.slice(3)))).people[0];
  const name=id.replace(/^@/,'').toLowerCase();
  return (await searchPeople(name)).find(c=>c.username===name);
}
const waiting=new Map();
let timer;
export function byId(uid){
  return new Promise(resolve=>{
    if(!uid||!/^[a-zA-Z0-9_-]{1,128}$/.test(uid))return resolve(null);
    if(!waiting.has(uid))waiting.set(uid,[]);
    waiting.get(uid).push(resolve);
    clearTimeout(timer);
    timer=setTimeout(()=>{
      const queued=new Map(waiting);waiting.clear();
      const ids=[...queued.keys()];
      while(ids.length){
        const chunk=ids.splice(0,30);
        directory('&ids='+chunk.join(',')).catch(()=>({people:[]})).then(({people})=>{
          for(const id of chunk)for(const done of queued.get(id))done(people.find(p=>p.uid===id)||null);
        });
      }
    },30);
  });
}

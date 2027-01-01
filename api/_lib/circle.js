/* global process */
import { randomBytes } from 'node:crypto';
import { getAdminAuth,getAdminDb } from './firebaseAdmin.js';
import { json } from './http.js';
import { rateLimit,clientIp } from './ratelimit.js';

// Neither collection has client write permissions. The profile document ID
// comes from Firebase Auth. A separate reservation serializes competing claims.
const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
const key=x=>clean(x,64).normalize('NFKC').toLowerCase();
const safeUrl=x=>{
  if(!x)return '';
  try{const u=new URL(x);if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=1500)return u.href}catch{}
  return '';
};
const validUid=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
const validHandle=name=>/^[a-z][a-z0-9_]{2,23}$/.test(name)&&!/^(admin|support|moderator|pikfinder|pikcircle|official|verified)$/.test(name);
function view(d){
  const p=d.data();
  return {uid:d.id,username:p.username,displayName:p.displayName,avatarUrl:p.avatarUrl||'/favicon.svg',
    coverUrl:p.coverUrl||'',bio:p.bio||'',portfolioUrl:p.portfolioUrl||'',skills:p.skills||[],
    customHandle:!!p.customHandle,revision:p.revision,official:d.id===process.env.ADMIN_UID,verified:d.id===process.env.ADMIN_UID||p.verified===true,createdAt:p.createdAt};
}
async function badgeChecklist(db,auth,d,tx){
  if(!d.exists)throw Error('changed');
  const p=d.data();
  const query=db.collection('community_posts').where('authorId','==',d.id).where('status','==','approved').limit(3);
  const [posts,account]=await Promise.all([tx?tx.get(query):query.get(),auth.getUser(d.id)]);
  const checks=[
    ['Verified email and active account',account.emailVerified&&!account.disabled],
    ['Public name and profile photo',!!(p.displayName&&p.displayName!=='User'&&p.avatarUrl&&p.avatarUrl!=='/favicon.svg')],
    ['Custom username',!!p.customHandle],
    ['Bio of at least 40 characters',(p.bio||'').trim().length>=40],
    ['At least one listed skill',!!p.skills?.length],
    ['HTTPS portfolio link',!!safeUrl(p.portfolioUrl)],
    ['Three approved posts ('+posts.size+'/3)',posts.size>=3]
  ];
  if(tx&&checks.some(([,ok])=>!ok))throw Error('incomplete');
  return checks;
}
export async function circle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  const fail=(status,error)=>json(res,status,{error});
  if(!rateLimit('circle:'+clientIp(req),{limit:100,windowMs:60000}).allowed)return fail(429,'Please wait a minute.');
  const db=getAdminDb(),auth=getAdminAuth();
  if(!db||!auth)return fail(503,'Creator directory is not configured.');
  const people=db.collection('circleCreators'),names=db.collection('circleHandles');
  const ok=data=>json(res,200,data);
  try{
    if(req.method==='GET'){
      if(req.query.ids){
        const ids=[...new Set(String(req.query.ids).split(','))];
        if(ids.length>30||!ids.every(validUid))return fail(400,'Invalid creator IDs.');
        return ok({people:(await db.getAll(...ids.map(id=>people.doc(id)))).filter(d=>d.exists).map(view)});
      }
      const q=key(req.query.q).replace(/^@/,'');
      const prefix=field=>people.orderBy(field).startAt(q).endAt(q+'\uf8ff').limit(12).get();
      const lists=await Promise.all(q?[prefix('username'),prefix('nameKey')]:[people.orderBy('createdAt','desc').limit(8).get()]);
      const unique=new Map(lists.flatMap(s=>s.docs.map(d=>[d.id,view(d)])));
      return ok({people:[...unique.values()]});
    }
    let uid;
    try{({uid}=await auth.verifyIdToken(/^Bearer (.+)$/.exec(req.headers.authorization||'')?.[1]||'',true))}
    catch{return fail(401,'Sign in again to continue.')}
    const b=req.body||{},admin=uid===process.env.ADMIN_UID;
    if(b.op==='availability'){
      const name=key(b.username);
      if(!validHandle(name))return fail(400,'Choose a valid, non-reserved username.');
      const record=await names.doc(name).get();
      return ok({available:!record.exists||record.get('uid')===uid});
    }
    if(b.op==='access')return ok({admin});
    if(b.op==='queue'){
      if(!admin)return fail(403,'Admin access required.');
      let q=people;
      if(b.filter==='pending')q=q.where('pending','==',true);
      if(b.filter==='verified')q=q.where('verified','==',true);
      if(b.after&&validUid(b.after)){
        const cursor=await people.doc(b.after).get();
        if(cursor.exists)q=q.startAfter(cursor);
      }
      const rows=await q.limit(21).get();
      const entries=rows.docs.slice(0,20);
      if(b.filter==='verified'&&!b.after){
        const owner=await people.doc(uid).get();
        if(owner.exists&&!owner.get('verified'))entries.unshift(owner);
      }
      return ok({more:rows.size>20,people:entries.map(d=>({...view(d),pending:!!d.get('pending'),own:uid===d.id}))});
    }
    if(b.op==='criteria'){
      if(!validUid(b.uid)||(!admin&&uid!==b.uid))return fail(403,'Profile owner or admin only.');
      const d=await people.doc(b.uid).get();
      return ok({checks:await badgeChecklist(db,auth,d),pending:!!d.get('pending'),feedback:d.get('reviewNote')||''});
    }
    if(b.op==='request'){
      if(admin)return fail(403,'Admins cannot review themselves.');
      const ref=people.doc(uid);
      await db.runTransaction(async tx=>{
        const d=await tx.get(ref);
        if(!d.exists||d.get('verified'))throw Error('changed');
        await badgeChecklist(db,auth,d,tx);
        if(!d.get('pending'))tx.update(ref,{pending:true,reviewNote:'',requestedAt:Date.now(),revision:d.get('revision')+1});
      });
      return ok({pending:true});
    }
    if(b.op==='verify'){
      if(!admin)return fail(403,'Admin access required.');
      if(!validUid(b.uid)||typeof b.value!=='boolean'||uid===b.uid)return fail(400,'Choose another creator.');
      const target=people.doc(b.uid);
      await db.runTransaction(async tx=>{
        const d=await tx.get(target);
        if(!d.exists||d.get('username')!==b.username||d.get('revision')!==b.revision)throw Error('changed');
        if(b.value){
          if(!d.get('pending')||b.reviewed!==true)throw Error('review');
          await badgeChecklist(db,auth,d,tx);
        }
        tx.update(target,{revision:b.revision+1,reviewNote:b.value?'':clean(b.note,240),verified:b.value,pending:false,reviewedBy:uid,reviewedAt:Date.now()});
      });
      return ok({profile:view(await target.get())});
    }
    if(!['join','edit','sync'].includes(b.op))return fail(400,'Unknown operation.');
    const ref=people.doc(uid);
    const account=await auth.getUser(uid);
    const saved=(await db.collection('users').doc(uid).get()).data()||{};
    const publicName=clean(account.displayName||saved.name,60);
    const displayName=publicName&&!publicName.includes('@')?publicName:'User';
    const photo=account.photoURL||saved.photoURL;
    const avatarUrl=typeof photo==='string'&&photo.length<=100000&&/^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(photo)?photo:safeUrl(photo);
    const identity={displayName,nameKey:key(displayName),avatarUrl};
    const result=await db.runTransaction(async tx=>{
      const previous=await tx.get(ref);
      if(!previous.exists&&b.op==='sync')return null;
      if(previous.exists&&b.op!=='edit'){
        const existing=previous.data();
        if(existing.displayName===displayName&&existing.avatarUrl===avatarUrl)return view(previous);
        const patch={...identity,revision:existing.revision+1};
        tx.update(ref,patch);
        return view({id:uid,data:()=>({...existing,...patch})});
      }
      const old=previous.data()||{};
      const editing=b.op==='edit';
      const username=editing?key(b.username):'pc_'+randomBytes(6).toString('hex');
      if(!validHandle(username))throw Error('handle');
      const reservation=names.doc(username);
      if(username!==old.username){
        if(old.customHandle)throw Error("locked");
        const taken=await tx.get(reservation);
        if(taken.exists&&taken.get('uid')!==uid)throw Error('taken');
        tx.set(reservation,{uid});
      }
      const next={customHandle:!!old.customHandle||(editing&&username!==old.username),username,displayName,nameKey:key(displayName),createdAt:old.createdAt||Date.now(),
        revision:(old.revision||0)+1,verified:old.verified===true,skills:[],bio:'',avatarUrl,coverUrl:'',portfolioUrl:''};
      if(editing){
        next.bio=clean(b.bio,500);
        next.skills=Array.isArray(b.skills)?b.skills.slice(0,12).map(v=>clean(v,32)).filter(Boolean):[];
        for(const f of ['coverUrl','portfolioUrl']){

          next[f]=safeUrl(b[f]);if(b[f]&&!next[f])throw Error('url');
        }
      }else{
        const legacy=await db.collection('community_profiles').doc(uid).get();
        if(legacy.exists){
          const p=legacy.data();
          next.bio=clean(p.bio,500);
          next.skills=Array.isArray(p.skills)?p.skills.slice(0,12).map(v=>clean(v,32)).filter(Boolean):[];
          for(const f of ['coverUrl','portfolioUrl'])next[f]=safeUrl(p[f]);
        }
      }
      if(previous.exists)tx.update(ref,next);else tx.set(ref,next);
      return view({id:uid,data:()=>next});
    });
    return ok({profile:result,admin,pending:b.op==='join'&&!!(await ref.get()).get('pending')});
  }catch(e){
    const errors={incomplete:'Complete every badge requirement before requesting or approving verification.',review:'A pending application and an identity and portfolio review are required.',locked:'Custom handles are permanent.',taken:'That handle is already reserved.',changed:'Profile changed. Refresh before reviewing.',handle:'Use 3 to 24 letters, digits or underscores, starting with a letter. Choose a non-reserved handle.',display:'Enter a public name without @.',url:'Only valid HTTPS links are allowed.'};
    return Object.hasOwn(errors,e.message)?fail(409,errors[e.message]):fail(503,'Creator directory temporarily unavailable.');
  }
}

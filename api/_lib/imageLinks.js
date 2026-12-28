import { randomUUID } from 'node:crypto';
import { getAdminDb } from './firebaseAdmin.js';
import { requireUser } from './authUser.js';
import { rateLimit, clientIp } from './ratelimit.js';

function validWebP(buf) {
  const tag = i => buf.toString('latin1',i,i+4);
  if(buf.length<30 || buf.length>600000 || tag(0)!=='RIFF' || tag(8)!=='WEBP' || buf.readUInt32LE(4)!==buf.length-8)return false;
  let frame=false;
  for(let p=12;p<buf.length;){
    if(p+8>buf.length || frame)return false;
    const n=buf.readUInt32LE(p+4), kind=tag(p), start=p+8;
    p=start+n+(n%2);
    if(p>buf.length || !n)return false;
    if(kind==='VP8X' && n===10 && !(buf[start]&2))continue;
    if(kind==='ALPH')continue;
    if(kind==='VP8 ' && n>=10 && buf.readUIntLE(start+3,3)===0x2a019d){
      const w=buf.readUInt16LE(start+6)&16383,h=buf.readUInt16LE(start+8)&16383;
      frame=w>0&&h>0&&w<=2048&&h<=2048;
    }else if(kind==='VP8L' && n>=5 && buf[start]===47){
      const dims=buf.readUInt32LE(start+1);
      frame=(dims&16383)<2048&&((dims>>>14)&16383)<2048;
    }else return false;
    if(!frame)return false;
  }
  return frame;
}

export async function imageLinks(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
  const fail=(status,error)=>res.status(status).json({error});
  const id=req.query.image;
  const read=req.method==='GET'||req.method==='HEAD';
  if(id!=='manage' && (typeof id!=='string'||!/^([a-f0-9]{32})$/.test(id)))return fail(404,'Invalid link.');
  try {
    const db=getAdminDb();
    if(!db)return fail(503,'Image hosting unavailable.');
    const files=db.collection('pfSharedImages');
    if(read && id!=='manage'){
      if(!rateLimit('image-read:'+clientIp(req),{limit:120,windowMs:60000}).allowed)return fail(429,'Try again later.');
      const doc=await files.doc(id).get();
      if(!doc.exists)return fail(404,'This image is unavailable.');
      const bytes=doc.get('bytes');
      res.setHeader('Content-Type','image/webp');
      res.setHeader('Content-Length',bytes.length);
      res.setHeader('Content-Disposition','inline; filename="pikfinder.webp"');
      return res.status(200).end(req.method==='HEAD'?undefined:bytes);
    }
    const user=await requireUser(req);
    if(!user)return fail(401,'Please sign in again.');
    const owner=db.collection('pfImageOwners').doc(user.uid);
    if(read)return res.json({links:(await owner.get()).data()?.links||[]});
    const create=req.method==='POST'&&id==='manage';
    if(!create && !(req.method==='DELETE'&&id!=='manage'))return fail(405,'Unsupported method.');
    if(!rateLimit('image-write:'+user.uid,{limit:20,windowMs:60000}).allowed)return fail(429,'Please wait a minute.');
    const data=req.body?.data;
    let bytes;
    if(create){
      if(typeof data!=='string'||data.length>800000)return fail(400,'Image too large.');
      bytes=Buffer.from(data,'base64');
      if(!validWebP(bytes))return fail(400,'Invalid image. Try another file.');
    }
    const key=create?randomUUID().replaceAll('-',''):id;
    const result=await db.runTransaction(async tx=>{
      const links=(await tx.get(owner)).data()?.links||[];
      if(create && links.length>=10)return null;
      if(!create && !links.some(item=>item.id===id))return null;
      const next=create?[{id:key,size:bytes.length,created:Date.now()},...links]:links.filter(item=>item.id!==id);
      if(create)tx.create(files.doc(key),{bytes,owner:user.uid});
      else tx.delete(files.doc(key));
      tx.set(owner,{links:next});
      return next;
    });
    if(!result)return fail(409,create?'Delete a link to make room.':'Link no longer available.');
    return res.json({links:result});
  } catch { return fail(503,'Could not access your images. Please retry.'); }
}

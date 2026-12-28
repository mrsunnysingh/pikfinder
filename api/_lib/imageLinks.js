import { randomUUID } from 'node:crypto';
import { getAdminDb } from './firebaseAdmin.js';
import { requireUser } from './authUser.js';
import { rateLimit, clientIp } from './ratelimit.js';

// The browser draws to an sRGB canvas. Keep only the still image and alpha
// chunks, removing optional profiles and metadata before public sharing.
function cleanWebP(buf) {
  const tag = i => buf.toString('latin1',i,i+4);
  if(buf.length<26 || buf.length>600000 || tag(0)!=='RIFF' || tag(8)!=='WEBP' || buf.readUInt32LE(4)!==buf.length-8)return null;
  let header, alpha, frame, width, height;
  for(let p=12;p<buf.length;){
    if(p+8>buf.length)return null;
    const pos=p, n=buf.readUInt32LE(p+4), kind=tag(p), start=p+8;
    p=start+n+(n%2);
    if(p>buf.length)return null;
    if(kind==='ICCP'||kind==='EXIF'||kind==='XMP ')continue;
    if(frame || !n)return null;
    if(kind==='VP8X'){
      if(pos!==12 || n!==10 || (buf[start]&2))return null;
      header=Buffer.from(buf.subarray(pos,p));
      header[8]&=0x10;
      continue;
    }
    if(kind==='ALPH'){
      if(!header || alpha || !(header[8]&16))return null;
      alpha=buf.subarray(pos,p);
      continue;
    }
    if(kind==='VP8 ' && n>=10 && buf.readUIntLE(start+3,3)===0x2a019d){
      width=buf.readUInt16LE(start+6)&16383;
      height=buf.readUInt16LE(start+8)&16383;
    }else if(kind==='VP8L' && !alpha && n>=5 && buf[start]===47){
      const dims=buf.readUInt32LE(start+1);
      width=(dims&16383)+1;
      height=((dims>>>14)&16383)+1;
    }else return null;
    frame=buf.subarray(pos,p);
  }
  if(!frame || !width || !height || width>2048 || height>2048)return null;
  if(header && (header.readUIntLE(12,3)+1!==width || header.readUIntLE(15,3)+1!==height))return null;
  const out=Buffer.concat([buf.subarray(0,12),header,alpha,frame].filter(Boolean));
  out.writeUInt32LE(out.length-8,4);
  return out;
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
      bytes=cleanWebP(Buffer.from(data,'base64'));
      if(!bytes)return fail(400,'Invalid image. Try another file.');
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

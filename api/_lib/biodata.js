import crypto from 'node:crypto';
import {PDFDocument,rgb} from 'pdf-lib';
import {frame} from '../../src/lib/bioDesign.js';
import {json} from './http.js';

const color=s=>rgb(...s.slice(1).match(/../g).map(x=>parseInt(x,16)/255));
const same=(a,b)=>typeof b==='string'&&/^[a-f0-9]{64}$/.test(b)&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));

export async function biodata(req,res,action,{id,secret}){
  res.setHeader('Cache-Control','private, no-store');
  const fail=(code,error)=>json(res,code,{error});
  if(!id||!secret)return fail(503,'Checkout unavailable');
  const {design,digest,order,expires,proof,payment,signature,image}=req.body||{};
  if(!Number.isInteger(design)||design<3||design>7||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest))return fail(400,'Invalid design');
  const sign=value=>crypto.createHmac('sha256',secret).update(value).digest('hex');
  const ticket=(key,until)=>sign(['biodata-v1',key,until,design,digest].join('|'));
  async function gateway(path,body){
    const response=await fetch('https://api.razorpay.com/v1/'+path,{
      method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64'),'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(9000)
    });
    if(!response.ok)throw Error('Gateway unavailable');
    return response.json();
  }
  if(action==='bio-order'){
    const created=await gateway('orders',{amount:4900,currency:'INR',receipt:'bio_'+crypto.randomUUID(),notes:{product:'marriage-biodata',design:String(design)}});
    const until=Date.now()+86400000;
    return json(res,200,{key:id,order:created.id,expires:until,proof:ticket(created.id,until)});
  }
  if(!/^order_[a-zA-Z0-9]+$/.test(order)||!/^pay_[a-zA-Z0-9]+$/.test(payment)||!Number.isSafeInteger(expires)||expires<=Date.now()||
     !same(ticket(order,expires),proof)||!same(sign(order+'|'+payment),signature))return fail(403,'Invalid or expired checkout');
  if(typeof image!=='string'||image.length>3500000)return fail(400,'Invalid page');
  const bytes=Buffer.from(image,'base64');
  if(crypto.createHash('sha256').update(bytes).digest('hex')!==digest)return fail(409,'Page changed');
  const paid=await gateway('payments/'+payment);
  if(paid.id!==payment||paid.order_id!==order||paid.status!=='captured'||!paid.captured||paid.currency!=='INR'||paid.amount!==4900||paid.amount_refunded)return fail(409,'Payment not yet confirmed. Retry without paying again.');
  const pdf=await PDFDocument.create();
  const photo=await pdf.embedJpg(bytes);
  if(photo.width!==1240||photo.height!==1754)return fail(400,'Invalid page size');
  const w=595.28,h=841.89,k=w/1240;
  const page=pdf.addPage([w,h]);
  page.drawImage(photo,{x:0,y:0,width:w,height:h});
  frame(design,(x,y,a,b,t,c)=>page.drawLine({start:{x:x*k,y:h-y*k},end:{x:a*k,y:h-b*k},thickness:t*k,color:color(c)}),
    (x,y,r,c)=>page.drawCircle({x:x*k,y:h-y*k,size:r*k,color:color(c)}));
  res.setHeader('Content-Type','application/pdf');
  res.status(200).end(Buffer.from(await pdf.save()));
}

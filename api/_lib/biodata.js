import {kits} from '../../src/lib/indiaTools.js';
import {exportKit} from './kitExport.js';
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
  const kit=action.startsWith('kit-');
  const valid=kit?typeof design==='string'&&Object.hasOwn(kits,design):Number.isInteger(design)&&design>=3&&design<=7;
  if(!valid||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest))return fail(400,'Invalid design');
  const amount=kit?kits[design].price*100:4900;
  const sign=value=>crypto.createHmac('sha256',secret).update(value).digest('hex');
  const ticket=(key,until)=>sign(['biodata-v1',key,until,design,digest].join('|'));
  async function gateway(path,body){
    const response=await fetch('https://api.razorpay.com/v1/'+path,{
      method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64'),'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(9000)
    });
    if(!response.ok){
      const reason=await response.json().catch(()=>null);
      console.warn('[guest checkout]',action,response.status,reason?.error?.code);
      throw Error('Gateway unavailable');
    }
    return response.json();
  }
  if(action==='bio-order'||action==='kit-order'){
    if(req.body.hosted===true){
      const expires=Date.now()+86400000;
      const link=await gateway('payment_links',{
        amount,currency:'INR',accept_partial:false,expire_by:Math.floor(Date.now()/1000)+3600,
        description:kit?kits[design].name:'PikFinder marriage biodata PDF',
        reference_id:crypto.randomUUID(),notes:{design:String(design)}
      });
      if(!/^plink_[a-zA-Z0-9]+$/.test(link.id)||!link.short_url||link.amount!==amount||link.currency!=='INR')
        return fail(502,'Hosted checkout unavailable. Use the Razorpay popup.');
      return json(res,200,{order:link.id,url:link.short_url,expires,proof:ticket(link.id,expires)});
    }
    const created=await gateway('orders',{amount,currency:'INR',receipt:(kit?'kit_':'bio_')+crypto.randomUUID(),notes:{product:kit?design:'marriage-biodata',design:String(design)}});
    const until=Date.now()+86400000;
    return json(res,200,{key:id,order:created.id,expires:until,proof:ticket(created.id,until)});
  }
  if(typeof order!=='string'||!Number.isSafeInteger(expires)||expires<=Date.now()||
     !same(ticket(order,expires),proof))return fail(403,'Invalid or expired checkout');
  const hosted=/^plink_[a-zA-Z0-9]+$/.test(order);
  if(!hosted&&(!/^order_[a-zA-Z0-9]+$/.test(order)||!/^pay_[a-zA-Z0-9]+$/.test(payment)||
      !same(sign(order+'|'+payment),signature)))return fail(403,'Invalid checkout signature');
  if(typeof image!=='string'||image.length>3500000)return fail(400,'Invalid page');
  const bytes=Buffer.from(image,kit?'utf8':'base64');
  if(crypto.createHash('sha256').update(bytes).digest('hex')!==digest)return fail(409,'Page changed');
  let paymentId=payment;
  if(hosted){
    const link=await gateway('payment_links/'+order);
    if(link.id!==order||link.status!=='paid'||link.amount!==amount||link.amount_paid!==amount||link.currency!=='INR')
      return fail(409,'Payment not confirmed. If debited, wait and check again without paying again.');
    const entry=link.payments?.find(p=>(p.amount==null||p.amount===amount) && (p.payment_id||p.id));
    paymentId=entry?.payment_id||entry?.id;
    if(!/^pay_[a-zA-Z0-9]+$/.test(paymentId))return fail(409,'Awaiting payment details. Check again without paying again.');
  }
  const paid=await gateway('payments/'+paymentId);
  if(paid.id!==paymentId||(!hosted&&paid.order_id!==order)||paid.status!=='captured'||!paid.captured||paid.currency!=='INR'||paid.amount!==amount||paid.amount_refunded)return fail(409,'Payment not yet confirmed. Retry without paying again.');
  if(kit)return exportKit(design,JSON.parse(image),res);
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

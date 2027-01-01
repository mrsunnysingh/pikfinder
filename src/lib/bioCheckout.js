import {loadCheckout} from './razorpay';
import {draw} from './bioRender';
import {designs} from './bioDesign';

async function post(action,data){
  const res=await fetch('/api/razorpay/bio-'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'});
  if(!res.ok)throw Error((await res.json().catch(()=>null))?.error||'Unable to complete export');
  return res;
}
export async function prepare(draft){
  const canvas=document.createElement('canvas');
  draw(canvas,draft,false);
  const image=canvas.toDataURL('image/jpeg',.94).split(',')[1];
  if(!image||image.length>3500000)throw Error('Try a smaller photo.');
  const bytes=Uint8Array.from(atob(image),ch=>ch.charCodeAt(0));
  if(draft.design<3){
    const {PDFDocument}=await import('pdf-lib');
    const doc=await PDFDocument.create();
    const page=doc.addPage([595.28,841.89]);
    page.drawImage(await doc.embedJpg(bytes),{x:0,y:0,...page.getSize()});
    return new Blob([await doc.save()],{type:'application/pdf'});
  }
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  const digest=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  const design=draft.design;
  await loadCheckout();
  const ticket=await (await post('order',{design,digest})).json();
  return new Promise((resolve,reject)=>{
    const checkout=new window.Razorpay({
      key:ticket.key,order_id:ticket.order,amount:4900,currency:'INR',name:'PikFinder',
      description:'Marriage biodata / '+designs[design][0],
      theme:{color:'#80364b'},
      handler:result=>resolve({...ticket,image,design,digest,payment:result.razorpay_payment_id,signature:result.razorpay_signature}),
      modal:{ondismiss:()=>reject(Error('Checkout closed.'))}
    });
    checkout.open();
  });
}
export async function redeem(ticket){
  const res=await post('export',ticket);
  if(!res.headers.get('content-type')?.includes('application/pdf'))throw Error('PDF unavailable');
  return res.blob();
}

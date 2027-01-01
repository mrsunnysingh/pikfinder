import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import JSZip from 'jszip';
import {validateKit} from '../../src/lib/indiaTools.js';

export async function exportKit(key,d,res){
  validateKit(key,d);
  const pdf=await PDFDocument.create();
  const regular=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink=rgb(.09,.16,.25),accent=rgb(.04,.36,.34),gold=rgb(.69,.5,.2);
  let page;
  const text=(value,x,y,size,font=regular,color=ink,max=500,center=false)=>{
    const str=value.replace(/\n/g,' ').trim();
    if(!str)return;
    const w=font.widthOfTextAtSize(str,size);
    const actual=w>max?size*max/w:size;
    page.drawText(str,{x:center?x-font.widthOfTextAtSize(str,actual)/2:x,y,size:actual,font,color});
  };
  const rect=(x,y,width,height,borderColor=gold,borderWidth=1)=>page.drawRectangle({x,y,width,height,borderColor,borderWidth});
  if(key==='exam'){
    page=pdf.addPage([595.28,841.89]);
    const photo=await pdf.embedJpg(Buffer.from(d.print,'base64'));
    const mm=72/25.4;
    for(let j=0;j<5;j++)for(let i=0;i<5;i++){
      const x=(11.5+38*i)*mm,y=(26+50*j)*mm;
      page.drawImage(photo,{x,y,width:35*mm,height:45*mm});
      rect(x,y,35*mm,45*mm,ink,.25);
    }
    text('Print A4 at actual size (100%)   /   35 x 45 mm',35,30,10);
    const zip=new JSZip();
    zip.file('photo.jpg',Buffer.from(d.photo,'base64'));
    zip.file('signature.jpg',Buffer.from(d.signature,'base64'));
    zip.file('print-A4.pdf',await pdf.save());
    res.setHeader('Content-Type','application/zip');
    return res.status(200).end(await zip.generateAsync({type:'nodebuffer'}));
  }
  if(key==='resume'){
    const {roles}=await import('../../src/lib/indiaTools.js');
    let y;
    function next(){page=pdf.addPage([595,842]);y=785}
    next();
    text(d.name,46,y,24,bold);y-=26;text(d.role,46,y,14,bold,accent);y-=21;text(d.contact,46,y,11);y-=12;
    for(const label of ['summary',...roles[d.role]]){
      if(!d[label].trim())continue;
      if(y<115)next();
      y-=25;text(label==='summary'?'Summary':label,46,y,14,bold,accent);y-=20;
      for(const p of d[label].trim().split(/\n+/)){
        let line='';
        const write=()=>{if(y<46)next();text(line,46,y,11);y-=16;line=''};
        for(const word of p.split(/\s+/)){
          if(line&&regular.widthOfTextAtSize(line+' '+word,11)>499)write();
          line+=(line?' ':'')+word;
        }
        if(line)write();
      }
    }
  }else for(const [i,row] of d.rows.entries()){
    if(d.type==='Certificate'){
      page=pdf.addPage([842,595]);rect(24,24,794,547,accent,3);rect(33,33,776,529);
      const middle=(str,y,size,font=regular,color=ink)=>text(str,421,y,size,font,color,710,true);
      middle(d.org,496,19,bold,accent);middle('Certificate of Participation',402,36,bold);
      middle('Presented to',350,16);middle(row.name,290,38,bold,accent);
      middle('for participation in',244,15);middle(d.event,205,23,bold);
      middle(row.detail,164,16);middle(row.id,81,12);
    }else{
      if(i%8===0)page=pdf.addPage([595.28,841.89]);
      const x=42+(i%2)*268,y=636-Math.floor(i%8/2)*193;
      rect(x,y,243,153,accent);
      const card=(str,offset,size,font=regular,color=ink)=>text(str,x+12,y+offset,size,font,color,219);
      card(d.org,129,11,bold,accent);card(d.event,109,10);card(row.name,77,17,bold);
      card(row.detail,52,11);card('ID  '+row.id,21,12,bold,accent);
    }
  }
  res.setHeader('Content-Type','application/pdf');
  return res.status(200).end(Buffer.from(await pdf.save()));
}

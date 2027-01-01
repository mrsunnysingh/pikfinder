export async function roster(file){
  if(!file||file.size>2000000||!file.name.toLowerCase().endsWith('.xlsx'))throw Error('Choose an .xlsx file below 2 MB.');
  const zip=await (await import('jszip')).default.loadAsync(file);
  async function xml(path){
    const entry=zip.file(path);
    if(!entry||entry._data.uncompressedSize>3000000)throw Error('Use a small, plain Excel workbook with one sheet.');
    const doc=new DOMParser().parseFromString(await entry.async('string'),'application/xml');
    if(doc.querySelector('parsererror'))throw Error('Invalid Excel file.');
    return doc;
  }
  const shared=zip.file('xl/sharedStrings.xml')?Array.from((await xml('xl/sharedStrings.xml')).getElementsByTagName('si'),n=>n.textContent):[];
  const sheet=await xml('xl/worksheets/sheet1.xml');
  const lines=Array.from(sheet.getElementsByTagName('row'),row=>{
    const cells={};
    for(const cell of row.getElementsByTagName('c')){
      const col=cell.getAttribute('r')?.replace(/[0-9]/g,'');
      const type=cell.getAttribute('t');
      const value=cell.getElementsByTagName('v')[0]?.textContent||'';
      cells[col]=(type==='s'?shared[Number(value)]||'':type==='inlineStr'?cell.textContent:value).trim();
    }
    return cells;
  }).filter(row=>row.A||row.B||row.C);
  const header=lines.shift();
  if(header?.A?.toLowerCase()!=='name'||header.B?.toLowerCase()!=='id'||header.C?.toLowerCase()!=='detail')throw Error('Expected Name, ID, Detail in A1, B1, C1.');
  if(!lines.length||lines.length>100||lines.some(row=>!row.A))throw Error('Use 1 to 100 rows with names.');
  return lines.map(row=>({name:row.A,id:row.B||'',detail:row.C||''}));
}

const jpeg=(canvas,q)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Cannot encode JPEG')),'image/jpeg',q));
async function base64(blob){
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let s='';
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
// Insert JPEG comment segments after the SOI, with no changes to decoded pixels.
async function exact(canvas,size){
  let best,lo=0,hi=1;
  for(let i=0;i<12;i++){
    const q=(lo+hi)/2,b=await jpeg(canvas,q);
    if(b.size===size)return base64(b);
    if(b.size<=size-4){best=b;lo=q}else hi=q;
  }
  if(!best)throw Error('Increase the KB target or reduce dimensions.');
  const parts=[best.slice(0,2)];
  for(let left=size-best.size;left;){
    const len=left>65537?Math.min(65537,left-4):left;
    const segment=new Uint8Array(len);segment.set([255,254,(len-2)>>8,(len-2)&255]);
    parts.push(segment);left-=len;
  }
  return base64(new Blob([...parts,best.slice(2)]));
}
export async function prepareImage(file,settings,signature){
  if(!file||file.size>12000000||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose a JPEG, PNG or WebP under 12 MB.');
  const {width,height,kb}=settings;
  if(![width,height,kb].every(Number.isInteger)||Math.min(width,height)<20||Math.max(width,height)>2400||kb<2||kb>500)throw Error('Use 20 to 2400 pixels and 2 to 500 KB.');
  const img=await createImageBitmap(file);
  try{
    function render(w,h){
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      const scale=(signature?Math.min:Math.max)(w/img.width,h/img.height);
      const x=img.width*scale,y=img.height*scale;
      ctx.drawImage(img,(w-x)/2,(h-y)/2,x,y);
      return canvas;
    }
    return {data:await exact(render(width,height),kb*1024),print:signature?null:await base64(await jpeg(render(413,531),.94))};
  }finally{img.close()}
}

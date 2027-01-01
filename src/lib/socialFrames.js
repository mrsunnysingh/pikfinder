export const sizes = [
  {name:'Square',w:1080,h:1080},
  {name:'Portrait',w:1080,h:1350},
  {name:'Story',w:1080,h:1920},
  {name:'Landscape',w:1920,h:1080},
  {name:'Link preview',w:1200,h:630}
];

export function framesFor(width,height,{mode,count,format,x,y,zoom,selected,overrides={}}){
  const strip=mode==='carousel';
  const frames=strip?Array.from({length:count},()=>sizes[format]):sizes.filter(s=>selected.includes(s.name));
  return frames.map(({name,w,h},i)=>{
    const focus=(!strip&&overrides[name])||{x,y,zoom};
    const total=strip?w*count:w;
    const scale=Math.max(total/width,h/height)*focus.zoom;
    const left=(width-total/scale)*focus.x;
    const top=(height-h/scale)*focus.y;
    return {name,w,h,sx:left+(strip?i*w/scale:0),sy:top,sw:w/scale,sh:h/scale};
  });
}

export function drawFrame(canvas,image,frame,preview=false){
  const {sx,sy,sw,sh,w,h}=frame;
  canvas.width=preview?360:w;
  canvas.height=Math.round(canvas.width*h/w);
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
}

export async function makeOutput(image,frames,pdf,render=drawFrame){
  const canvas=document.createElement('canvas');
  const output=pdf ? await (await import('pdf-lib')).PDFDocument.create() : new (await import('jszip')).default();
  for(const [i,frame] of frames.entries()){
    render(canvas,image,frame);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('PNG export failed');
    const bytes=await blob.arrayBuffer();
    const {name,w,h}=frame;
    if(pdf){
      const photo=await output.embedPng(bytes);
      output.addPage([w,h]).drawImage(photo,{x:0,y:0,width:w,height:h});
    }else{
      output.file(String(i+1).padStart(2,'0')+'-'+name.replace(' ','-')+'-'+w+'x'+h+'.png',bytes);
    }
  }
  return pdf?new Blob([await output.save()],{type:'application/pdf'}):output.generateAsync({type:'blob'});
}

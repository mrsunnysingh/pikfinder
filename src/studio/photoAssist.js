export function analyzePhoto(image) {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 96;
  const ctx = surface.getContext('2d', {willReadFrequently:true});
  ctx.drawImage(image,0,0,96,96);
  const pixels = ctx.getImageData(0,0,96,96).data;
  let sum=0, squared=0, count=0, chroma=0;
  const bins = new Map();
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<128) continue;
    const r=pixels[i], g=pixels[i+1], b=pixels[i+2];
    const light=.2126*r+.7152*g+.0722*b;
    sum+=light;
    squared+=light*light;
    chroma+=Math.max(r,g,b)-Math.min(r,g,b);
    count++;
    const key=(r>>5)*64+(g>>5)*8+(b>>5);
    const bin=bins.get(key)||[0,0,0,0];
    bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;
    bins.set(key,bin);
  }
  if(!count) throw Error('No visible pixels');
  const mean=sum/count;
  const spread=Math.sqrt(Math.max(0,squared/count-mean*mean));
  const swatches=[];
  for(const bin of [...bins.values()].sort((a,b)=>b[3]-a[3])){
    const rgb=bin.slice(0,3).map(c=>Math.round(c/bin[3]));
    if(swatches.every(v=>Math.hypot(...v.map((c,i)=>c-rgb[i]))>55))swatches.push(rgb);
    if(swatches.length===5)break;
  }
  const clamp=(x,lo,hi)=>Math.round(Math.max(lo,Math.min(x,hi)));
  return {
    colors:swatches.map(rgb=>'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()),
    adjust:{brightness:clamp(100+(127-mean)*.25,87,125),contrast:clamp(100+(62-spread)*.35,96,120),saturation:clamp(114-chroma/count*.14,98,114)}
  };
}

export function placeImage(width,height,canvas,fill){
  const scale=(fill?Math.max:Math.min)(canvas.w/width,canvas.h/height);
  const w=width*scale,h=height*scale;
  return {w,h,x:(canvas.w-w)/2,y:(canvas.h-h)/2};
}

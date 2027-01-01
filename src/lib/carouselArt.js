export const palettes={
  Plum:['#281935','#fff3e2','#e9ae76'],
  Cobalt:['#1737ac','#f5f4ec','#b0fbb6'],
  Clay:['#ffe4cc','#482016','#c44522'],
  Pine:['#123d38','#fff6df','#b1da77'],
};

function lines(ctx,source,width){
  const result=[];
  for(const paragraph of source.split('\n')){
    let line='';
    for(const word of paragraph.trim().split(/\s+/)){
      const next=line?line+' '+word:word;
      if(ctx.measureText(next).width<=width){line=next;continue}
      if(line)result.push(line);
      line='';
      for(const char of word){
        if(ctx.measureText(line+char).width>width){result.push(line);line=''}
        line+=char;
      }
    }
    result.push(line);
  }
  return result;
}
function imageBox(ctx,image,x,y,w,h,focus){
  const ratio=Math.max(w/image.width,h/image.height);
  const sw=w/ratio,sh=h/ratio;
  ctx.drawImage(image,(image.width-sw)/2,(image.height-sh)*focus,sw,sh,x,y,w,h);
}
export function paintSlide(canvas,slide,design,index,count){
  const {height:h,style,colors,brand,footer,logo}=design;
  canvas.width=1080;canvas.height=h;
  const c=canvas.getContext('2d');
  const [paper,ink,accent]=colors;
  const safe=h===1920?250:72;
  const end=h-safe;
  const cover=style==='Cover'&&slide.image;
  const foreground=cover?'#ffffff':ink;
  c.fillStyle=paper;c.fillRect(0,0,1080,h);
  if(cover){
    imageBox(c,slide.image,0,0,1080,h,slide.focus);
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#000a');shade.addColorStop(.28,'#0005');shade.addColorStop(1,'#000e');
    c.fillStyle=shade;c.fillRect(0,0,1080,h);
  }
  let offset=76;
  if(logo){
    const scale=Math.min(155/logo.width,72/logo.height);
    c.drawImage(logo,offset,safe,logo.width*scale,logo.height*scale);
    offset+=logo.width*scale+22;
  }
  c.fillStyle=foreground;c.font='bold 34px Arial';c.textBaseline='middle';
  c.fillText(brand,offset,safe+36,810-offset);
  c.textAlign='right';c.fillText(String(index+1).padStart(2,'0')+' / '+String(count).padStart(2,'0'),1004,safe+36);
  c.textAlign='left';
  const top=safe+136;
  const visualHeight=Math.floor((end-top)*.37);
  let copyTop=top;
  if(!cover){
    if(slide.image)imageBox(c,slide.image,76,top,928,visualHeight,slide.focus);
    else{
      c.save();c.beginPath();c.rect(76,top,928,visualHeight);c.clip();
      c.translate(540,top+visualHeight/2);
      c.fillStyle=accent;c.fillRect(-464,-visualHeight/2,928,visualHeight);
      c.rotate((index%5-2)*.24);
      if(style==='Poster'){
        for(let i=-7;i<=7;i++){
          c.fillStyle=i%2?ink:paper;
          c.beginPath();c.ellipse(i*94,Math.sin(i+index)*55,57,visualHeight*.46,0,0,Math.PI*2);c.fill();
        }
      }else{
        for(let i=0;i<20;i++){
          c.strokeStyle=ink;c.lineWidth=6;
          c.beginPath();c.ellipse(-200+i*22,0,280,visualHeight*.46,i*.075,0,Math.PI*2);c.stroke();
        }
      }
      c.restore();
    }
    copyTop+=visualHeight+36;
  }
  const limit=end-120;
  const room=limit-copyTop;
  let title,body,sz,sub,total,font;
  for(sz=style==='Poster'?132:122;sz>=36;sz-=2){
    font=style==='Editorial'?sz+'px Georgia':'bold '+sz+'px Arial';
    c.font=font;title=lines(c,slide.title,928);
    sub=Math.min(44,Math.round(sz*.49));
    c.font=sub+'px Arial';body=slide.body?lines(c,slide.body,925):[];
    total=title.length*sz*1.11+body.length*sub*1.32+(body.length?24:0);
    if(total<=room)break;
  }
  if(total>room)return false;
  let y=cover?limit-total:copyTop+(room-total)/2;
  c.fillStyle=foreground;c.textBaseline='top';c.font=font;
  for(const line of title){c.fillText(line,76,y);y+=sz*1.11}
  c.font=sub+'px Arial';y+=24;
  for(const line of body){c.fillText(line,76,y);y+=sub*1.32}
  c.fillStyle=accent;c.fillRect(76,end-86,928,4);
  c.fillStyle=foreground;c.font='32px Arial';c.fillText(footer,76,end-52,910);
  return true;
}

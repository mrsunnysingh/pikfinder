import {paintMotion} from './motion';
export const duration=c=>(c.end-c.start)/c.speed;
export const uid=()=>crypto.randomUUID();
export const formats={'9:16':[9,16],'16:9':[16,9],'1:1':[1,1],'4:5':[4,5]};
export const styles={Classic:['#19182b','#ffffff'],Sunset:['#512749','#ffd39e'],Neon:['#0a3436','#ceff85'],Indigo:['#2c227b','#dbcdff'],Paper:['#f3e6cb','#301e17']};
export function title(text,style='Indigo'){
  return {id:uid(),name:text.slice(0,26)||'Title',kind:'title',start:0,end:4,speed:1,volume:1,text,style,fit:'cover',motion:'rise',size:7,y:50,fade:true};
}
function wait(el,event){
  return new Promise((resolve,reject)=>{
    const done=()=>{clearTimeout(timer);el.removeEventListener(event,ok);el.removeEventListener('error',bad)};
    const ok=()=>{done();resolve()};
    const bad=()=>{done();reject(Error('Media could not load. Try MP4, WebM, JPEG or PNG.'))};
    const timer=setTimeout(bad,20000);
    el.addEventListener(event,ok);el.addEventListener('error',bad);
  });
}
export async function asset(file,kind){
  const url=URL.createObjectURL(file);
  const el=kind==='photo'?new Image():document.createElement(kind);
  try{
    if(kind==='photo'){el.src=url;await el.decode()}
    else{
      el.playsInline=true;el.preload='auto';
      const ready=wait(el,'loadeddata');el.src=url;await ready;
      if(!Number.isFinite(el.duration)||el.duration<.1)throw Error('Unsupported duration. Try a different file.');
    }
    return {file,kind,el,url,length:kind==='photo'?4:el.duration};
  }catch(e){URL.revokeObjectURL(url);throw e}
}
export function fromAsset(a){
  return {...title('','Classic'),name:a.file.name,media:a,kind:a.kind,end:a.length,limit:a.length,fade:false,y:75};
}
export async function seek(el,time){
  const position=Math.min(time,el.duration-.001);
  if(!el.seeking&&Math.abs(el.currentTime-position)<.002)return;
  const ready=wait(el,'seeked');el.currentTime=position;await ready;
}
function lines(ctx,value,width){
  const result=[];
  for(const p of value.split('\n')){
    let row='';
    for(const word of p.split(/\s+/)){
      const next=row?row+' '+word:word;
      if(row&&ctx.measureText(next).width>width){result.push(row);row=word}else row=next;
    }
    result.push(row);
  }
  return result;
}
export function paint(canvas,c,elapsed,brand){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,u=Math.min(w,h),t=elapsed/duration(c);
  const [bg,ink]=styles[c.style];
  ctx.save();ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const el=c.media?.el;
  if(c.design){
    paintMotion(ctx,w,h,{...c.design,text:c.text,size:c.size,y:c.y},t);
  }else if(el){
    const iw=el.videoWidth||el.naturalWidth,ih=el.videoHeight||el.naturalHeight;
    const scale=(c.fit==='cover'?Math.max:Math.min)(w/iw,h/ih)*(c.zoom?1+.12*t:1);
    const anchor=c.pan&&c.zoom ? .5+c.pan*(t-.5)*.55:.5;
    ctx.drawImage(el,(w-iw*scale)*anchor,(h-ih*scale)/2,iw*scale,ih*scale);
  }else{
    ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle=ink;ctx.lineWidth=u*.021;
    for(let j=0;j<14;j++){
      ctx.beginPath();ctx.ellipse(w*(.85-.2*t),h*.18,u*(.2+j*.052),u*(.12+j*.05),t+j*.04,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  if(c.overlay){
    const img=c.overlay.el,scale=Math.min(w*(c.overlayWidth||30)/100/img.width,h*.65/img.height);
    const x=(w-img.width*scale)*(c.overlayX??50)/100,y=(h-img.height*scale)*(c.overlayY??50)/100;
    ctx.drawImage(img,x,y,img.width*scale,img.height*scale);
  }
  function copy(value,y,size,color,box){
    if(!value)return;
    ctx.font=['invitation','heirloom'].includes(c.look)?'italic '+size+'px Georgia, serif':'700 '+size+'px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const rows=lines(ctx,value,w*.85),lh=size*1.23;
    const top=Math.max(lh*.65,Math.min(h-lh*(rows.length-.35),y-(rows.length-1)*lh/2));
    if(!box && c.look==='tiffin'){
      const y0=top-lh*.65;
      ctx.fillStyle='#ffe9b6';
      ctx.fillRect(w*.045,y0,w*.91,lh*(rows.length+.3));
      ctx.fillStyle='#c2481c';
      ctx.fillRect(w*.045,y0,u*.015,lh*(rows.length+.3));
      color='#482113';
    }
    rows.forEach((line,i)=>{
      const cy=top+lh*i,bw=Math.min(ctx.measureText(line).width,w*.85)+size*.6;
      if(box){ctx.fillStyle='#090811c9';ctx.fillRect((w-bw)/2,cy-lh*.51,bw,lh*1.02)}
      ctx.fillStyle=color;ctx.fillText(line,w/2,cy,w*.85);
    });
  }
  const progress=Math.min(1,elapsed*3);
  ctx.save();
  if(c.motion==='rise'){ctx.globalAlpha=progress;ctx.translate(0,(1-progress)*u*.05)}
  if(c.look&&c.text){
    const cy=h*c.y/100;
    const shade=ctx.createLinearGradient(0,cy-h*.36,0,cy+h*.36);
    shade.addColorStop(0,'#0000');shade.addColorStop(.5,'#0009');shade.addColorStop(1,'#0000');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    if(c.look==='heirloom'){
      ctx.strokeStyle='#ffdda0';ctx.lineWidth=u*.003;
      for(const inset of [.042,.052]){
        const edge=inset*u;
        ctx.strokeRect(edge,edge,w-edge*2,h-edge*2);
      }
      ctx.fillStyle='#ffdda0';
      ctx.save();ctx.translate(w/2,cy-u*c.size/100*1.45);
      ctx.rotate(Math.PI/4);ctx.fillRect(-u*.012,-u*.012,u*.024,u*.024);ctx.restore();
    }else if(c.look!=='tiffin'){
    ctx.fillStyle=c.look==='bold'?'#caff44':'#fff';
    ctx.fillRect(w*.5-u*.09,cy-u*c.size/100*1.45,u*.18,c.look==='bold'?u*.012:2);
    }
  }
  if(!c.design)copy(c.motion==='type'?Array.from(c.text).slice(0,Math.ceil(Array.from(c.text).length*Math.min(1,t*2))).join(''):c.text,h*c.y/100,u*c.size/100,ink,!!el&&!c.look);
  ctx.restore();
  const time=c.start+elapsed*c.speed;
  const active=c.captions?.find(s=>time>=s.start&&time<s.end);
  if(active)copy(active.text,h*.88,u*.045,'white',true);
  if(brand.logo){
    const logo=brand.logo.el,r=Math.min(w*.18/logo.width,h*.1/logo.height);
    ctx.drawImage(logo,w*.94-logo.width*r,h*.06,logo.width*r,logo.height*r);
  }
  if(brand.name){ctx.font='600 '+u*.032+'px Arial';ctx.fillStyle=brand.color;ctx.shadowColor='black';ctx.shadowBlur=4;ctx.fillText(brand.name,w*.06,h*.09,w*.6)}
  if(c.fade){ctx.globalAlpha=1-Math.min(1,elapsed*5,(duration(c)-elapsed)*5);ctx.fillStyle='#090912';ctx.fillRect(0,0,w,h)}
  ctx.restore();
}
export function dimensions(ratio,res){
  const [x,y]=formats[ratio],scale=res/Math.min(x,y);
  return [Math.round(x*scale/2)*2,Math.round(y*scale/2)*2];
}
export function stopAll(resources){
  for(const a of resources)if(a.el.pause)a.el.pause();
}
export async function play({clips,canvas,brand,music,volume,start,index,engine,signal,output,progress}){
  const audio=engine.audio??=new AudioContext();
  await audio.resume();
  const destination=audio.createMediaStreamDestination();
  const master=audio.createGain();master.connect(destination);
  if(!output)master.connect(audio.destination);
  const sources=new Set();
  function attach(a,level){
    a.node??=audio.createMediaElementSource(a.el);
    a.node.disconnect();const gain=audio.createGain();gain.gain.value=level;a.node.connect(gain);gain.connect(master);sources.add(a);
  }
  let stream,rec,completed,failed;
  const chunks=[];
  const check=()=>{if(signal.aborted)throw Error('Stopped');if(failed)throw failed};
  try{
    if(output){
      if(!window.MediaRecorder||!canvas.captureStream)throw Error('Export requires browser recording support.');
      const mimeType=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].filter(m=>output.res<1080||!m.includes('42E01E')).find(m=>MediaRecorder.isTypeSupported(m));
      if(!mimeType)throw Error('No compatible recorder. Try another browser.');
      stream=canvas.captureStream(30);
      destination.stream.getAudioTracks().forEach(track=>stream.addTrack(track));
      rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:output.small?1600000:output.res===2160?24000000:output.res===1080?8000000:4200000});
      completed=new Promise(resolve=>{rec.onstop=resolve});
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      rec.onerror=()=>{failed=Error('Recording failed. Lower the resolution and retry.')};
    }
    const offset=clips.slice(0,index).reduce((a,c)=>a+duration(c),0)+start;
    if(music){attach(music,volume);music.el.loop=true;await seek(music.el,offset%music.length)}
    for(let i=index;i<clips.length;i++){
      check();
      const c=clips[i],el=c.kind==='video'?c.media.el:null,initial=i===index?start:0;
      if(el){attach(c.media,c.volume);el.playbackRate=c.speed;await seek(el,c.start+initial*c.speed)}
      check();paint(canvas,c,initial,brand);
      if(rec&&i===index)rec.start(1000);
      if(music&&i===index)await music.el.play();
      check();
      if(el)await el.play();
      const begin=performance.now();
      while(true){
        check();
        if(document.hidden)throw Error('Keep the editor visible during playback and export.');
        const elapsed=el?(el.currentTime-c.start)/c.speed:initial+(performance.now()-begin)/1000;
        if(el?.ended||elapsed>=duration(c))break;
        if(performance.now()-begin>duration(c)*1000+15000)throw Error('Playback stalled. Try another source.');
        paint(canvas,c,Math.max(0,elapsed),brand);progress(i,elapsed);
        await new Promise(resolve=>{
          const done=()=>{signal.removeEventListener('abort',done);resolve()};
          signal.addEventListener('abort',done,{once:true});requestAnimationFrame(done);
        });
      }
      el?.pause();
    }
    if(rec){
      rec.stop();await completed;check();
      if(!chunks.length)throw Error('Empty recording. Try a lower resolution.');
      return new Blob(chunks,{type:rec.mimeType});
    }
  }finally{
    if(rec?.state==='recording')rec.stop();
    stream?.getTracks().forEach(track=>track.stop());destination.stream.getTracks().forEach(t=>t.stop());
    for(const a of sources){a.el.pause();a.node.disconnect()}
    master.disconnect();
  }
}

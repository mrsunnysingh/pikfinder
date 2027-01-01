import drawing from './motion.js?raw';

let loader;
export function loadPlayer(){
 if(customElements.get('hyperframes-player'))return Promise.resolve();
 if(!loader)loader=new Promise((ok,fail)=>{
   const script=document.createElement('script');
   script.src='/video-vendor/hyperframes-player.global.js';
   script.onload=()=>customElements.get('hyperframes-player')?ok():fail(Error('No player'));
   script.onerror=fail;
   document.head.append(script);
 });
 return loader;
}

export function composition(rows,width,height,external=false){
  const frames=rows.map(({layout,paper,ink,accent,label,num,sub,text,size,y,seconds})=>({layout,paper,ink,accent,label,num,sub,text,size,y,seconds:seconds||3}));
  const total=frames.reduce((s,f)=>s+f.seconds,0);
  const data=JSON.stringify(frames).replaceAll('<','\\u003c');
  const gsap=external?'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js':location.origin+'/video-vendor/gsap.min.js';
  return '<!doctype html><html><head><meta charset="utf-8"><title>PikFinder motion</title>'+
    '<style>*{margin:0}body{overflow:hidden}canvas{display:block}</style></head><body>'+
    '<div id="pf" data-composition-id="pf" data-start="0" data-width="'+width+'" data-height="'+height+'" data-duration="'+total+'" style="width:'+width+'px;height:'+height+'px">'+
    '<canvas class="clip" id="art" data-start="0" data-duration="'+total+'" data-track-index="0" width="'+width+'" height="'+height+'"></canvas></div>'+
    '<script src="'+gsap+'"></script><script>(function(){'+drawing.replace('export function paintMotion','function paintMotion')+
    'const scenes='+data+';'+
    'const canvas=document.getElementById("art"),ctx=canvas.getContext("2d");'+
    'const clock={time:0};function draw(){let time=clock.time;for(const s of scenes){if(time<s.seconds||s===scenes.at(-1)){paintMotion(ctx,canvas.width,canvas.height,s,time/s.seconds);break}time-=s.seconds}}'+
    'draw();const tl=gsap.timeline({paused:true});tl.to(clock,{time:'+total+',duration:'+total+',ease:"none",onUpdate:draw});'+
    'window.__timelines=window.__timelines||{};window.__timelines.pf=tl;})();</script></body></html>';
}
export async function downloadProject(rows,w,h){
  const Zip=(await import('jszip')).default,zip=new Zip();
  zip.file('index.html',composition(rows,w,h,true));
  zip.file('README.txt','PikFinder motion titles for HyperFrames. Edit the scenes array in index.html. GSAP loads from jsDelivr. In this folder run npx hyperframes preview or npx hyperframes render. This project includes motion titles only.');
  const a=document.createElement('a');a.href=URL.createObjectURL(await zip.generateAsync({type:'blob'}));a.download='PikFinder-HyperFrames.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

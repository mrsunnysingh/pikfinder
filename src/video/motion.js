export function paintMotion(c,w,h,d,t){
  const {layout,paper,ink,accent,label,text,num,sub}=d;
  const u=Math.min(w,h),tau=Math.PI*2,p=Math.max(0,Math.min(1,t)),ease=1-(1-Math.min(1,p*5))**4;
  function box(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b)}
  function disc(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  function type(str,x,y,size,col,max,align='center',font='bold @px Arial'){
    c.font=font.replace('@',size);c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(str,x,y,max);
  }
  c.save();box(0,0,w,h,paper);c.save();c.translate(w*.5,h*.39);
  if(layout==='bloom'){
    c.rotate(p*.86);const r=u*(.16+.02*Math.sin(p*tau));
    for(let i=0;i<12;i++){c.rotate(tau/12);c.beginPath();c.ellipse(0,-r,r*.42,r,0,0,tau);c.fillStyle=accent;c.fill()}
    disc(0,0,u*.085,ink);disc(u*.025,-u*.028,u*.013,paper);
  }else if(layout==='orbit'){
    for(let i=0;i<22;i++){
      c.beginPath();c.ellipse(0,0,u*.37,u*(.025+i*.012),i*.084+p*1.3,0,tau);
      c.lineWidth=u*.004;c.strokeStyle=accent;c.stroke();
    }
    disc(u*.28*Math.cos(tau*p),u*.27*Math.sin(tau*p),u*.057,ink);
  }else if(layout==='dune'){
    const g=c.createLinearGradient(0,-h*.35,0,h*.24);g.addColorStop(0,paper);g.addColorStop(1,accent);
    box(-w/2,-h*.35,w,h*.64,g);disc(u*(.18-p*.11),-h*.074,u*.142,ink);
    for(let i=0;i<5;i++){
      c.beginPath();c.moveTo(-w/2,h*.34);
      for(let a=0;a<=120;a++)c.lineTo((a/120-.5)*w,h*(i*.05+.065*Math.sin(a/22+i*1.7+p*1.7)));
      c.lineTo(w/2,h*.34);c.closePath();c.globalAlpha=.35+i*.16;c.fillStyle=paper;c.fill();
    }
  }else if(layout==='type'){
    c.rotate(-.13);box(-w,-u*.21,w*2,u*.42,accent);
    for(let j=-3;j<4;j++)type(num+' /',u*(j*.6-p*.6),0,u*.34,paper,u*.54);
  }else if(layout==='stack'){
    for(let i=3;i>=0;i--){
      c.save();c.rotate((i-1.5)*(.26+.13*Math.sin(p*tau)));c.translate((i-1.5)*u*.083,0);
      box(-u*.225,-u*.255,u*.45,u*.51,i%2?accent:ink);
      box(-u*.203,-u*.235,u*.406,u*.38,paper);disc(-u*.044,-u*.077,u*.13,accent);
      for(let j=0;j<10;j++)box(-u*.16+j*u*.034,u*.18,u*.016,u*.039,paper);c.restore();
    }
  }else if(layout==='burst'){
    c.rotate(p*.47);c.beginPath();
    for(let i=0;i<40;i++){const a=tau*i/40,r=(i%2?.223:.325)*u;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
    c.closePath();c.fillStyle=accent;c.fill();c.rotate(-p*.47-.14);type(sub,0,0,u*.143,paper,u*.42);
  }else if(layout==='vinyl'){
    disc(0,0,u*.31,ink);c.rotate(p*tau);
    for(let i=0;i<18;i++){c.beginPath();c.arc(0,0,u*(.145+i*.009),0,tau);c.strokeStyle=paper;c.lineWidth=u*.002;c.stroke()}
    disc(0,0,u*.14,accent);disc(0,0,u*.024,paper);box(-u*.01,-u*.122,u*.02,u*.055,paper);
  }else{
    for(let i=0;i<9;i++)for(let j=0;j<7;j++){
      const r=Math.sin(i*.68+j*.52+p*tau),a=u*.083,b=a*(.2+.78*Math.abs(r));
      box((i-4)*a-b/2,(j-3)*a-b/2,b,b,r>0?accent:ink);
    }
  }
  c.restore();
  type(label,w*.066,h*.069,u*.032,ink,w*.69,'left','bold @px monospace');
  type(num,w*.93,h*.069,u*.034,ink,w*.15,'right');
  const rows=text.trim().split('\n'),serif=['bloom','dune','stack'].includes(layout);
  const size=Math.min(u*.14*(d.size||7)/7,h*.22/rows.length);
  c.save();c.globalAlpha=.15+.85*ease;
  const center=h*(.74+((d.y??50)-50)/320);
  rows.forEach((s,i)=>type(s,w/2,center+(i-(rows.length-1)/2)*size+(1-ease)*u*.09,size,ink,w*.87,'center',serif?'italic @px Georgia':'900 @px Arial'));
  c.restore();
  box(w*.066,h*.905,w*.868,u*.002,ink);box(w*.066,h*.905,w*.868*p,u*.009,accent);
  type(sub,w*.066,h*.949,u*.028,ink,w*.82,'left','bold @px monospace');c.restore();
}

import {designs,frame} from './bioDesign';
export const labels={
  en:['Marriage Biodata','Full name','Date of birth','Height','City','Mother tongue','Religion / community','Education','Occupation','Annual income','Father','Mother','Siblings','Family details','Phone / email','Personal details','Education & work','Family & contact','Photo','Remove','Download PDF','Pay ₹49 & download','Clear','Design','Live preview'],
  hi:['विवाह परिचय पत्र','पूरा नाम','जन्म तिथि','कद','शहर','मातृभाषा','धर्म / समुदाय','शिक्षा','व्यवसाय','वार्षिक आय','पिता','माता','भाई-बहन','परिवार का विवरण','फ़ोन / ईमेल','व्यक्तिगत विवरण','शिक्षा और कार्य','परिवार और संपर्क','फ़ोटो','हटाएँ','पीडीएफ डाउनलोड करें','₹49 देकर डाउनलोड करें','साफ़ करें','डिज़ाइन','पूर्वावलोकन'],
  pa:['ਵਿਆਹ ਲਈ ਬਾਇਓਡਾਟਾ','ਪੂਰਾ ਨਾਮ','ਜਨਮ ਮਿਤੀ','ਕੱਦ','ਸ਼ਹਿਰ','ਮਾਂ ਬੋਲੀ','ਧਰਮ / ਭਾਈਚਾਰਾ','ਸਿੱਖਿਆ','ਕਿੱਤਾ','ਸਾਲਾਨਾ ਆਮਦਨ','ਪਿਤਾ','ਮਾਤਾ','ਭੈਣ-ਭਰਾ','ਪਰਿਵਾਰ ਦਾ ਵੇਰਵਾ','ਫ਼ੋਨ / ਈਮੇਲ','ਨਿੱਜੀ ਵੇਰਵੇ','ਸਿੱਖਿਆ ਅਤੇ ਕੰਮ','ਪਰਿਵਾਰ ਅਤੇ ਸੰਪਰਕ','ਫ਼ੋਟੋ','ਹਟਾਓ','ਪੀਡੀਐੱਫ ਡਾਊਨਲੋਡ ਕਰੋ','₹49 ਦੇ ਕੇ ਡਾਊਨਲੋਡ ਕਰੋ','ਸਾਫ਼ ਕਰੋ','ਡਿਜ਼ਾਈਨ','ਝਲਕ']
};
export const groups=[[14,1,2,3,4,5,6],[15,7,8,9],[16,10,11,12,13]];
const fonts='"Noto Sans Devanagari", "Noto Sans Gurmukhi", Arial, sans-serif';
export async function readyFonts(){
  const loaded=await Promise.all([['Devanagari','विवाह'],['Gurmukhi','ਵਿਆਹ']].flatMap(([family,sample])=>[400,700].map(weight=>document.fonts.load(weight+' 32px "Noto Sans '+family+'"',sample))));
  if(loaded.some(a=>!a.length))throw Error('Script fonts unavailable. Reconnect and reload before exporting.');
}
export function draw(canvas,{lang,values,design,photo},preview){
  canvas.width=1240;canvas.height=1754;
  const c=canvas.getContext('2d'),l=labels[lang];
  const [,paper,ink,gold]=designs[design];
  const line=(x,y,a,b,t,color)=>{c.strokeStyle=color;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()};
  const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  c.fillStyle=paper;c.fillRect(0,0,1240,1754);
  if(preview||design<3)frame(design,line,dot);
  function print(str,x,y,width,size,bold=false,align='left',color=ink){
    c.font=(bold?'700 ':'400 ')+size+'px '+fonts;
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.fillText(str,x,y,width);
  }
  const center=photo?480:620, width=photo?720:1000;
  print(l[0],center,175,width,36,true,'center');
  line(center-65,218,center+65,218,3,gold);
  print(values[1]?.trim()||l[1],center,305,width,64,true,'center');
  if(photo){
    const r=Math.max(220/photo.width,264/photo.height),w=220/r,h=264/r;
    c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(888,110,236,280);
    c.drawImage(photo,(photo.width-w)/2,(photo.height-h)/2,w,h,896,118,220,264);
  }
  const sections=groups.map(([title,...ids])=>[title,ids.filter(k=>k!==1&&values[k]?.trim())]).filter(([,ids])=>ids.length||(!values[1]?.trim()&&preview));
  let y=454;
  for(const [title,ids] of sections){
    line(106,y,1134,y,2,gold);
    print(l[title],110,y+50,1000,34,true);y+=116;
    for(const k of ids){
      print(l[k],112,y,330,29,true);
      const value=values[k].trim();
      c.font='400 32px '+fonts;
      let split=-1;
      if(c.measureText(value).width>626)split=value.indexOf(' ',Math.floor(value.length*.38));
      if(split>0&&split<value.length*.78){
        print(value.slice(0,split),474,y-18,650,28);
        print(value.slice(split+1),474,y+18,650,28);
      }else print(value,474,y,650,32);
      y+=66;
    }
    y+=16;
  }
  if(preview&&design>=3){
    c.save();c.translate(620,870);c.rotate(-.5);c.globalAlpha=.13;
    print('PREVIEW',0,0,980,170,true,'center');c.restore();
  }
}

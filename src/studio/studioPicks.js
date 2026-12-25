const ink='#14251e', paper='#fff8e9', lime='#deff69', blue='#223cdb', black='#131316';
const text=(text,x,y,size,color,weight=600,font='Inter',align='left',spacing=0)=>({
  type:'text',text,x,y,size,color,weight,font,align,spacing,lineHeight:1.08,opacity:1
});
const label=(t,x,y,c)=>text(t,x,y,24,c,650,'Inter','left',2);
const box=(x,y,w,h,color,radius=0)=>({type:'rect',x,y,w,h,color,radius,opacity:1});
const disc=(x,y,d,c)=>({...box(x,y,d,d,c),type:'ellipse'});
const photo=(id,x,y,d)=>({type:'image',src:'/demos/'+id+'.jpg',name:'Cover photo',x,y,w:d,h:d,opacity:1,adjust:{brightness:100,contrast:100,saturation:100,blur:0},imgStyle:{rotate:0,flipH:false,flipV:false,radius:0,shadow:0}});
const design=(name,cat,color,layers,h=1080,w=1080)=>({
  name,cat,group:'Studio picks',featured:true,presetId:'custom',custom:{w,h},bg:{type:'solid',color},layers
});
export const studioPicks=[
  design('Coastal escape / Travel','marketing','#f6f0dd',[
    label('FIELD NOTES    /    01',58,47,ink),label('ITALY',908,47,ink),
    text('Amalfi',48,94,192,ink,400,'Georgia'),photo('terrace',56,330,968),
    box(56,1190,968,110,ink),text('Plan a week on the coast',92,1225,32,paper),text('View trips  +',770,1225,31,paper)
  ],1350),
  design('Forma / Design workshop','business',ink,[
    label('FORMA    /    WORKSHOP',56,52,lime),label('LIVE',930,52,lime),
    text('Design',42,130,170,paper,750),text('systems',42,299,170,paper,750),
    ...Array.from({length:6},(_,i)=>disc(55+125*i,514,325,i%2?lime:'#56876b')),
    box(56,893,966,2,'#709584'),text('Build a shared visual language',56,940,36,paper,500),
    text('Join us  +',853,944,30,lime)
  ]),
  design('Amber / Fragrance launch','marketing','#301d14',[
    photo('amber',0,0,1080),text('Ambre',540,22,106,'#351905',400,'Georgia','center'),
    box(0,959,1080,121,'#301d14'),label('EAU DE PARFUM',54,1004,paper),label('DISCOVER   +',811,1004,paper)
  ]),
  design('In bloom / Editorial','social','#fdf0ce',[
    text('In bloom',42,22,151,'#9a2e16',400,'Georgia'),photo('poppy',52,225,792),
    box(844,225,182,792,'#e94a1b'),disc(877,257,115,'#fdf0ce'),
    text('01',935,910,54,paper,500,'Inter','center')
  ]),
  design('Signal / Product release','business',blue,[
    label('SIGNAL   /   PRODUCT UPDATE',56,54,paper),
    ...Array.from({length:5},(_,i)=>box(56+i*101,220-i*22,83,230+i*22,lime,40)),
    text('Meet the',48,515,134,paper,700),text('new inbox.',48,657,134,paper,700),
    box(57,900,327,96,paper,48),text('See the demo',100,929,32,blue)
  ]),
  design('Ocean / Travel story','social','#092833',[
    label('THE SLOW GUIDE',60,98,paper),text('After',48,237,187,paper,400,'Georgia'),
    text('the tide',48,427,187,paper,400,'Georgia'),photo('tide',0,680,1080),
    box(60,1550,425,110,paper,55),text('Read the story',120,1581,40,ink),
    label('ICELAND   /   VOL. 02',62,1800,paper)
  ],1920),
  design('Open roles / Hiring','business','#efeee8',[
    label('ATLAS    /    CAREERS',56,52,black),disc(911,54,111,'#ec5228'),
    text('Join our',42,179,156,black,700),text('studio.',42,330,156,black,700),
    box(54,571,972,3,black),text('Product Designer',56,618,58,black,500),
    label('REMOTE    /    FULL TIME',60,728,black),box(54,874,972,146,black,20),
    text('Explore the role',96,917,45,paper),text('+',924,900,70,lime)
  ]),
  design('Index / Webinar cover','marketing','#e8e6fd',[
    label('INDEX    /    WEBINAR',65,56,blue),text('Better',55,168,132,black,700),
    text('briefs.',55,299,132,black,700),text('A live session for creative teams',64,505,36,black,500),
    box(65,679,355,94,blue,47),text('Reserve a seat',111,707,34,paper),
    ...Array.from({length:5},(_,i)=>disc(916,70+i*86,414,i%2?'#9585ff':blue))
  ],900,1440)
];

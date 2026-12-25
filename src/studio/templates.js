import {studioPicks} from './studioPicks';

export const TEMPLATE_CATEGORIES=[
  {id:'all',label:'All'}, {id:'social',label:'Social'}, {id:'marketing',label:'Marketing'},
  {id:'business',label:'Business'}, {id:'story',label:'Stories'}, {id:'wide',label:'Wide'}
];
const palettes=[
  ['#111e1b','#f7f6df','#d1fa63'],['#fbf1e6','#382220','#ed6a43'],
  ['#172d8b','#f8f6ff','#b7daff'],['#f5cbd6','#40192a','#b83e53'],
  ['#f4f2ea','#16202d','#4864e9'],['#3e1d54','#ffe8ca','#ffae6a']
];
function txt(text,x,y,size,color,width,weight=650,font='Inter',align='left'){
  const units=Array.from(text).reduce((n,c)=>n+(/[ilI.,'! 1]/.test(c)?.32:/[MWmw@]/.test(c)?.98:/[A-Z0-9]/.test(c)?.74:.59),0);
  return {type:'text',text,x,y,size:Math.min(size,Math.floor(width/units)),color,weight,font,align,spacing:0,lineHeight:1.1,opacity:1};
}
const rect=(x,y,w,h,color,radius=0)=>({type:'rect',x,y,w,h,color,radius,opacity:1});
const dot=(x,y,d,c)=>({...rect(x,y,d,d,c),type:'ellipse'});
const photo=(id,x,y,d)=>({type:'image',src:'/demos/'+id+'.jpg',name:'Cover photo',x,y,w:d,h:d,opacity:1,adjust:{brightness:100,contrast:100,saturation:100,blur:0},imgStyle:{rotate:0,flipH:false,flipV:false,shadow:0,radius:0}});
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const series=[
 ['Launch campaigns','marketing',1080,1080,[
 'Product launch|Something|new.|First look at the spring collection|Shop new arrivals',
 'Studio opening|Doors|open.|A new space for independent makers|Visit the studio',
 'Early access|Meet your|next tool.|A private preview for small teams|Join the waitlist',
 'Store update|Back in|stock.|The essentials you asked us to bring back|Browse the edit',
 'Seasonal sale|Last|chance.|Selected pieces through Sunday|Shop the sale']],
 ['Travel posters','marketing',1080,1350,[
 'Coastal stays|The Italian|coast|Four nights on the Amalfi Coast|Explore stays|terrace',
 'Island guides|Black sand|beaches|A field guide to southern Iceland|Read the guide|tide',
 'Garden tours|Spring in|Provence|Wildflowers and quiet villages|Plan a trip|poppy',
 'Hotel edit|Slow|Sundays|A weekend above the Mediterranean|Reserve a room|terrace',
 'Surf trips|Follow the|swell|Small group trips on the Atlantic|Find dates|tide']],
 ['Design notes','social',1080,1080,[
 'Type tips|Less type.|More space.|Start with one font and two weights.|Save this tip',
 'Brand notes|Color is|context.|Test your palette on real products.|Keep for later',
 'Process|Show the|first draft.|Ask one clear question before polishing.|Share with a team',
 'Photography|Find the|light.|Turn off the flash and face a window.|Try it today',
 'Freelance|Write the|scope.|Agree on revisions before you begin.|Save for later']],
 ['Hiring & careers','business',1080,1350,[
 'Design team|Visual|Designer|Full time / Remote|View role',
 'Engineering|Frontend|Developer|Hybrid / Chandigarh|Apply now',
 'Brand team|Content|Strategist|Contract / Remote|Send portfolio',
 'Operations|Project|Manager|Full time / Bengaluru|Meet the team',
 'Partnerships|Sales|Associate|Full time / Mumbai|Explore careers']],
 ['Product stories','story',1080,1920,[
 'Fragrance|After|hours|Amber, cedar and a hint of spice.|Discover the scent|amber',
 'Botanicals|Freshly|picked|Seasonal stems for your table.|Order flowers|poppy',
 'Fine prints|Salt &|stone|Ocean prints on archival paper.|See the prints|tide',
 'Interior edit|Sunlit|spaces|Natural textures and warm neutrals.|Explore rooms|terrace',
 'Beauty edit|A daily|ritual|A little time for yourself.|Explore the range|amber']],
 ['Live sessions','wide',1600,900,[
 'CRM workshop|Cleaner|pipelines|A practical Zoho CRM workshop|Register free',
 'Online class|Better|photos|Lighting a product with one window|Save a seat',
 'Portfolio review|Design|critique|Bring a project for live feedback|Join live',
 'Operations|Automate|follow-ups|Build your first workflow in an hour|Book a seat',
 'Masterclass|Brand|strategy|Position a business in a crowded market|Sign up']],
 ['Community events','social',1080,1350,[
 'Music|Open mic|night|Saturday / 7 PM / The Courtyard|Get tickets',
 'Local makers|Sunday|market|Handmade pieces and fresh coffee|Plan a visit',
 'Creative club|Sketch|walk|Bring a pencil and a pocket notebook|Join the walk',
 'Culture|Film|club|An evening of independent shorts|Reserve a spot',
 'Gallery|Open|studios|Meet local artists in their workspaces|Get directions']],
 ['Reports & covers','business',1200,1500,[
 'Annual report|Year in|review|Performance, people and priorities|Annual edition',
 'Client proposal|Project|proposal|Scope, deliverables and timeline|Prepared for review',
 'Case study|From lead|to sale|A CRM implementation case study|Client stories',
 'Strategy|Market|outlook|Trends shaping the year ahead|Research series',
 'Brand book|Visual|identity|Logo, color and typography guidelines|Brand standards']],
 ['Social stories','story',1080,1920,[
 'Live Q&A|Ask me|anything|What would you like to learn next?|Send a question',
 'New episode|Studio|talks|The people behind independent brands|Listen now',
 'Creative brief|Weekly|challenge|Design a poster with just two colors|Share your work',
 'Newsletter|Sunday|letters|A short read for curious creatives|Subscribe',
 'Community|Your|feedback|Help shape our next release|Take the survey']],
 ['Channel covers','wide',1600,900,[
 'Photo tutorial|Shoot in|daylight|A simple guide to product photos|Watch tutorial|amber',
 'Travel diary|On the|coast|A weekend in southern Italy|Watch the film|terrace',
 'Wall art|Ocean|studies|A collection of aerial photographs|Explore prints|tide',
 'Nature journal|Wildflower|season|Inside a botanical photo shoot|View the story|poppy',
 'Hospitality|Stay a|little longer|A guide to independent hotels|Read the edit|terrace']],
 ['Offers & vouchers','marketing',1080,1080,[
 'Gift card|A little|thank you|A gift for someone special|Redeem online',
 'First order|Welcome|offer|A saving on your first purchase|Use code HELLO',
 'Consulting|Free CRM|audit|Review your lead follow-up process|Book a call',
 'Referral|Bring a|friend|Enjoy a shared workshop session|Invite someone',
 'Members|Private|sale|Early shopping for our members|Unlock access']],
 ['Milestones','social',1080,1080,[
 'Community|Thank|you!|For showing up and sharing your work.|With gratitude',
 'Anniversary|One year|together|Celebrating the people who built this.|Our story',
 'New client|Welcome|aboard|The start of a new partnership.|Meet the team',
 'Open source|Now|available|Our design toolkit is ready to share.|Get the files',
 'Creators|Featured|artist|Discover this month’s creative voice.|Explore the work']]
];

function build([group,cat,w,h],k,row,i){
  const [name,a,b,sub,cta,img]=row.split('|');
  const [bg,fg,accent]=palettes[(k+i)%palettes.length];
  const layers=[];
  const add=(...items)=>layers.push(...items);
  const t=(v,x,y,size,width=w-x-60,color=fg,weight=650,font='Inter')=>txt(v,x,y,size,color,width,weight,font);
  const tag=(y=55)=>t(name.toUpperCase(),60,y,28,w-250);
  const title=(y,size,width,font='Inter')=>[t(a,53,y,size,width,fg,750,font),t(b,53,y+size*1.04,size,width,fg,750,font)];
  const pill=(x,y,width)=>[rect(x,y,width,92,fg,46),txt(cta,x+width/2,y+28,30,bg,width-55,650,'Inter','center')];
  const index=String(i+1).padStart(2,'0');
  switch(k){
    case 0:add(tag(),dot(930,43,84,accent),...title(145,150,965),...many(7,n=>rect(60+n*139,503+(n%3)*45,123,285-(n%3)*45,accent,61)),t(sub,60,833,36),...pill(60,931,460));break;
    case 1:add(photo(img,0,0,1080),rect(0,855,1080,495,bg),rect(60,815,400,82,fg,8),t(name.toUpperCase(),85,839,25,350,bg),...title(927,114,960,'Georgia'),t(sub,60,1243,32,620),...pill(711,1212,310));break;
    case 2:add(tag(),t(index,877,34,75,148),rect(60,146,960,3,fg),dot(60,222,92,accent),dot(168,222,92,accent),...title(362,141,960),t(sub,60,751,44),rect(60,912,960,2,fg),t(cta,60,961,31));break;
    case 3:add(rect(0,0,1080,486,accent),...many(4,n=>dot(60+220*n,72,341,n%2?fg:bg)),tag(550),...title(652,145,960),t(sub,60,1010,36),...pill(60,1198,434),t('+',899,1158,130,120));break;
    case 4:add(tag(136),...title(263,146,958,'Georgia'),photo(img,60,628,960),t(sub,60,1630,35,960),...pill(60,1720,450));break;
    case 5:add(tag(),...title(160,150,887),t(sub,60,546,42,878),...pill(60,728,410),...many(6,n=>rect(1000+n*87,65+n*43,74,761-n*86,accent,36)));break;
    case 6:add(rect(47,48,986,1254,fg,34),rect(50,51,980,1248,bg,32),t(name.toUpperCase(),105,114,30),...many(4,n=>dot(120+n*193,245,263,n%2?accent:fg)),t(a,95,630,133,865),t(b,95,780,133,865),t(sub,105,1020,35,870),t(cta,105,1183,36));break;
    case 7:add(tag(),t(index,950,40,80,175),rect(60,155,1080,3,fg),...title(255,160,1060,'Georgia'),t(sub,60,678,41,1060),...many(5,n=>rect(60+n*216,1050-60*n,214,246+60*n,accent,6)),t(cta,60,1371,37));break;
    case 8:add(tag(156),...many(5,n=>dot(62+n*82,340+n*79,622-n*76,n%2?bg:accent)),...title(1075,154,959),t(sub,60,1490,40),...pill(60,1661,484));break;
    case 9:add(photo(img,700,0,900),rect(0,0,730,900,bg),tag(),...title(195,125,625,'Georgia'),t(sub,60,555,36,613),...pill(60,741,370));break;
    case 10:add(rect(50,50,980,980,fg,38),rect(54,54,972,972,bg,34),t(name.toUpperCase(),102,107,27),...title(221,131,903),t(sub,103,606,38,840),...many(20,n=>rect(94+n*45,754,24,3,fg)),dot(15,715,80,bg),dot(987,715,80,bg),t(cta,107,862,41,678),dot(837,824,126,accent));break;
    case 11:add(tag(),...many(3,n=>rect(60+n*322,185,302,288,n===1?fg:accent,n===i%3?151:16)),...title(519,125,946,'Georgia'),t(sub,60,841,38),t(cta,60,994,29));break;
  }
  return {id:'desk-'+k+'-'+i,name,group,cat,presetId:'custom',custom:{w,h},bg:{type:'solid',color:bg},layers,featured:true};
}
export const TEMPLATES=[...studioPicks,...series.flatMap((set,k)=>set[4].map((row,i)=>build(set,k,row,i)))];

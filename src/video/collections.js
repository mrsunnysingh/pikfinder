export const collections=[
 ['bloom','Soft Bloom','Lifestyle','ffe0e7 411132 ff5637','A softer\nSunday|Flowers first|Take it slow','THE SUNDAY EDIT'],
 ['type','Drop 01','Fashion','19191c fff9ef daff42','New season|Limited\nrelease|Shop the drop','LOOKBOOK / SS27'],
 ['dune','Afterglow','Travel','322655 fff2bd ff7856','Golden hour|Along the\nridge|Stay a little\nlonger','TRAVEL NOTES'],
 ['stack','Paper Trail','Portfolio','c8dfed 1e3053 fc6a42','Selected\nwork|Behind the\nbrief|Let’s create','DESIGN ARCHIVE'],
 ['burst','Flash Sale','Business','4923c4 fff6e7 ffca58','Weekend\nsale|Your favourites|Shop now','20% OFF'],
 ['orbit','Orbit','Business','111526 f6f6fc a296ff','Meet Nova|Less noise.\nMore focus.|Join the beta','PRODUCT LAUNCH'],
 ['vinyl','On Record','Lifestyle','f3ae35 251d2b ef5043','Studio diary|Side A|More soon','CREATOR SERIES'],
 ['pixels','Signal','Portfolio','111e19 f5f2d8 49efaa','Build in\npublic|From idea\nto launch|Follow along','WORK IN PROGRESS'],
 ['dune','Blue Hour','Travel','152854 fff4df 84ceff','The north|One more\nsummit|Until next time','FIELD JOURNAL'],
 ['bloom','Matcha Club','Business','e5f1c4 142f2c 4d9d57','Matcha club|Freshly\nwhisked|Visit us','CAFE SPECIALS'],
 ['type','Monochrome','Fashion','f7f4ed 19191d 19191d','Quiet luxury|Everyday\nessentials|Discover more','STUDIO COLLECTION'],
 ['stack','Postcards','Travel','fff3cf 443059 e36566','Postcards|From the\ncoast|Save this trip','WEEKEND GUIDE']
].map(([layout,name,category,colors,lines,sub],id)=>{
 const [paper,ink,accent]=colors.split(' ').map(s=>'#'+s);
 return {id,name,category,pro:id>=4,scenes:lines.split('|').map((text,i)=>({
   layout,paper,ink,accent,label:name.toUpperCase(),num:'0'+(i+1),sub,text,pro:id>=4
 }))};
});

export const plans=[
 ['Autumn postcard','16:9','Wind','autumn leaves|walking boots|friends city walk|street cafe|tram window|city sunset',[2,1,1.5,1,1.5,3],'October in Prague','Until next time'],
 ['Weekend in Manali','9:16','Waves','mountain highway|car window mountains|pine forest|hot tea|mountain hiking|snow peaks|bonfire',[1.6,.8,.8,.8,1.6,2.4,2],'48 hours in Manali','Save this getaway'],
 ['Save the date','9:16','Wind','marigold flowers|wedding rings|indian wedding couple|wedding palace|wedding lights',[2,1.5,3,2,3.5],'Aanya & Kabir','14 February · Jaipur'],
 ['Birthday rewind','9:16','Camera','birthday balloons|friends laughing|polaroid friends|birthday cake|birthday candles|group hug',[1.5,1,1,1,1.5,3],'Happy birthday, Riya','Here’s to 25'],
 ['Café launch','9:16','Rain','coffee shop entrance|espresso pouring|croissant|latte art|cafe interior',[2,1,1,1.5,3],'Now brewing','Sector 17 · Open daily'],
 ['Sneaker drop','9:16','Whoosh','white sneaker|shoe details|tying sneakers|street fashion shoes|sneaker collection',[1.5,.75,.75,1.5,2.5],'The daily pair','Shop the drop'],
 ['Apartment tour','16:9','Wind','modern building|living room|modern kitchen|master bedroom|apartment balcony',[2,2,1.5,1.5,3],'2 BHK · Mohali','Message for a tour'],
 ['Fitness progress','9:16','Impact','gym shoes|gym warmup|barbell|weight lifting|gym athlete',[1,.75,.75,1.5,2],'Day one','Day 30 · Keep going'], 
 ['Bakery menu','9:16','Camera','fresh bread|chocolate cake|coffee cup|pastry box',[2,1.5,1.5,3],'Fresh from the oven','Order by 6 PM'],
 ['Mountain retreat','16:9','Wind','mountain landscape|forest cabin|hotel room|mountain sunset',[3,2,2,3],'A quieter weekend','Book your stay'],
 ['Open house','9:16','Whoosh','living room|apartment decor|kitchen island|bedroom',[2,1,1,3],'Open house','Sunday · 11 AM'],
 ['New collection','9:16','Camera','running shoes|sneaker sole|running track|athletic shoes',[2,1,1,2],'Made to move','Explore the collection'],
 ['Tiffin service','9:16','Camera','indian thali|fresh roti|dal tadka|seasonal sabzi|packed lunch box',[2,1,1,1,3],'Ghar ka lunch · ₹99','Order by 10 AM'],
 ['Bridal jewellery','9:16','Wind','gold necklace|gold bangles|bridal earrings|indian bride jewellery|jewellery boutique',[2.5,1.5,1.5,2,3.5],'The bridal edit','Book a private fitting']
].map(([name,ratio,sound,list,times,first,last],id)=>({id,name,ratio,sound,shots:list.split('|'),times,first,last}));

const covers=['1470770841072-f978cf4d019e','1464822759023-fed622ff2c3b','1519741497674-611481863552','1464349095431-e9a21285b5f3','1442512595331-e89e73853f31','1542291026-7eec264c27ff','1600210492486-724fe5c67fb0','1534438327276-14e5300c3a48'];
covers.push(covers[3],covers[1],covers[6],covers[5],'1585937421612-70a008356fbe','1515562141207-7a88fb7ce338');
export const photo=(id,w=480)=>'https://images.unsplash.com/photo-'+id+'?w='+w+'&fit=crop&auto=format&q=82';
export const cover=p=>photo(covers[p.id]);
export const looks=['journal','bold','invitation','journal','invitation','bold','journal','bold','invitation','journal','bold','bold','tiffin','heirloom'];
export const sample=p=>photo(covers[p.id],1440);

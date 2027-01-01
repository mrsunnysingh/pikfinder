export const designs=[
  ['Pearl','#fffdf8','#553930','#b69660'],
  ['Sage','#f6faf5','#224b40','#688579'],
  ['Ink','#fafaff','#23335b','#657baa'],
  ['Rajwada','#fff6ea','#811d39','#ba8236'],
  ['Lotus','#fff6f8','#833950','#c27787'],
  ['Jade','#f4fbf7','#114b41','#a18140'],
  ['Midnight','#f6f8ff','#182d56','#997136'],
  ['Marigold','#fff9e6','#85411c','#d08b21']
];
// Coordinates on a 1240 by 1754 page. Keep decoration outside the content.
export function frame(id,line,dot){
  const [, ,ink,gold]=designs[id];
  const box=(m,w,c)=>{
    const r=1240-m,b=1754-m;
    line(m,m,r,m,w,c);line(r,m,r,b,w,c);line(r,b,m,b,w,c);line(m,b,m,m,w,c);
  };
  box(38,id>=3?5:2,ink);
  if(id!==0)box(51,2,gold);
  if(id===0)return;
  for(const x of [0,1240])for(const y of [0,1754]){
    const X=a=>x?x-a:a,Y=a=>y?y-a:a;
    const stroke=(a,b,c,d,w,color)=>line(X(a),Y(b),X(c),Y(d),w,color);
    const bead=(a,b,r,c)=>dot(X(a),Y(b),r,c);
    if(id===1||id===4){
      for(let k=0;k<(id===4?12:3);k++){
        const a=k*Math.PI/6;
        bead(60+24*Math.cos(a),60+24*Math.sin(a),id===4?10:6,gold);
      }
      bead(60,60,14,ink);
    }else if(id===2||id===6){
      for(let k=0;k<(id===6?5:1);k++)stroke(28,85+k*13,85+k*13,28,5,k%2?ink:gold);
    }else if(id===3){
      for(let k=0;k<8;k++){stroke(26,26+k*9,98-k*9,26,3,gold);bead(44,115+k*18,5,ink);bead(115+k*18,44,5,ink)}
    }else if(id===5){
      for(let k=0;k<12;k++){bead(52,62+k*16,8-k*.43,ink);bead(62+k*16,52,8-k*.43,gold)}
    }else{
      for(let k=0;k<24;k++){const a=k*Math.PI/12;stroke(59,59,59+40*Math.cos(a),59+40*Math.sin(a),6,gold)}
      bead(59,59,17,ink);
    }
  }
  if(id>=3)for(const y of [51,1703])for(let k=-5;k<=5;k++)dot(620+k*22,y,10-Math.abs(k),k%2?gold:ink);
}

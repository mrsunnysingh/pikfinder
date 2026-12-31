import assert from 'node:assert/strict';
import {framesFor,sizes} from '../src/lib/socialFrames.js';
for(const format of [0,1])for(const count of [2,3,10])for(const zoom of [1,2.5]){
  const frames=framesFor(5300,1900,{mode:'carousel',format,count,x:0.65,y:0.1,zoom});
  assert.equal(frames.length,count);
  for(const [i,f] of frames.entries()){
    assert.ok(f.sx>=0 && f.sy>=0 && f.sx+f.sw<=5300.001 && f.sy+f.sh<=1900.001);
    if(i)assert.ok(Math.abs(frames[i-1].sx+f.sw-f.sx)<1e-6);
  }
}
const all=framesFor(2000,1200,{mode:'social',selected:sizes.map(s=>s.name),x:.5,y:.5,zoom:1});
assert.equal(all.length,5);
for(const f of all)assert.ok(Math.abs(f.sw/f.sh-f.w/f.h)<1e-6);

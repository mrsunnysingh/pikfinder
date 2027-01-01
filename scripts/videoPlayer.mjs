// Copy the official browser bundles only. No Node renderer on the client.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'pf-video-'));
const out=process.argv[2]||'dist/video-vendor';
mkdirSync(out,{recursive:true});
try{
  for(const [spec,files] of [
    ['@hyperframes/player@0.10.85', ['dist/hyperframes-player.global.js','dist/hyperframe.runtime.iife.js']],
    ['gsap@3.13.0',['dist/gsap.min.js']]
  ]){
    const packed=execFileSync(process.execPath,[process.env.npm_execpath,'pack',spec,'--json','--ignore-scripts','--fetch-retries=1'],{cwd:dir,encoding:'utf8',timeout:40000});
    const archive=join(dir,JSON.parse(packed)[0].filename);
    for(const file of files){
      const bytes=execFileSync('tar',['-xOzf',archive,'package/'+file],{maxBuffer:15000000});
      writeFileSync(join(out,file.split('/').pop()),bytes);
    }
  }
}catch(e){
  console.warn('HyperFrames preview unavailable. Using local motion preview.',e.message);
}finally{rmSync(dir,{recursive:true,force:true})}

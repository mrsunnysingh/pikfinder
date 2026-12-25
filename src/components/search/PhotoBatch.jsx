import {useState} from 'react';
import './PhotoBatch.css';

const formats = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif'};
export default function PhotoBatch({items,children,enabled}) {
  const [selection,setSelection]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  if(!enabled) return children;
  if(!selection) return <><div className="batch-line"><button onClick={()=>{setMessage('');setSelection([])}}>Select photos</button></div>{children}</>;
  const picked=items.filter(photo=>selection.includes(photo.id));
  function toggle(id){
    setMessage('');
    setSelection(ids=>ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);
  }
  async function save(){
    setBusy(true);
    try {
      const {default:JSZip}=await import('jszip');
      const zip=new JSZip(), credits=[], failed=[];
      let total=0;
      for(const [index,photo] of picked.entries()){
        setMessage('Preparing '+(index+1)+' of '+picked.length);
        try {
          const url=photo.downloadUrl||photo.preview;
          if(!url) throw Error();
          const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
          if(!response.ok) throw Error();
          const blob=await response.blob();
          const ext=formats[blob.type];
          if(!ext||!blob.size||total+blob.size>80000000) throw Error();
          total+=blob.size;
          const file='photo-'+(index+1)+'.'+ext;
          zip.file(file,blob);
          credits.push([file,photo.title,photo.creator,photo.creatorProfile,photo.source,photo.originalUrl,photo.license,photo.licenseUrl,photo.attributionRequired?'Attribution required':'Check source terms'].filter(Boolean).join('\n'));
        } catch {failed.push(photo.id)}
      }
      if(credits.length){
        zip.file('sources.txt',credits.join('\n\n'));
        const link=document.createElement('a');
        link.href=URL.createObjectURL(await zip.generateAsync({type:'blob'}));
        link.download='pikfinder-photos.zip';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      }
      setSelection(failed);
      setMessage(failed.length?credits.length+' exported. '+failed.length+' unavailable or over 80 MB. Try individually.':'ZIP ready with sources.txt');
    } catch {setMessage('Export failed. Try fewer photos.')}
    finally {setBusy(false)}
  }
  return <>
    <div className="batch-line batch-active">
      <strong>{picked.length} / 10</strong>
      <button disabled={busy||!picked.length} onClick={save}>Download ZIP</button>
      <button disabled={busy} onClick={()=>setSelection(null)}>Done</button>
      <small role="status">{message||'Select up to 10 photos. Check each license before use.'}</small>
    </div>
    <div className="batch-grid">{items.map(photo=>{
      const selected=selection.includes(photo.id);
      return <button key={photo.id} aria-pressed={selected} disabled={busy||(!selected&&picked.length>=10)} onClick={()=>toggle(photo.id)}>
        <img loading="lazy" src={photo.thumbnail||photo.preview} alt={photo.title||'Photo by '+photo.creator}/>
        <span aria-hidden="true">{selected?'✓':'+'}</span>
      </button>
    })}</div>
  </>;
}

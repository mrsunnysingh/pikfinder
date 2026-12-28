import {useEffect,useState,useRef} from 'react';
import {readCounts,toggleLikePost,isPostLikedByUser} from './communityService';

export function usePostCounts(id,user,post,toast){
  const uid=user?.uid;
  const [counts,setCounts]=useState(null);
  const [busy,setBusy]=useState(false);
  const version=useRef(0);
  const pending=useRef(false);
  const key=JSON.stringify([id,uid]);
  const state=counts?.key===key?counts:{
    key,likes:post?.likeCount||0,comments:post?.commentCount||0,
    liked:isPostLikedByUser(id,uid)
  };
  async function refresh(){
    if(!id||pending.current)return;
    const token=++version.current;
    try{
      const data=await readCounts(id,uid);
      if(data && token===version.current)setCounts({key,...data});
    }catch(error){console.warn('PikCircle counts unavailable',error)}
  }
  useEffect(()=>{
    pending.current=false;
    setBusy(false);
    refresh();
    window.addEventListener('focus',refresh);
    return ()=>{version.current++;window.removeEventListener('focus',refresh)};
  },[id,uid]);
  async function like(){
    if(pending.current || !uid)return;
    const token=++version.current;
    pending.current=true;
    setBusy(true);
    setCounts({...state,liked:!state.liked,likes:Math.max(0,state.likes+(state.liked?-1:1))});
    try{
      const result=await toggleLikePost(id,user,!state.liked,state.likes);
      if(version.current===token)setCounts(prev=>({...prev,liked:result.isLiked,likes:result.likeCount}));
    }catch{
      if(version.current===token){
        setCounts(state);
        toast('Could not save your like. Please retry.','error');
      }
    }finally{
      if(version.current===token){pending.current=false;setBusy(false);refresh()}
    }
  }
  function changeComments(delta){
    setCounts(prev=>{
      const current=prev?.key===key?prev:state;
      return {...current,comments:Math.max(0,current.comments+delta)};
    });
    refresh();
  }
  return {isLiked:state.liked,likeCount:state.likes,commentCount:state.comments,busy,like,changeComments};
}

import test from 'node:test';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,updateDoc,getDoc,deleteDoc,serverTimestamp,Timestamp,collection,limit,where,query,getDocs} from 'firebase/firestore';
test('private client review permissions and lifecycle',async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-pikfinder-review',firestore:{host:'127.0.0.1',port:8268,rules:readFileSync('firestore.rules','utf8')}});
 try{
 const db=(id,verified=true)=>env.authenticatedContext(id,{email:id+'@example.org',email_verified:verified}).firestore();
 const owner=db('owner'), reviewer=db('client'), other=db('other');
 const ref=(db,id='draft')=>doc(db,'clientReviews',id);
 const data={owner:'owner',reviewer:'client@example.org',title:'Sample',created:serverTimestamp(),expires:Timestamp.fromMillis(Date.now()+3600000),state:'pending',note:'',preview:'data:image/webp;base64,YQ=='};
 await assertSucceeds(setDoc(ref(owner),data));
 await assertFails(getDoc(ref(env.unauthenticatedContext().firestore())));
 await assertFails(getDoc(ref(other)));
 await assertFails(getDoc(ref(db('client',false))));
 await assertSucceeds(getDoc(ref(reviewer)));
 await assertSucceeds(getDocs(query(collection(owner,'clientReviews'),where('owner','==','owner'),limit(20))));
 await assertFails(getDocs(query(collection(other,'clientReviews'),limit(20))));
 const response={state:'approved',note:'',responded:serverTimestamp()};
 await assertFails(updateDoc(ref(owner),response));
 await assertFails(updateDoc(ref(reviewer),{...response,title:'Changed'}));
 await assertFails(updateDoc(ref(reviewer),{...response,state:'changes'}));
 await assertSucceeds(updateDoc(ref(reviewer),{...response,state:'changes',note:'Move the logo'}));
 await assertFails(updateDoc(ref(reviewer),response));
 await assertFails(deleteDoc(ref(reviewer)));
 await assertSucceeds(deleteDoc(ref(owner)));
 await assertFails(getDoc(ref(reviewer)));
 await assertSucceeds(setDoc(ref(owner,'second'),data));
 await assertSucceeds(updateDoc(ref(reviewer,'second'),response));
 await assertFails(setDoc(ref(owner,'expired'),{...data,expires:Timestamp.fromMillis(0)}));
 await env.withSecurityRulesDisabled(async ctx=>setDoc(ref(ctx.firestore(),'old'),{...data,expires:Timestamp.fromMillis(0)}));
 await assertFails(getDoc(ref(reviewer,'old')));
 }finally{await env.cleanup();}
});

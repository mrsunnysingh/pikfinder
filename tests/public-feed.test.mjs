import { loadApprovedPosts } from '../src/community/publicFeed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {collection,doc,setDoc,getDocs,query,orderBy,limit} from 'firebase/firestore';

test('public feed only returns approved posts', async () => {
  const env = await initializeTestEnvironment({
    projectId:'demo-pikfinder-feed',
    firestore:{host:'127.0.0.1',port:8268,rules:readFileSync('firestore.rules','utf8')}
  });
  try {
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      for (const status of ['approved','pending']) {
        await setDoc(doc(db,'community_posts',status), {status,createdAt:1,authorId:'author'});
      }
    });
    const posts = collection(env.unauthenticatedContext().firestore(),'community_posts');
    await assertFails(getDocs(query(posts,orderBy('createdAt','desc'),limit(50))));
    const normal = await loadApprovedPosts(posts);
    assert.deepEqual(normal.docs.map(d=>d.id), ['approved']);
    let calls = 0;
    const fallback = await loadApprovedPosts(posts, q => {
      if (++calls === 1) throw Object.assign(new Error('Index building'), {code:'failed-precondition'});
      return getDocs(q);
    });
    assert.deepEqual(fallback.docs.map(d=>d.id), ['approved']);
  } finally { await env.cleanup(); }
});

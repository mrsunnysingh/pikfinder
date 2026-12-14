// tests/firestore-security.test.mjs
import test, { describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-pikcircle-security';
let testEnv;

before(async () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080
    }
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

describe('PikCircle Security Rules Suite', () => {
  // Test 1: Unauthenticated writes are rejected
  test('1. Unauthenticated writes to posts must be rejected', async () => {
    const unauthDb = testEnv.unauthenticatedContext().firestore();
    const postRef = doc(unauthDb, 'community_posts', 'post_123');

    await assertFails(
      setDoc(postRef, {
        authorId: 'user_alice',
        title: 'Unauthenticated Title',
        content: 'Content',
        category: 'ui-ux',
        status: 'approved',
        likeCount: 0,
        commentCount: 0,
        saveCount: 0
      })
    );
  });

  // Test 2: Authenticated author creating valid post
  test('2. Authenticated author creating a post with valid schema succeeds', async () => {
    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();
    const postRef = doc(aliceDb, 'community_posts', 'post_valid');

    await assertSucceeds(
      setDoc(postRef, {
        authorId: 'user_alice',
        title: 'Valid Design Showcase',
        content: 'Check out this design system built for finance apps.',
        category: 'ui-ux',
        status: 'approved',
        likeCount: 0,
        commentCount: 0,
        saveCount: 0,
        createdAt: 1700000000000
      })
    );
  });

  // Test 3: Author editing permitted fields on their own post succeeds
  test('3. Author editing permitted fields (title, content, category) on their own post succeeds', async () => {
    // Seed post via admin context
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'community_posts', 'post_edit'), {
        authorId: 'user_alice',
        title: 'Original Title',
        content: 'Original Content',
        category: 'ui-ux',
        status: 'approved',
        likeCount: 0,
        commentCount: 0,
        saveCount: 0,
        createdAt: 1700000000000
      });
    });

    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();
    const postRef = doc(aliceDb, 'community_posts', 'post_edit');

    await assertSucceeds(
      updateDoc(postRef, {
        title: 'Updated Title by Alice',
        content: 'Updated Content by Alice',
        category: 'web-design'
      })
    );
  });

  // Test 4: Non-author editing another author's post is rejected
  test('4. Non-author editing another user post is strictly rejected', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'community_posts', 'post_alice_only'), {
        authorId: 'user_alice',
        title: 'Alice Project',
        content: 'Original',
        category: 'ui-ux',
        status: 'approved',
        likeCount: 0,
        commentCount: 0,
        saveCount: 0,
        createdAt: 1700000000000
      });
    });

    const bobDb = testEnv.authenticatedContext('user_bob').firestore();
    const postRef = doc(bobDb, 'community_posts', 'post_alice_only');

    await assertFails(
      updateDoc(postRef, {
        title: 'Hacked by Bob'
      })
    );
  });

  // Test 5: Attempts to change authorId, moderation status, or engagement counters are rejected
  test('5. Attempts to alter authorId, moderation status, or fake likeCount are rejected', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'community_posts', 'post_tamper'), {
        authorId: 'user_alice',
        title: 'Alice Project',
        content: 'Original',
        category: 'ui-ux',
        status: 'approved',
        likeCount: 5,
        commentCount: 2,
        saveCount: 1,
        createdAt: 1700000000000
      });
    });

    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();
    const postRef = doc(aliceDb, 'community_posts', 'post_tamper');

    // Attempt to change authorId
    await assertFails(updateDoc(postRef, { authorId: 'user_charlie' }));

    // Attempt to change moderation status
    await assertFails(updateDoc(postRef, { status: 'rejected' }));

    // Attempt to forge likeCount
    await assertFails(updateDoc(postRef, { likeCount: 999 }));
  });

  // Test 6: Non-author deleting another author's post is rejected; author delete succeeds
  test('6. Non-author cannot delete posts; author can delete own post', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'community_posts', 'post_del'), {
        authorId: 'user_alice',
        title: 'To Be Deleted',
        content: 'Content',
        category: 'ui-ux',
        status: 'approved',
        likeCount: 0,
        commentCount: 0,
        saveCount: 0
      });
    });

    const bobDb = testEnv.authenticatedContext('user_bob').firestore();
    await assertFails(deleteDoc(doc(bobDb, 'community_posts', 'post_del')));

    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();
    await assertSucceeds(deleteDoc(doc(aliceDb, 'community_posts', 'post_del')));
  });

  // Test 7: Unauthorized comment edits and deletes are rejected
  test('7. Unauthorized comment edits and deletes are rejected', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'community_comments', 'comm_1'), {
        authorId: 'user_alice',
        postId: 'post_123',
        content: 'Nice work!',
        createdAt: 1700000000000
      });
    });

    const bobDb = testEnv.authenticatedContext('user_bob').firestore();
    const commRefBob = doc(bobDb, 'community_comments', 'comm_1');
    await assertFails(updateDoc(commRefBob, { content: 'Edited by Bob' }));
    await assertFails(deleteDoc(commRefBob));

    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();
    const commRefAlice = doc(aliceDb, 'community_comments', 'comm_1');
    await assertSucceeds(updateDoc(commRefAlice, { content: 'Updated by Alice' }));
    await assertSucceeds(deleteDoc(commRefAlice));
  });

  // Test 8: Private bookmarks and notifications isolation
  test('8. Users cannot read another user private notifications or bookmarks', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'community_notifications', 'notif_alice'), {
        recipientId: 'user_alice',
        actorId: 'user_bob',
        type: 'like',
        isRead: false
      });
      await setDoc(doc(adminDb, 'community_saves', 'user_alice_post_1'), {
        userId: 'user_alice',
        postId: 'post_1'
      });
    });

    const bobDb = testEnv.authenticatedContext('user_bob').firestore();
    await assertFails(getDoc(doc(bobDb, 'community_notifications', 'notif_alice')));
    await assertFails(getDoc(doc(bobDb, 'community_saves', 'user_alice_post_1')));

    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();
    await assertSucceeds(getDoc(doc(aliceDb, 'community_notifications', 'notif_alice')));
    await assertSucceeds(getDoc(doc(aliceDb, 'community_saves', 'user_alice_post_1')));
  });

  // Test 9: Self-following is rejected
  test('9. Self-following is blocked by security rules', async () => {
    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();
    const followRef = doc(aliceDb, 'community_follows', 'user_alice_user_alice');

    await assertFails(
      setDoc(followRef, {
        followerId: 'user_alice',
        followingId: 'user_alice'
      })
    );
  });

  // Test 10: Reports access and role escalation protection
  test('10. Ordinary users cannot read reports, and cannot self-grant admin roles in profiles', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'community_reports', 'rep_123'), {
        targetType: 'post',
        targetId: 'post_abc',
        reason: 'spam',
        reporterId: 'user_alice'
      });
    });

    const aliceDb = testEnv.authenticatedContext('user_alice').firestore();

    // Alice cannot read reports
    await assertFails(getDoc(doc(aliceDb, 'community_reports', 'rep_123')));

    // Alice cannot grant herself admin in profile
    const profileRef = doc(aliceDb, 'community_profiles', 'user_alice');
    await assertFails(
      setDoc(profileRef, {
        displayName: 'Alice',
        isAdmin: true,
        role: 'admin'
      })
    );

    // Alice can create normal profile
    await assertSucceeds(
      setDoc(profileRef, {
        displayName: 'Alice Rostova',
        bio: 'Product Designer'
      })
    );
  });
});

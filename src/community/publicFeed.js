import { getDocs, query, where, orderBy, limit } from 'firebase/firestore';

export async function loadApprovedPosts(posts, fetchDocs = getDocs) {
  const approved = where('status', '==', 'approved');
  try {
    return await fetchDocs(query(posts, approved, orderBy('createdAt', 'desc'), limit(50)));
  } catch (error) {
    if (error.code !== 'failed-precondition') throw error;
    // Keep pending posts private while the composite index builds.
    return fetchDocs(query(posts, approved, limit(50)));
  }
}

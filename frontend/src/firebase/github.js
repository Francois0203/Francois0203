import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db, PUBLIC_LIST_LIMIT } from './index';

export const getGitHubProjects = async () => {
  const snap = await getDocs(
    query(collection(db, 'githubProjects'), orderBy('order'), limit(PUBLIC_LIST_LIMIT)),
  );
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

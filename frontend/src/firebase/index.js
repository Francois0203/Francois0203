import { getFirestore } from 'firebase/firestore';
import { app } from './app';

// The full database client with live updates. Only the admin loads it; public pages read through firestore.js.
export { app };
export const db = getFirestore(app);

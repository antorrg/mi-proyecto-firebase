import {
  getFirestore,
  connectFirestoreEmulator,
  type Firestore,
} from 'firebase/firestore';
import { getFirebaseApp, useFirebaseEmulators } from './app';

let dbInstance: Firestore | null = null;
let emulatorConnected = false;

export function getDb(): Firestore {
  if (!dbInstance) {
    dbInstance = getFirestore(getFirebaseApp());
    if (useFirebaseEmulators && !emulatorConnected) {
      connectFirestoreEmulator(dbInstance, '127.0.0.1', 8080);
      emulatorConnected = true;
    }
  }
  return dbInstance;
}

export { isFirebaseConfigured } from './app';

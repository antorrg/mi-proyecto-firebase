import {
  getStorage,
  connectStorageEmulator,
  type FirebaseStorage,
} from 'firebase/storage';
import { getFirebaseApp, useFirebaseEmulators } from './app';

let storageInstance: FirebaseStorage | null = null;
let emulatorConnected = false;

export function getFirebaseStorage(): FirebaseStorage {
  if (!storageInstance) {
    storageInstance = getStorage(getFirebaseApp());
    if (useFirebaseEmulators && !emulatorConnected) {
      connectStorageEmulator(storageInstance, '127.0.0.1', 9199);
      emulatorConnected = true;
    }
  }
  return storageInstance;
}

export { isFirebaseConfigured } from './app';

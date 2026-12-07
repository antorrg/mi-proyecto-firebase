import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirebaseApp, useFirebaseEmulators } from './app';

let authInstance: Auth | null = null;
let emulatorConnected = false;

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    authInstance = getAuth(getFirebaseApp());
    if (useFirebaseEmulators && !emulatorConnected) {
      connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true });
      emulatorConnected = true;
    }
  }
  return authInstance;
}

export { isFirebaseConfigured } from './app';

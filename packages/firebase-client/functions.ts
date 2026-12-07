import {
  getFunctions,
  connectFunctionsEmulator,
  type Functions,
} from 'firebase/functions';
import { getFirebaseApp, useFirebaseEmulators } from './app';

let functionsInstance: Functions | null = null;
let emulatorConnected = false;

export function getFirebaseFunctions(): Functions {
  if (!functionsInstance) {
    functionsInstance = getFunctions(getFirebaseApp(), 'us-central1');
    if (useFirebaseEmulators && !emulatorConnected) {
      connectFunctionsEmulator(functionsInstance, '127.0.0.1', 5001);
      emulatorConnected = true;
    }
  }
  return functionsInstance;
}

export { isFirebaseConfigured } from './app';

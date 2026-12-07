import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getFirebaseAuth, isFirebaseConfigured } from '@mi-app/firebase/auth';
import { getDb } from '@mi-app/firebase/firestore';
import { mockUsers } from '../../../../packages/mockData';
import type { LoginCredentials, UserRole, UserSession } from './types';

const SESSION_STORAGE_KEY = 'antorrg_admin_mock_session';

const MOCK_PASSWORDS: Record<string, string> = {
  'admin@antorrg.com': 'Admin1234',
  'editor@antorrg.com': 'Editor1234',
};

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

async function mapFirebaseUserToSession(fbUser: FirebaseUser): Promise<UserSession | null> {
  const tokenResult = await fbUser.getIdTokenResult();
  const claimRole = tokenResult.claims.role as UserRole | undefined;

  const userDoc = await getDoc(doc(getDb(), 'users', fbUser.uid));
  const userData = userDoc.exists() ? userDoc.data() : null;

  if (userData && userData.enabled === false) {
    await firebaseSignOut(getFirebaseAuth());
    throw new Error('Esta cuenta está deshabilitada. Contacte al propietario.');
  }

  const role: UserRole = (claimRole || userData?.role || 'USER') as UserRole;

  return {
    id: fbUser.uid,
    email: userData?.email || fbUser.email || '',
    role,
    name: userData?.name || fbUser.displayName || '',
    nickname: userData?.nickname || '',
    picture: userData?.picture || fbUser.photoURL || '',
  };
}

export const authService = {
  /**
   * Se suscribe a cambios de sesión (Firebase Auth en producción o localStorage en mock).
   */
  subscribeAuthState(callback: (session: UserSession | null) => void): () => void {
    if (!isFirebaseConfigured) {
      this.getCurrentSession().then(callback);
      return () => {};
    }

    return onAuthStateChanged(getFirebaseAuth(), async (fbUser) => {
      if (!fbUser) {
        callback(null);
        return;
      }
      try {
        const session = await mapFirebaseUserToSession(fbUser);
        callback(session);
      } catch {
        callback(null);
      }
    });
  },

  async getCurrentSession(): Promise<UserSession | null> {
    if (isFirebaseConfigured) {
      const fbUser = getFirebaseAuth().currentUser;
      if (!fbUser) return null;
      return mapFirebaseUserToSession(fbUser);
    }

    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as UserSession;
      return parsed && parsed.id ? parsed : null;
    } catch {
      return null;
    }
  },

  async signIn(credentials: LoginCredentials): Promise<UserSession> {
    if (isFirebaseConfigured) {
      const result = await signInWithEmailAndPassword(
        getFirebaseAuth(),
        credentials.email.trim(),
        credentials.password
      );
      const session = await mapFirebaseUserToSession(result.user);
      if (!session) {
        throw new Error('No se pudo cargar el perfil de usuario.');
      }
      return session;
    }

    await delay(250);
    const normalizedEmail = credentials.email.trim().toLowerCase();
    const matchedUser = mockUsers.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!matchedUser) {
      throw new Error('Credenciales inválidas. Usuario no encontrado.');
    }
    if (!matchedUser.enabled) {
      throw new Error('Esta cuenta está deshabilitada. Contacte al propietario.');
    }
    const expectedPassword = MOCK_PASSWORDS[normalizedEmail] ?? 'Admin1234';
    if (credentials.password !== expectedPassword) {
      throw new Error('Contraseña incorrecta.');
    }

    const session: UserSession = {
      id: matchedUser.id,
      email: matchedUser.email,
      role: matchedUser.role,
      name: matchedUser.name,
      nickname: matchedUser.nickname,
      picture: matchedUser.picture,
    };

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  },

  saveSession(session: UserSession): void {
    if (!isFirebaseConfigured) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  },

  async signOut(): Promise<void> {
    if (isFirebaseConfigured) {
      await firebaseSignOut(getFirebaseAuth());
      return;
    }
    await delay(150);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  },
};

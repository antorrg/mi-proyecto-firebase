import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore';
import { getFirebaseAuth } from '@mi-app/firebase/auth';
import { getFirebaseFunctions } from '@mi-app/firebase/functions';
import { mockDb, mockDelay, generateMockId } from '../../../shared/mockDb';
import { toIsoString } from '../../../shared/firestoreUtils';
import type { UserRole } from '../../../Auth/types';
import type {
  UserProfile,
  CreateUserPayload,
  UpdateProfilePayload,
  ChangePasswordPayload,
  UpgradeUserPayload,
} from './userTypes';

function mapUserDoc(id: string, data: Record<string, unknown>): UserProfile {
  return {
    id,
    email: String(data.email ?? ''),
    role: (data.role as UserRole) ?? 'USER',
    name: String(data.name ?? ''),
    nickname: String(data.nickname ?? ''),
    picture: String(data.picture ?? ''),
    enabled: Boolean(data.enabled ?? true),
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
  };
}

/**
 * Servicio de Usuarios.
 * Lectura y actualización de perfil propio contra Firestore ('users').
 * Cambio de contraseña vía Firebase Auth.
 * Alta, cambio de rol/estado y baja de usuarios vía Cloud Functions (Admin SDK).
 */
export const userApi = {
  async getAll(): Promise<UserProfile[]> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      return [...mockDb.users];
    }

    const snap = await getDocs(collection(getDb(), 'users'));
    const users = snap.docs.map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>));
    return users.sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  },

  async getById(id: string): Promise<UserProfile | null> {
    if (!isFirebaseConfigured) {
      await mockDelay(120);
      return mockDb.users.find((u) => u.id === id) ?? null;
    }

    const snap = await getDoc(doc(getDb(), 'users', id));
    if (!snap.exists()) return null;
    return mapUserDoc(snap.id, snap.data() as Record<string, unknown>);
  },

  async create(payload: CreateUserPayload): Promise<UserProfile> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const exists = mockDb.users.some(
        (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
      );
      if (exists) {
        throw new Error('Ya existe un usuario registrado con ese correo electrónico.');
      }

      const created: UserProfile = {
        id: generateMockId('usr'),
        email: payload.email.trim(),
        role: 'USER',
        name: '',
        nickname: payload.email.split('@')[0] || 'usuario',
        picture: '',
        enabled: true,
        createdAt: new Date().toISOString(),
      };

      mockDb.users = [created, ...mockDb.users];
      return created;
    }

    const callable = httpsCallable<CreateUserPayload, UserProfile>(
      getFirebaseFunctions(),
      'adminCreateUser'
    );
    const result = await callable({
      email: payload.email.trim(),
      password: payload.password,
    });
    return result.data;
  },

  async updateProfile(id: string, payload: UpdateProfilePayload): Promise<UserProfile> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      const idx = mockDb.users.findIndex((u) => u.id === id);
      if (idx === -1) throw new Error('Usuario no encontrado');

      const current = mockDb.users[idx];
      const updated: UserProfile = {
        ...current,
        email: payload.email ?? current.email,
        name: payload.name ?? current.name,
        nickname: payload.nickname ?? current.nickname,
        picture: payload.picture ?? current.picture,
      };
      mockDb.users[idx] = updated;
      return updated;
    }

    const userRef = doc(getDb(), 'users', id);
    const snap = await getDoc(userRef);
    if (!snap.exists()) throw new Error('Usuario no encontrado');

    const current = mapUserDoc(snap.id, snap.data() as Record<string, unknown>);
    const nextEmail = payload.email !== undefined ? payload.email.trim() : current.email;
    const nextName = payload.name !== undefined ? payload.name : current.name;
    const nextNickname = payload.nickname !== undefined ? payload.nickname : current.nickname;
    const nextPicture = payload.picture !== undefined ? payload.picture : current.picture;

    await updateDoc(userRef, {
      email: nextEmail,
      name: nextName,
      nickname: nextNickname,
      picture: nextPicture,
      updatedAt: serverTimestamp(),
    });

    return {
      ...current,
      email: nextEmail,
      name: nextName,
      nickname: nextNickname,
      picture: nextPicture,
    };
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      console.info('[Mock User API] Contraseña actualizada para usuario:', payload.id);
      return;
    }

    const auth = getFirebaseAuth();
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error('Debes tener una sesión activa para cambiar tu contraseña.');
    }

    const credential = EmailAuthProvider.credential(currentUser.email, payload.password);
    await reauthenticateWithCredential(currentUser, credential);
    await updatePassword(currentUser, payload.newPassword);
  },

  async upgrade(id: string, payload: UpgradeUserPayload): Promise<UserProfile> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      const idx = mockDb.users.findIndex((u) => u.id === id);
      if (idx === -1) throw new Error('Usuario no encontrado');

      const current = mockDb.users[idx];
      const updated: UserProfile = {
        ...current,
        role: payload.role as UserRole,
        enabled: payload.enabled,
      };
      mockDb.users[idx] = updated;
      return updated;
    }

    const callable = httpsCallable<{ id: string } & UpgradeUserPayload, UserProfile>(
      getFirebaseFunctions(),
      'adminUpgradeUser'
    );
    const result = await callable({
      id,
      role: payload.role,
      enabled: payload.enabled,
    });
    return result.data;
  },

  async delete(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      mockDb.users = mockDb.users.filter((u) => u.id !== id);
      return;
    }

    const callable = httpsCallable<{ id: string }, { success: boolean }>(
      getFirebaseFunctions(),
      'adminDeleteUser'
    );
    await callable({ id });
  },
};

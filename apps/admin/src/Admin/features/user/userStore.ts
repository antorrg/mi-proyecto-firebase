import { create } from 'zustand';
import { toast } from '@mi-app/components';
import { userApi } from './userApi';
import type {
  UserProfile,
  CreateUserPayload,
  UpdateProfilePayload,
  ChangePasswordPayload,
  UpgradeUserPayload,
} from './userTypes';

interface UserState {
  users: UserProfile[];
  profile: UserProfile | null;
  selectedUser: UserProfile | null;
  isLoading: boolean;
  error: string | null;

  fetchUsers: () => Promise<UserProfile[]>;
  fetchUserProfile: (id: string) => Promise<UserProfile | null>;
  fetchUserById: (id: string) => Promise<UserProfile | null>;
  createUser: (payload: CreateUserPayload) => Promise<UserProfile | null>;
  updateUserProfile: (id: string, payload: UpdateProfilePayload) => Promise<UserProfile | null>;
  changePassword: (payload: ChangePasswordPayload) => Promise<boolean>;
  upgradeUser: (id: string, payload: UpgradeUserPayload) => Promise<UserProfile | null>;
  deleteUser: (id: string) => Promise<boolean>;
  clearAll: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  users: [],
  profile: null,
  selectedUser: null,
  isLoading: false,
  error: null,

  fetchUsers: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await userApi.getAll();
      set({ users: data || [], isLoading: false });
      return data || [];
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al obtener usuarios';
      set({ error: message, isLoading: false });
      toast.error(message);
      return [];
    }
  },

  fetchUserProfile: async (id: string) => {
    try {
      const data = await userApi.getById(id);
      set({ profile: data });
      return data;
    } catch {
      return null;
    }
  },

  fetchUserById: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const data = await userApi.getById(id);
      set({ selectedUser: data, isLoading: false });
      return data;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al obtener el usuario';
      set({ error: message, isLoading: false, selectedUser: null });
      toast.error(message);
      return null;
    }
  },

  createUser: async (payload: CreateUserPayload) => {
    set({ isLoading: true, error: null });
    try {
      const created = await userApi.create(payload);
      set((state) => ({
        users: [created, ...state.users],
        isLoading: false,
      }));
      toast.success('Usuario creado exitosamente');
      return created;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al crear el usuario';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  updateUserProfile: async (id: string, payload: UpdateProfilePayload) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await userApi.updateProfile(id, payload);
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? updated : u)),
        profile: state.profile?.id === id ? updated : state.profile,
        selectedUser: state.selectedUser?.id === id ? updated : state.selectedUser,
        isLoading: false,
      }));
      toast.success('Perfil actualizado exitosamente');
      return updated;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al actualizar el perfil';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  changePassword: async (payload: ChangePasswordPayload) => {
    set({ isLoading: true, error: null });
    try {
      await userApi.changePassword(payload);
      set({ isLoading: false });
      toast.success('Contraseña actualizada exitosamente');
      return true;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al cambiar la contraseña';
      set({ error: message, isLoading: false });
      toast.error(message);
      return false;
    }
  },

  upgradeUser: async (id: string, payload: UpgradeUserPayload) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await userApi.upgrade(id, payload);
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? updated : u)),
        selectedUser: state.selectedUser?.id === id ? updated : state.selectedUser,
        isLoading: false,
      }));
      toast.success('Rol y estado actualizados');
      return updated;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al actualizar el usuario';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  deleteUser: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await userApi.delete(id);
      set((state) => ({
        users: state.users.filter((u) => u.id !== id),
        selectedUser: state.selectedUser?.id === id ? null : state.selectedUser,
        isLoading: false,
      }));
      toast.success('Usuario eliminado');
      return true;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al eliminar el usuario';
      set({ error: message, isLoading: false });
      toast.error(message);
      return false;
    }
  },

  clearAll: () => set({ users: [], profile: null, selectedUser: null, isLoading: false, error: null }),
}));

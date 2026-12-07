import { create } from 'zustand';
import { toast } from '@mi-app/components';
import { aboutApi } from './aboutApi';
import type { IAbout, CreateAboutDTO, UpdateAboutDTO } from './aboutTypes';

export const isAboutPersisted = (about?: IAbout | null): boolean => {
  return Boolean(about && about.id && about.id.trim() !== '');
};

interface AboutState {
  about: IAbout | null;
  isLoading: boolean;
  error: string | null;

  fetchAbout: () => Promise<IAbout | null>;
  createAbout: (data: CreateAboutDTO) => Promise<IAbout | null>;
  updateAbout: (id: string, data: UpdateAboutDTO) => Promise<IAbout | null>;
  clearAll: () => void;
}

export const useAboutStore = create<AboutState>((set) => ({
  about: null,
  isLoading: false,
  error: null,

  fetchAbout: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await aboutApi.get();
      set({ about: data, isLoading: false });
      return data;
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message || 'Error al obtener la sección Acerca de';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  createAbout: async (data: CreateAboutDTO) => {
    set({ isLoading: true, error: null });
    try {
      const created = await aboutApi.create(data);
      set({ about: created, isLoading: false });
      toast.success('Sección Acerca de creada exitosamente');
      return created;
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message || 'Error al crear la sección Acerca de';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  updateAbout: async (id: string, data: UpdateAboutDTO) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await aboutApi.update(id, data);
      set({ about: updated, isLoading: false });
      toast.success('Sección Acerca de actualizada exitosamente');
      return updated;
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message || 'Error al actualizar la sección Acerca de';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  clearAll: () => set({ about: null, isLoading: false, error: null }),
}));

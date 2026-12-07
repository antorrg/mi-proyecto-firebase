import { create } from 'zustand';
import { toast } from '@mi-app/components';
import { frontPageApi } from './frontPageApi';
import type { IFrontPage, CreateFrontPageDTO, UpdateFrontPageDTO } from './frontPageTypes';

export const isFrontPagePersisted = (fp?: IFrontPage | null): boolean => {
  return Boolean(fp && fp.id && fp.id.trim() !== '');
};

interface FrontPageState {
  frontPage: IFrontPage | null;
  isLoading: boolean;
  error: string | null;

  fetchFrontPage: () => Promise<IFrontPage | null>;
  createFrontPage: (data: CreateFrontPageDTO) => Promise<IFrontPage | null>;
  updateFrontPage: (id: string, data: UpdateFrontPageDTO) => Promise<IFrontPage | null>;
  clearAll: () => void;
}

export const useFrontPageStore = create<FrontPageState>((set) => ({
  frontPage: null,
  isLoading: false,
  error: null,

  fetchFrontPage: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await frontPageApi.get();
      set({ frontPage: data, isLoading: false });
      return data;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al obtener la portada';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  createFrontPage: async (data: CreateFrontPageDTO) => {
    set({ isLoading: true, error: null });
    try {
      const created = await frontPageApi.create(data);
      set({ frontPage: created, isLoading: false });
      toast.success('Portada creada exitosamente');
      return created;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al crear la portada';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  updateFrontPage: async (id: string, data: UpdateFrontPageDTO) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await frontPageApi.update(id, data);
      set({ frontPage: updated, isLoading: false });
      toast.success('Portada actualizada exitosamente');
      return updated;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al actualizar la portada';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  clearAll: () => set({ frontPage: null, isLoading: false, error: null }),
}));

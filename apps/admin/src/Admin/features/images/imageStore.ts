import { create } from 'zustand';
import { toast } from '@mi-app/components';
import { imagesApi } from './imagesApi';
import type { StoredImage, PaginationInfo, ImageQueries } from './imageTypes';

interface ImageState {
  images: StoredImage[];
  pagination: PaginationInfo | null;
  isLoading: boolean;
  error: string | null;

  fetchImages: (queries?: ImageQueries) => Promise<void>;
  deleteImage: (id: string) => Promise<boolean>;
  clearAll: () => void;
}

export const useImageStore = create<ImageState>((set) => ({
  images: [],
  pagination: null,
  isLoading: false,
  error: null,

  fetchImages: async (queries?: ImageQueries) => {
    set({ isLoading: true, error: null });
    try {
      const response = await imagesApi.getAll(queries);
      set({
        images: response.data || [],
        pagination: response.info || null,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al obtener imágenes';
      set({ error: message, isLoading: false });
      toast.error(message);
    }
  },

  deleteImage: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await imagesApi.delete(id);
      set((state) => ({
        images: state.images.filter((img) => img.id !== id),
        isLoading: false,
      }));
      toast.success('Imagen eliminada exitosamente');
      return true;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al eliminar la imagen';
      set({ error: message, isLoading: false });
      toast.error(message);
      return false;
    }
  },

  clearAll: () => set({ images: [], pagination: null, error: null, isLoading: false }),
}));

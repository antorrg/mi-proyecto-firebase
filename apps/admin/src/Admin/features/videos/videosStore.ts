import { create } from 'zustand';
import { toast } from '@mi-app/components';
import { videosApi } from './videosApi';
import type {
  IVideo,
  IVideoGroup,
  SingleVideoGroup,
  VGroupInfo,
  CreateVideoDTO,
  CreateVideoGroupDTO,
  UpdateVideoDTO,
  UpdateVideoGroupDTO,
} from './videosTypes';

interface VideosState {
  videoGroups: SingleVideoGroup[];
  selectedGroup: IVideoGroup | null;
  paginationInfo: VGroupInfo | null;
  currentPage: number;
  isLoading: boolean;
  error: string | null;

  fetchVideoGroups: (page?: number, limit?: number) => Promise<void>;
  fetchGroupById: (id: string) => Promise<IVideoGroup | null>;
  createGroup: (data: CreateVideoGroupDTO) => Promise<IVideoGroup | null>;
  updateGroup: (id: string, data: UpdateVideoGroupDTO) => Promise<IVideoGroup | null>;
  deleteGroup: (id: string) => Promise<boolean>;
  createVideo: (data: CreateVideoDTO) => Promise<IVideo | null>;
  updateVideo: (id: string, data: UpdateVideoDTO) => Promise<IVideo | null>;
  deleteVideo: (id: string) => Promise<boolean>;
  clearSelectedGroup: () => void;
}

export const useVideosStore = create<VideosState>((set, get) => ({
  videoGroups: [],
  selectedGroup: null,
  paginationInfo: null,
  currentPage: 1,
  isLoading: false,
  error: null,

  fetchVideoGroups: async (page = 1, limit = 6) => {
    set({ isLoading: true, error: null, currentPage: page });
    try {
      const response = await videosApi.getGroups({ page, limit });
      set({
        videoGroups: response.data || [],
        paginationInfo: response.info || null,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message || 'Error al obtener grupos de videos';
      set({ error: message, isLoading: false });
      toast.error(message);
    }
  },

  fetchGroupById: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const group = await videosApi.getGroupById(id);
      set({ selectedGroup: group, isLoading: false });
      return group;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al cargar el grupo';
      set({ error: message, isLoading: false, selectedGroup: null });
      toast.error(message);
      return null;
    }
  },

  createGroup: async (data: CreateVideoGroupDTO) => {
    set({ isLoading: true, error: null });
    try {
      const created = await videosApi.createGroup(data);
      set((state) => ({
        videoGroups: [
          {
            id: created.id,
            title: created.title,
            productTitle: created.productTitle,
            description: created.description,
            productId: created.productId,
            enabled: created.enabled,
          },
          ...state.videoGroups,
        ],
        isLoading: false,
      }));
      toast.success('Grupo de videos creado exitosamente');
      return created;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al crear grupo de videos';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  updateGroup: async (id: string, data: UpdateVideoGroupDTO) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await videosApi.updateGroup(id, data);
      set((state) => ({
        selectedGroup: state.selectedGroup?.id === id ? updated : state.selectedGroup,
        videoGroups: state.videoGroups.map((g) =>
          g.id === id
            ? {
                ...g,
                title: updated.title,
                description: updated.description,
                enabled: updated.enabled,
              }
            : g
        ),
        isLoading: false,
      }));
      toast.success('Grupo actualizado exitosamente');
      return updated;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al actualizar el grupo';
      set({ error: message, isLoading: false });
      toast.error(message);
      return null;
    }
  },

  deleteGroup: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await videosApi.deleteGroup(id);
      set((state) => ({
        videoGroups: state.videoGroups.filter((g) => g.id !== id),
        selectedGroup: state.selectedGroup?.id === id ? null : state.selectedGroup,
        isLoading: false,
      }));
      toast.success('Grupo de videos eliminado');
      return true;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al eliminar el grupo';
      set({ error: message, isLoading: false });
      toast.error(message);
      return false;
    }
  },

  createVideo: async (data: CreateVideoDTO) => {
    try {
      const created = await videosApi.createVideo(data);
      const current = get().selectedGroup;
      if (current && current.id === data.videoGroupId) {
        set({
          selectedGroup: {
            ...current,
            videos: [...current.videos, created],
          },
        });
      }
      toast.success('Video añadido al grupo');
      return created;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al añadir el video';
      toast.error(message);
      return null;
    }
  },

  updateVideo: async (id: string, data: UpdateVideoDTO) => {
    try {
      const current = get().selectedGroup;
      const updated = await videosApi.updateVideo(id, data, current?.id);
      if (current) {
        set({
          selectedGroup: {
            ...current,
            videos: current.videos.map((v) => (v.id === id ? updated : v)),
          },
        });
      }
      toast.success('Video actualizado');
      return updated;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al actualizar el video';
      toast.error(message);
      return null;
    }
  },

  deleteVideo: async (id: string) => {
    try {
      const current = get().selectedGroup;
      await videosApi.deleteVideo(id, current?.id);
      if (current) {
        set({
          selectedGroup: {
            ...current,
            videos: current.videos.filter((v) => v.id !== id),
          },
        });
      }
      toast.success('Video eliminado');
      return true;
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Error al eliminar el video';
      toast.error(message);
      return false;
    }
  },

  clearSelectedGroup: () => set({ selectedGroup: null }),
}));

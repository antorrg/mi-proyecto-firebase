import { create } from 'zustand';
import { toast } from '@mi-app/components';
import { messageApi } from './messageApi';
import type {
  IContactMsg,
  MessagePageInfo,
  MessageReadFilter,
} from './messageTypes';

interface MessageState {
  messages: IContactMsg[];
  pageInfo: MessagePageInfo;
  isLoading: boolean;
  error: string | null;

  fetchMessages: (
    page?: number,
    limit?: number,
    readFilter?: MessageReadFilter,
    search?: string
  ) => Promise<void>;
  toggleRead: (id: string, read: boolean) => Promise<boolean>;
  deleteMessage: (id: string) => Promise<boolean>;
}

export const useMessageStore = create<MessageState>((set) => ({
  messages: [],
  pageInfo: { currentPage: 1, totalPages: 1, totalElements: 0 },
  isLoading: false,
  error: null,

  fetchMessages: async (page = 1, limit = 9, readFilter = 'unread', search = '') => {
    set({ isLoading: true, error: null });
    try {
      const res = await messageApi.getAll(page, limit, readFilter, search);
      set({
        messages: res.data,
        pageInfo: res.info,
        isLoading: false,
      });
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Error al obtener mensajes';
      set({ error: msg, isLoading: false });
      toast.error(msg);
    }
  },

  toggleRead: async (id: string, read: boolean) => {
    try {
      const updated = await messageApi.setReadStatus(id, read);
      set((state) => ({
        messages: state.messages.map((m) => (m.id === id ? updated : m)),
      }));
      toast.success(read ? 'Mensaje marcado como leído' : 'Mensaje marcado como no leído');
      return true;
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Error al actualizar el mensaje';
      toast.error(msg);
      return false;
    }
  },

  deleteMessage: async (id: string) => {
    try {
      await messageApi.delete(id);
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== id),
      }));
      toast.success('Mensaje eliminado');
      return true;
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Error al eliminar el mensaje';
      toast.error(msg);
      return false;
    }
  },
}));

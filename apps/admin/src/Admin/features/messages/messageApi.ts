import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore';
import { mockDb, mockDelay } from '../../../shared/mockDb';
import { toIsoString } from '../../../shared/firestoreUtils';
import type { EmailDeliveryStatus } from '@mi-app/types';
import type {
  IContactMsg,
  MessageReadFilter,
  PaginatedMessagesResponse,
} from './messageTypes';

function mapMessageDoc(id: string, data: Record<string, unknown>): IContactMsg {
  const rawStatus = data.emailStatus as EmailDeliveryStatus | undefined;
  return {
    id,
    email: String(data.email ?? ''),
    issue: String(data.issue ?? ''),
    message: String(data.message ?? ''),
    read: Boolean(data.read ?? false),
    emailStatus: rawStatus && ['pending', 'sent', 'failed'].includes(rawStatus)
      ? rawStatus
      : 'pending',
    emailError: data.emailError ? String(data.emailError) : null,
    createdAt: toIsoString(data.createdAt),
    sentAt: data.sentAt ? toIsoString(data.sentAt) : null,
  };
}

/**
 * Servicio de Mensajes de Contacto.
 * Conecta con la colección 'messages' en Firestore (incluye estado de envío emailStatus).
 */
export const messageApi = {
  async getAll(
    page = 1,
    limit = 9,
    readFilter: MessageReadFilter = 'unread',
    search = ''
  ): Promise<PaginatedMessagesResponse> {
    let list: IContactMsg[];

    if (!isFirebaseConfigured) {
      await mockDelay(150);
      list = [...mockDb.messages].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      if (readFilter === 'unread') {
        list = list.filter((m) => !m.read);
      } else if (readFilter === 'read') {
        list = list.filter((m) => m.read);
      }
    } else {
      const colRef = collection(getDb(), 'messages');
      const q =
        readFilter === 'unread'
          ? query(colRef, where('read', '==', false), orderBy('createdAt', 'desc'))
          : readFilter === 'read'
            ? query(colRef, where('read', '==', true), orderBy('createdAt', 'desc'))
            : query(colRef, orderBy('createdAt', 'desc'));

      const snap = await getDocs(q);
      list = snap.docs.map((d) => mapMessageDoc(d.id, d.data() as Record<string, unknown>));
    }

    const qSearch = search.trim().toLowerCase();
    if (qSearch) {
      list = list.filter(
        (m) =>
          m.email.toLowerCase().includes(qSearch) ||
          m.issue.toLowerCase().includes(qSearch) ||
          m.message.toLowerCase().includes(qSearch)
      );
    }

    const totalElements = list.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / limit));
    const start = (page - 1) * limit;
    const data = list.slice(start, start + limit);

    return {
      info: { currentPage: page, totalPages, totalElements },
      data,
    };
  },

  async setReadStatus(id: string, read: boolean): Promise<IContactMsg> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      const idx = mockDb.messages.findIndex((m) => m.id === id);
      if (idx === -1) throw new Error('Mensaje no encontrado');

      const updated: IContactMsg = { ...mockDb.messages[idx], read };
      mockDb.messages[idx] = updated;
      return updated;
    }

    const msgRef = doc(getDb(), 'messages', id);
    const snap = await getDoc(msgRef);
    if (!snap.exists()) throw new Error('Mensaje no encontrado');

    await updateDoc(msgRef, { read });
    return mapMessageDoc(snap.id, {
      ...(snap.data() as Record<string, unknown>),
      read,
    });
  },

  async delete(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      mockDb.messages = mockDb.messages.filter((m) => m.id !== id);
      return;
    }

    await deleteDoc(doc(getDb(), 'messages', id));
  },
};

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore';
import { mockDb, mockDelay } from '../../../shared/mockDb';
import { toIsoString } from '../../../shared/firestoreUtils';
import type { ILogger, LogFilterParams, PaginatedLogsResponse } from './configTypes';

function mapLogDoc(id: string, data: Record<string, unknown>): ILogger {
  return {
    id,
    levelName: String(data.levelName ?? 'INFO'),
    levelCode: Number(data.levelCode ?? 30),
    message: String(data.message ?? ''),
    type: data.type !== undefined && data.type !== null ? String(data.type) : null,
    status: data.status !== undefined && data.status !== null ? Number(data.status) : null,
    stack: data.stack !== undefined && data.stack !== null ? String(data.stack) : null,
    contexts: Array.isArray(data.contexts) ? data.contexts.map(String) : [],
    pid: Number(data.pid ?? 0),
    time: Number(data.time ?? Date.now()),
    hostname: String(data.hostname ?? 'cloud-functions'),
    keep: Boolean(data.keep ?? false),
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

/**
 * Servicio de Logs del sistema.
 * Conecta con la colección 'systemLogs' en Firestore (generados por Cloud Functions).
 */
export const configApi = {
  async getLogs(params?: LogFilterParams): Promise<PaginatedLogsResponse> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 10;
    const order = params?.order ?? 'DESC';
    const search = params?.search?.trim().toLowerCase() || '';
    const searchField = params?.searchField || 'message';

    let list: ILogger[];

    if (!isFirebaseConfigured) {
      await mockDelay(150);
      list = [...mockDb.logs];
      list.sort((a, b) => (order === 'DESC' ? b.time - a.time : a.time - b.time));
    } else {
      const q = query(
        collection(getDb(), 'systemLogs'),
        orderBy('time', order === 'ASC' ? 'asc' : 'desc')
      );
      const snap = await getDocs(q);
      list = snap.docs.map((d) => mapLogDoc(d.id, d.data() as Record<string, unknown>));
    }

    if (search) {
      list = list.filter((log) => {
        if (searchField === 'levelName') {
          return String(log.levelName).toLowerCase().includes(search);
        }
        if (searchField === 'status') {
          return String(log.status ?? '').includes(search);
        }
        return log.message.toLowerCase().includes(search);
      });
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const data = list.slice(start, start + limit);

    return {
      info: { total, page, limit, totalPages },
      data,
    };
  },

  async toggleLogKeep(id: string, keep: boolean): Promise<ILogger> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      const idx = mockDb.logs.findIndex((l) => l.id === id);
      if (idx === -1) throw new Error('Registro no encontrado');

      const updated: ILogger = { ...mockDb.logs[idx], keep };
      mockDb.logs[idx] = updated;
      return updated;
    }

    const logRef = doc(getDb(), 'systemLogs', id);
    const snap = await getDoc(logRef);
    if (!snap.exists()) throw new Error('Registro no encontrado');

    await updateDoc(logRef, {
      keep,
      updatedAt: serverTimestamp(),
    });

    return mapLogDoc(snap.id, {
      ...(snap.data() as Record<string, unknown>),
      keep,
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteLog(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      mockDb.logs = mockDb.logs.filter((l) => l.id !== id);
      return;
    }

    await deleteDoc(doc(getDb(), 'systemLogs', id));
  },

  async deleteAllLogs(): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      // Purga únicamente los logs que NO están protegidos (keep === false)
      mockDb.logs = mockDb.logs.filter((l) => l.keep);
      return;
    }

    const db = getDb();
    const q = query(collection(db, 'systemLogs'), where('keep', '==', false));
    const snap = await getDocs(q);
    if (snap.empty) return;

    const BATCH_LIMIT = 450;
    for (let i = 0; i < snap.docs.length; i += BATCH_LIMIT) {
      const batch = writeBatch(db);
      const chunk = snap.docs.slice(i, i + BATCH_LIMIT);
      for (const logDoc of chunk) {
        batch.delete(logDoc.ref);
      }
      await batch.commit();
    }
  },
};

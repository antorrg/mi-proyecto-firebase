import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore';
import { mockDb, mockDelay, generateMockId } from '../../../shared/mockDb';
import { toIsoString } from '../../../shared/firestoreUtils';
import type {
  IVideo,
  IVideoGroup,
  SingleVideoGroupResponse,
  VGQuery,
  CreateVideoDTO,
  CreateVideoGroupDTO,
  UpdateVideoDTO,
  UpdateVideoGroupDTO,
} from './videosTypes';

function generateVideoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vid_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function mapVideoGroupDoc(id: string, data: Record<string, unknown>): IVideoGroup & { createdAt?: string } {
  const rawVideos = Array.isArray(data.videos) ? (data.videos as Record<string, unknown>[]) : [];
  const videos: IVideo[] = rawVideos.map((v) => ({
    id: String(v.id ?? ''),
    videoGroupId: String(v.videoGroupId ?? id),
    name: String(v.name ?? ''),
    youtubeId: String(v.youtubeId ?? ''),
    enabled: Boolean(v.enabled ?? true),
  }));

  return {
    id,
    productId: String(data.productId ?? id),
    productTitle: String(data.productTitle ?? ''),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    enabled: Boolean(data.enabled ?? true),
    videos,
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
  };
}

/**
 * Servicio de Videos.
 * En Firestore usa la colección 'videos' con 1 grupo por producto (ID del documento == productId).
 */
export const videosApi = {
  async getGroups(queryParams?: VGQuery): Promise<SingleVideoGroupResponse> {
    const page = queryParams?.page ?? 1;
    const limit = queryParams?.limit ?? 6;

    if (!isFirebaseConfigured) {
      await mockDelay(150);
      const totalPages = Math.max(1, Math.ceil(mockDb.videoGroups.length / limit));
      const start = (page - 1) * limit;
      const slice = mockDb.videoGroups.slice(start, start + limit).map((g) => ({
        id: g.id,
        title: g.title,
        productTitle: g.productTitle,
        description: g.description,
        productId: g.productId,
        enabled: g.enabled,
      }));

      return {
        info: { page, limit, totalPages },
        data: slice,
      };
    }

    const snap = await getDocs(collection(getDb(), 'videos'));
    const all = snap.docs
      .map((d) => mapVideoGroupDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });

    const totalPages = Math.max(1, Math.ceil(all.length / limit));
    const start = (page - 1) * limit;
    const slice = all.slice(start, start + limit).map((g) => ({
      id: g.id,
      title: g.title,
      productTitle: g.productTitle,
      description: g.description,
      productId: g.productId,
      enabled: g.enabled,
    }));

    return {
      info: { page, limit, totalPages },
      data: slice,
    };
  },

  async getGroupById(id: string): Promise<IVideoGroup | null> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      return mockDb.videoGroups.find((g) => g.id === id) ?? null;
    }

    const snap = await getDoc(doc(getDb(), 'videos', id));
    if (!snap.exists()) return null;
    const mapped = mapVideoGroupDoc(snap.id, snap.data() as Record<string, unknown>);
    return {
      id: mapped.id,
      productId: mapped.productId,
      productTitle: mapped.productTitle,
      title: mapped.title,
      description: mapped.description,
      enabled: mapped.enabled,
      videos: mapped.videos,
    };
  },

  async createGroup(payload: CreateVideoGroupDTO): Promise<IVideoGroup> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const groupId = payload.productId || generateMockId('vidgrp');
      const prod = mockDb.products.find((p) => p.id === payload.productId);
      const created: IVideoGroup = {
        id: groupId,
        productId: payload.productId,
        productTitle: payload.productTitle || prod?.title || payload.productId,
        title: payload.title,
        description: payload.description,
        enabled: true,
        videos: payload.videos.map((v) => ({
          id: generateMockId('vid'),
          videoGroupId: groupId,
          name: v.name,
          youtubeId: v.youtubeId,
          enabled: true,
        })),
      };
      mockDb.videoGroups = [created, ...mockDb.videoGroups];
      return created;
    }

    const groupId = payload.productId.trim();
    const docRef = doc(getDb(), 'videos', groupId);
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      throw new Error(
        'Este producto ya tiene un grupo de videos asignado. Edítalo o añade videos desde su detalle.'
      );
    }

    let productTitle = payload.productTitle?.trim() || '';
    if (!productTitle) {
      const prodSnap = await getDoc(doc(getDb(), 'products', groupId));
      productTitle = prodSnap.exists() ? String(prodSnap.data()?.title ?? groupId) : groupId;
    }

    const videos: IVideo[] = payload.videos.map((v) => ({
      id: generateVideoId(),
      videoGroupId: groupId,
      name: v.name,
      youtubeId: v.youtubeId,
      enabled: true,
    }));

    await setDoc(docRef, {
      productId: groupId,
      productTitle,
      title: payload.title,
      description: payload.description,
      enabled: true,
      videos,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: groupId,
      productId: groupId,
      productTitle,
      title: payload.title,
      description: payload.description,
      enabled: true,
      videos,
    };
  },

  async updateGroup(id: string, payload: UpdateVideoGroupDTO): Promise<IVideoGroup> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      const idx = mockDb.videoGroups.findIndex((g) => g.id === id);
      if (idx === -1) throw new Error('Grupo de videos no encontrado');

      const current = mockDb.videoGroups[idx];
      const updated: IVideoGroup = {
        ...current,
        title: payload.title ?? current.title,
        description: payload.description ?? current.description,
        enabled: payload.enabled ?? current.enabled,
      };
      mockDb.videoGroups[idx] = updated;
      return updated;
    }

    const docRef = doc(getDb(), 'videos', id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Grupo de videos no encontrado');

    const current = mapVideoGroupDoc(snap.id, snap.data() as Record<string, unknown>);
    const nextTitle = payload.title ?? current.title;
    const nextDescription = payload.description ?? current.description;
    const nextEnabled = payload.enabled ?? current.enabled;

    await updateDoc(docRef, {
      title: nextTitle,
      description: nextDescription,
      enabled: nextEnabled,
      updatedAt: serverTimestamp(),
    });

    return {
      id: current.id,
      productId: current.productId,
      productTitle: current.productTitle,
      title: nextTitle,
      description: nextDescription,
      enabled: nextEnabled,
      videos: current.videos,
    };
  },

  async deleteGroup(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      mockDb.videoGroups = mockDb.videoGroups.filter((g) => g.id !== id);
      return;
    }

    await deleteDoc(doc(getDb(), 'videos', id));
  },

  async createVideo(payload: CreateVideoDTO): Promise<IVideo> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      const group = mockDb.videoGroups.find((g) => g.id === payload.videoGroupId);
      if (!group) throw new Error('Grupo de videos no encontrado');

      const newVideo: IVideo = {
        id: generateMockId('vid'),
        videoGroupId: group.id,
        name: payload.name,
        youtubeId: payload.youtubeId,
        enabled: true,
      };
      group.videos = [...group.videos, newVideo];
      return newVideo;
    }

    const groupId = payload.videoGroupId?.trim();
    if (!groupId) throw new Error('Grupo de videos no especificado');

    const docRef = doc(getDb(), 'videos', groupId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Grupo de videos no encontrado');

    const current = mapVideoGroupDoc(snap.id, snap.data() as Record<string, unknown>);
    const newVideo: IVideo = {
      id: generateVideoId(),
      videoGroupId: current.id,
      name: payload.name,
      youtubeId: payload.youtubeId,
      enabled: true,
    };

    await updateDoc(docRef, {
      videos: [...current.videos, newVideo],
      updatedAt: serverTimestamp(),
    });

    return newVideo;
  },

  async updateVideo(
    videoId: string,
    payload: UpdateVideoDTO,
    videoGroupId?: string
  ): Promise<IVideo> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      for (const group of mockDb.videoGroups) {
        if (videoGroupId && group.id !== videoGroupId) continue;
        const idx = group.videos.findIndex((v) => v.id === videoId);
        if (idx !== -1) {
          const current = group.videos[idx];
          const updated: IVideo = {
            ...current,
            name: payload.name ?? current.name,
            youtubeId: payload.youtubeId ?? current.youtubeId,
          };
          group.videos[idx] = updated;
          return updated;
        }
      }
      throw new Error('Video no encontrado');
    }

    let targetGroup: IVideoGroup | null = null;
    if (videoGroupId) {
      targetGroup = await this.getGroupById(videoGroupId);
    } else {
      const snap = await getDocs(collection(getDb(), 'videos'));
      for (const d of snap.docs) {
        const g = mapVideoGroupDoc(d.id, d.data() as Record<string, unknown>);
        if (g.videos.some((v) => v.id === videoId)) {
          targetGroup = g;
          break;
        }
      }
    }

    if (!targetGroup) throw new Error('Video no encontrado');

    const idx = targetGroup.videos.findIndex((v) => v.id === videoId);
    if (idx === -1) throw new Error('Video no encontrado');

    const current = targetGroup.videos[idx];
    const updated: IVideo = {
      ...current,
      name: payload.name ?? current.name,
      youtubeId: payload.youtubeId ?? current.youtubeId,
    };

    const nextVideos = [...targetGroup.videos];
    nextVideos[idx] = updated;

    await updateDoc(doc(getDb(), 'videos', targetGroup.id), {
      videos: nextVideos,
      updatedAt: serverTimestamp(),
    });

    return updated;
  },

  async deleteVideo(videoId: string, videoGroupId?: string): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      mockDb.videoGroups = mockDb.videoGroups.map((g) => ({
        ...g,
        videos: g.videos.filter((v) => v.id !== videoId),
      }));
      return;
    }

    let targetGroup: IVideoGroup | null = null;
    if (videoGroupId) {
      targetGroup = await this.getGroupById(videoGroupId);
    } else {
      const snap = await getDocs(collection(getDb(), 'videos'));
      for (const d of snap.docs) {
        const g = mapVideoGroupDoc(d.id, d.data() as Record<string, unknown>);
        if (g.videos.some((v) => v.id === videoId)) {
          targetGroup = g;
          break;
        }
      }
    }

    if (!targetGroup) return;

    await updateDoc(doc(getDb(), 'videos', targetGroup.id), {
      videos: targetGroup.videos.filter((v) => v.id !== videoId),
      updatedAt: serverTimestamp(),
    });
  },
};

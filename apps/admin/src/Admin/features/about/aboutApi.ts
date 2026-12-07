import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore';
import { mockDb, mockDelay, generateMockId } from '../../../shared/mockDb';
import { imagesApi } from '../images/imagesApi';
import type { IAbout, CreateAboutDTO, UpdateAboutDTO } from './aboutTypes';

const ABOUT_DOC_ID = 'main';

export const aboutApi = {
  async get(): Promise<IAbout | null> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      return mockDb.aboutList[0] ?? null;
    }

    const snap = await getDoc(doc(getDb(), 'about', ABOUT_DOC_ID));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<IAbout, 'id'>),
    };
  },

  async create(payload: CreateAboutDTO): Promise<IAbout> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const created: IAbout = {
        id: generateMockId('about'),
        title: payload.title,
        text: payload.text,
        picture: payload.picture || '',
        imgShow: payload.imgShow ?? false,
        enabled: true,
      };
      mockDb.aboutList = [created];
      return created;
    }

    const docData = {
      title: payload.title,
      text: payload.text,
      picture: payload.picture || '',
      imgShow: payload.imgShow ?? false,
      enabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(getDb(), 'about', ABOUT_DOC_ID), docData);
    return {
      id: ABOUT_DOC_ID,
      title: payload.title,
      text: payload.text,
      picture: payload.picture || '',
      imgShow: payload.imgShow ?? false,
      enabled: true,
    };
  },

  async update(id: string, payload: UpdateAboutDTO): Promise<IAbout> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const idx = mockDb.aboutList.findIndex((a) => a.id === id);
      if (idx === -1) throw new Error('Sección Acerca de no encontrada');

      const current = mockDb.aboutList[idx];
      const updated: IAbout = {
        ...current,
        title: payload.title ?? current.title,
        text: payload.text ?? current.text,
        picture: payload.picture ?? current.picture,
        imgShow: payload.imgShow ?? current.imgShow,
        enabled: payload.enabled ?? current.enabled,
      };
      mockDb.aboutList[idx] = updated;
      return updated;
    }

    const docRef = doc(getDb(), 'about', id || ABOUT_DOC_ID);
    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Sección Acerca de no encontrada');

    const current = snap.data() as Omit<IAbout, 'id'>;
    const nextPicture = payload.picture ?? current.picture ?? '';

    await updateDoc(docRef, {
      title: payload.title ?? current.title,
      text: payload.text ?? current.text,
      picture: nextPicture,
      imgShow: payload.imgShow ?? current.imgShow ?? false,
      enabled: payload.enabled ?? current.enabled,
      updatedAt: serverTimestamp(),
    });

    if (current.picture && nextPicture !== current.picture) {
      await imagesApi.cleanupUnusedImage(current.picture, Boolean(payload.saver));
    }

    return {
      id: snap.id,
      title: payload.title ?? current.title,
      text: payload.text ?? current.text,
      picture: nextPicture,
      imgShow: payload.imgShow ?? current.imgShow ?? false,
      enabled: payload.enabled ?? current.enabled,
    };
  },
};

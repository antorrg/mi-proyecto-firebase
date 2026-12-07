import { doc, getDoc, getDocs, collection, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore';
import { mockDb, mockDelay, generateMockId } from '../../../shared/mockDb';
import { imagesApi } from '../images/imagesApi';
import type { IFrontPage, CreateFrontPageDTO, UpdateFrontPageDTO } from './frontPageTypes';

const FRONT_PAGE_DOC_ID = 'main';

export const frontPageApi = {
  async get(): Promise<IFrontPage | null> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      return mockDb.frontPages[0] ?? null;
    }

    const snap = await getDoc(doc(getDb(), 'frontPage', FRONT_PAGE_DOC_ID));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<IFrontPage, 'id'>),
    };
  },

  async create(payload: CreateFrontPageDTO): Promise<IFrontPage> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const previews = mockDb.products.map((p) => ({
        id: p.id,
        title: p.title,
        shortDescription: p.shortDescription,
        logo: p.logo,
        enabled: p.enabled,
      }));
      const created: IFrontPage = {
        id: generateMockId('fp'),
        title: payload.title,
        metaDescription: payload.metaDescription,
        description: payload.description,
        picture: payload.picture,
        enabled: true,
        productsPreview: previews,
      };
      mockDb.frontPages = [created];
      return created;
    }

    const db = getDb();
    const prodSnaps = await getDocs(collection(db, 'products'));
    const productsPreview = prodSnaps.docs.map((d) => {
      const p = d.data();
      return {
        id: d.id,
        title: p.title || '',
        shortDescription: p.shortDescription || '',
        logo: p.logo || '',
        enabled: Boolean(p.enabled),
      };
    });

    const dataToSave = {
      title: payload.title,
      metaDescription: payload.metaDescription,
      description: payload.description,
      picture: payload.picture,
      enabled: true,
      productsPreview,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'frontPage', FRONT_PAGE_DOC_ID), dataToSave);
    return {
      id: FRONT_PAGE_DOC_ID,
      title: payload.title,
      metaDescription: payload.metaDescription,
      description: payload.description,
      picture: payload.picture,
      enabled: true,
      productsPreview,
    };
  },

  async update(id: string, payload: UpdateFrontPageDTO): Promise<IFrontPage> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const idx = mockDb.frontPages.findIndex((fp) => fp.id === id);
      if (idx === -1) throw new Error('Portada no encontrada');

      const current = mockDb.frontPages[idx];
      const updated: IFrontPage = {
        ...current,
        title: payload.title ?? current.title,
        metaDescription: payload.metaDescription ?? current.metaDescription,
        description: payload.description ?? current.description,
        picture: payload.picture ?? current.picture,
        enabled: payload.enabled ?? current.enabled,
      };
      mockDb.frontPages[idx] = updated;
      return updated;
    }

    const docRef = doc(getDb(), 'frontPage', id || FRONT_PAGE_DOC_ID);
    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Portada no encontrada');

    const current = snap.data() as Omit<IFrontPage, 'id'>;
    const nextPicture = payload.picture ?? current.picture;

    await updateDoc(docRef, {
      title: payload.title ?? current.title,
      metaDescription: payload.metaDescription ?? current.metaDescription,
      description: payload.description ?? current.description,
      picture: nextPicture,
      enabled: payload.enabled ?? current.enabled,
      updatedAt: serverTimestamp(),
    });

    if (current.picture && nextPicture !== current.picture) {
      await imagesApi.cleanupUnusedImage(current.picture, Boolean(payload.saver));
    }

    return {
      id: snap.id,
      ...current,
      title: payload.title ?? current.title,
      metaDescription: payload.metaDescription ?? current.metaDescription,
      description: payload.description ?? current.description,
      picture: nextPicture,
      enabled: payload.enabled ?? current.enabled,
    };
  },
};

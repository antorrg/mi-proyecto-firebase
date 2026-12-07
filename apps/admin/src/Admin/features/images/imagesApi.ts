import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore';
import { getFirebaseStorage } from '@mi-app/firebase/storage';
import { mockDb, mockDelay, generateMockId } from '../../../shared/mockDb';
import { convertImageToWebP } from '../../../shared/imageOptimizer';
import { toIsoString } from '../../../shared/firestoreUtils';
import type { GetImagesResponse, ImageQueries, StoredImage } from './imageTypes';

/**
 * Verifica si una URL de imagen sigue siendo referenciada en frontPage, about o products.
 */
async function isImageStillReferenced(imageUrl: string): Promise<boolean> {
  if (!imageUrl) return false;

  const db = getDb();
  const [fpSnap, aboutSnap, prodSnaps] = await Promise.all([
    getDoc(doc(db, 'frontPage', 'main')),
    getDoc(doc(db, 'about', 'main')),
    getDocs(collection(db, 'products')),
  ]);

  if (fpSnap.exists() && fpSnap.data()?.picture === imageUrl) return true;
  if (aboutSnap.exists() && aboutSnap.data()?.picture === imageUrl) return true;

  for (const pDoc of prodSnaps.docs) {
    const p = pDoc.data();
    if (p.picture === imageUrl || p.logo === imageUrl) return true;
    if (Array.isArray(p.items) && p.items.some((it: { picture?: string }) => it.picture === imageUrl)) {
      return true;
    }
  }

  return false;
}

export const imagesApi = {
  async getAll(queries?: ImageQueries): Promise<GetImagesResponse> {
    const page = queries?.page ?? 1;
    const limit = queries?.limit ?? 12;
    const order = queries?.order ?? 'DESC';

    if (!isFirebaseConfigured) {
      await mockDelay(150);
      const list = [...mockDb.images];
      if (order === 'ASC') list.reverse();

      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      return {
        info: { total, currentPage: page, totalPages, limit },
        data: list.slice(start, start + limit),
      };
    }

    const q = query(
      collection(getDb(), 'images'),
      orderBy('createdAt', order === 'ASC' ? 'asc' : 'desc')
    );
    const snap = await getDocs(q);
    const all: StoredImage[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        imageUrl: data.imageUrl,
        storagePath: data.storagePath,
        createdAt: toIsoString(data.createdAt),
      };
    });

    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    return {
      info: { total, currentPage: page, totalPages, limit },
      data: all.slice(start, start + limit),
    };
  },

  async upload(file: File): Promise<{ url: string; storagePath?: string }> {
    const { blob, filename } = await convertImageToWebP(file);

    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const url = URL.createObjectURL(blob);
      const storagePath = `images/${filename}`;
      mockDb.images = [
        { id: generateMockId('img'), imageUrl: url, storagePath, createdAt: new Date().toISOString() },
        ...mockDb.images,
      ];
      return { url, storagePath };
    }

    const storagePath = `images/${filename}`;
    const storageRef = ref(getFirebaseStorage(), storagePath);
    await uploadBytes(storageRef, blob, { contentType: blob.type || 'image/webp' });
    const imageUrl = await getDownloadURL(storageRef);

    await addDoc(collection(getDb(), 'images'), {
      imageUrl,
      storagePath,
      createdAt: serverTimestamp(),
    });

    return { url: imageUrl, storagePath };
  },

  async delete(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      mockDb.images = mockDb.images.filter((img) => img.id !== id);
      return;
    }

    const imgRef = doc(getDb(), 'images', id);
    const snap = await getDoc(imgRef);
    if (snap.exists()) {
      const storagePath = snap.data()?.storagePath as string | undefined;
      if (storagePath) {
        try {
          await deleteObject(ref(getFirebaseStorage(), storagePath));
        } catch (err: unknown) {
          const code = (err as { code?: string })?.code;
          if (code !== 'storage/object-not-found') {
            console.warn('No se pudo borrar el archivo en Storage:', err);
          }
        }
      }
      await deleteDoc(imgRef);
    }
  },

  /**
   * Limpia de Storage y Firestore una imagen reemplazada o eliminada si `saver === false`
   * y si ningún otro documento la sigue referenciando.
   */
  async cleanupUnusedImage(imageUrl?: string | null, saver = false): Promise<void> {
    if (saver || !imageUrl || !isFirebaseConfigured) return;

    try {
      const stillUsed = await isImageStillReferenced(imageUrl);
      if (stillUsed) return;

      const q = query(collection(getDb(), 'images'), where('imageUrl', '==', imageUrl));
      const snap = await getDocs(q);
      for (const imgDoc of snap.docs) {
        await this.delete(imgDoc.id);
      }
    } catch (err) {
      console.warn('[imagesApi] Error al limpiar imagen huérfana:', err);
    }
  },
};

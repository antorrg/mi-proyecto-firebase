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
import {
  mockDb,
  mockDelay,
  generateMockId,
  syncProductsPreviewInFrontPage,
} from '../../../shared/mockDb';
import { toIsoString } from '../../../shared/firestoreUtils';
import { imagesApi } from '../images/imagesApi';
import type {
  IProduct,
  Item,
  CreateProductDTO,
  UpdateProductDTO,
  UpdateItemDTO,
} from './productTypes';

function generateItemId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function mapProductDoc(id: string, data: Record<string, unknown>): IProduct {
  const rawItems = Array.isArray(data.items) ? (data.items as Record<string, unknown>[]) : [];
  const items: Item[] = rawItems.map((it) => ({
    id: String(it.id ?? ''),
    productId: String(it.productId ?? id),
    picture: String(it.picture ?? ''),
    text: String(it.text ?? ''),
    enabled: Boolean(it.enabled ?? true),
    createdAt: it.createdAt ? toIsoString(it.createdAt) : undefined,
    updatedAt: it.updatedAt ? toIsoString(it.updatedAt) : undefined,
  }));

  return {
    id,
    title: String(data.title ?? ''),
    picture: String(data.picture ?? ''),
    logo: String(data.logo ?? ''),
    metaDescription: String(data.metaDescription ?? ''),
    shortDescription: String(data.shortDescription ?? ''),
    description: String(data.description ?? ''),
    isActive: Boolean(data.isActive ?? true),
    url: String(data.url ?? ''),
    enabled: Boolean(data.enabled ?? true),
    items,
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

/**
 * Servicio de Productos e Items (Variantes).
 * Conecta con la colección 'products' en Firestore (con items embebidos)
 * y limpia imágenes reemplazadas en Storage cuando saver === false.
 * La sincronización de 'frontPage.productsPreview' la ejecuta Cloud Functions.
 */
export const productApi = {
  async getAll(): Promise<IProduct[]> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      return [...mockDb.products];
    }

    const snap = await getDocs(collection(getDb(), 'products'));
    const products = snap.docs.map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>));
    return products.sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  },

  async getById(id: string): Promise<IProduct | null> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      return mockDb.products.find((p) => p.id === id) ?? null;
    }

    const snap = await getDoc(doc(getDb(), 'products', id));
    if (!snap.exists()) return null;
    return mapProductDoc(snap.id, snap.data() as Record<string, unknown>);
  },

  async create(payload: CreateProductDTO): Promise<IProduct> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const productId = generateMockId('prod');
      const items: Item[] = (payload.items || []).map((it) => ({
        id: generateMockId('item'),
        productId,
        picture: it.picture,
        text: it.text,
        enabled: true,
      }));

      const created: IProduct = {
        id: productId,
        title: payload.title,
        picture: payload.picture,
        logo: payload.logo,
        metaDescription: payload.metaDescription,
        shortDescription: payload.shortDescription,
        description: payload.description,
        isActive: payload.isActive ?? true,
        url: payload.url || '',
        enabled: true,
        items,
        createdAt: new Date().toISOString(),
      };

      mockDb.products = [created, ...mockDb.products];
      syncProductsPreviewInFrontPage();
      return created;
    }

    const docRef = doc(collection(getDb(), 'products'));
    const nowIso = new Date().toISOString();
    const items: Item[] = (payload.items || []).map((it) => ({
      id: generateItemId(),
      productId: docRef.id,
      picture: it.picture,
      text: it.text,
      enabled: true,
      createdAt: nowIso,
    }));

    const docData = {
      title: payload.title,
      picture: payload.picture,
      logo: payload.logo,
      metaDescription: payload.metaDescription,
      shortDescription: payload.shortDescription,
      description: payload.description ?? '',
      isActive: payload.isActive ?? true,
      url: payload.url ?? '',
      enabled: true,
      items,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, docData);
    return {
      id: docRef.id,
      ...docData,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  },

  async update(id: string, payload: UpdateProductDTO): Promise<IProduct> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      const idx = mockDb.products.findIndex((p) => p.id === id);
      if (idx === -1) {
        throw new Error('Producto no encontrado');
      }

      const current = mockDb.products[idx];
      const updated: IProduct = {
        ...current,
        title: payload.title ?? current.title,
        picture: payload.picture ?? current.picture,
        logo: payload.logo ?? current.logo,
        metaDescription: payload.metaDescription ?? current.metaDescription,
        shortDescription: payload.shortDescription ?? current.shortDescription,
        description: payload.description ?? current.description,
        isActive: payload.isActive ?? current.isActive,
        url: payload.url ?? current.url,
        enabled: payload.enabled ?? current.enabled,
        updatedAt: new Date().toISOString(),
      };

      mockDb.products[idx] = updated;
      syncProductsPreviewInFrontPage();
      return updated;
    }

    const docRef = doc(getDb(), 'products', id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      throw new Error('Producto no encontrado');
    }

    const current = mapProductDoc(snap.id, snap.data() as Record<string, unknown>);
    const nextPicture = payload.picture ?? current.picture;
    const nextLogo = payload.logo ?? current.logo;

    await updateDoc(docRef, {
      title: payload.title ?? current.title,
      picture: nextPicture,
      logo: nextLogo,
      metaDescription: payload.metaDescription ?? current.metaDescription,
      shortDescription: payload.shortDescription ?? current.shortDescription,
      description: payload.description ?? current.description,
      isActive: payload.isActive ?? current.isActive,
      url: payload.url ?? current.url,
      enabled: payload.enabled ?? current.enabled,
      updatedAt: serverTimestamp(),
    });

    const saver = Boolean(payload.saver);
    const cleanupPromises: Promise<void>[] = [];
    if (current.picture && current.picture !== nextPicture) {
      cleanupPromises.push(imagesApi.cleanupUnusedImage(current.picture, saver));
    }
    if (current.logo && current.logo !== nextLogo) {
      cleanupPromises.push(imagesApi.cleanupUnusedImage(current.logo, saver));
    }
    if (cleanupPromises.length > 0) {
      await Promise.allSettled(cleanupPromises);
    }

    return {
      ...current,
      title: payload.title ?? current.title,
      picture: nextPicture,
      logo: nextLogo,
      metaDescription: payload.metaDescription ?? current.metaDescription,
      shortDescription: payload.shortDescription ?? current.shortDescription,
      description: payload.description ?? current.description,
      isActive: payload.isActive ?? current.isActive,
      url: payload.url ?? current.url,
      enabled: payload.enabled ?? current.enabled,
      updatedAt: new Date().toISOString(),
    };
  },

  async getItemById(itemId: string, productId?: string): Promise<Item | null> {
    if (!isFirebaseConfigured) {
      await mockDelay(150);
      if (productId) {
        const prod = mockDb.products.find((p) => p.id === productId);
        return prod?.items?.find((it) => it.id === itemId) ?? null;
      }
      for (const prod of mockDb.products) {
        const found = prod.items?.find((it) => it.id === itemId);
        if (found) return found;
      }
      return null;
    }

    if (productId) {
      const prod = await this.getById(productId);
      return prod?.items?.find((it) => it.id === itemId) ?? null;
    }

    const snap = await getDocs(collection(getDb(), 'products'));
    for (const d of snap.docs) {
      const prod = mapProductDoc(d.id, d.data() as Record<string, unknown>);
      const found = prod.items?.find((it) => it.id === itemId);
      if (found) return found;
    }
    return null;
  },

  async updateItem(itemId: string, payload: UpdateItemDTO, productId?: string): Promise<Item> {
    if (!isFirebaseConfigured) {
      await mockDelay(250);
      for (const prod of mockDb.products) {
        if (productId && prod.id !== productId) continue;
        const idx = prod.items?.findIndex((it) => it.id === itemId) ?? -1;
        if (idx !== -1 && prod.items) {
          const current = prod.items[idx];
          const updated: Item = {
            ...current,
            picture: payload.picture ?? current.picture,
            text: payload.text ?? current.text,
            enabled: payload.enabled ?? current.enabled,
            updatedAt: new Date().toISOString(),
          };
          prod.items[idx] = updated;
          return updated;
        }
      }
      throw new Error('Item/variante no encontrado');
    }

    const targetProduct = productId
      ? await this.getById(productId)
      : (await this.getAll()).find((p) => p.items?.some((it) => it.id === itemId)) ?? null;

    if (!targetProduct || !targetProduct.items) {
      throw new Error('Item/variante no encontrado');
    }

    const idx = targetProduct.items.findIndex((it) => it.id === itemId);
    if (idx === -1) {
      throw new Error('Item/variante no encontrado');
    }

    const currentItem = targetProduct.items[idx];
    const nextPicture = payload.picture ?? currentItem.picture;
    const updatedItem: Item = {
      ...currentItem,
      picture: nextPicture,
      text: payload.text ?? currentItem.text,
      enabled: payload.enabled ?? currentItem.enabled,
      updatedAt: new Date().toISOString(),
    };

    const updatedItems = [...targetProduct.items];
    updatedItems[idx] = updatedItem;

    await updateDoc(doc(getDb(), 'products', targetProduct.id), {
      items: updatedItems,
      updatedAt: serverTimestamp(),
    });

    if (currentItem.picture && currentItem.picture !== nextPicture) {
      await imagesApi.cleanupUnusedImage(currentItem.picture, Boolean(payload.saver));
    }

    return updatedItem;
  },

  async deleteProduct(id: string, saver = false): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      mockDb.products = mockDb.products.filter((p) => p.id !== id);
      syncProductsPreviewInFrontPage();
      return;
    }

    const docRef = doc(getDb(), 'products', id);
    const snap = await getDoc(docRef);
    const urlsToClean: string[] = [];

    if (snap.exists()) {
      const prod = mapProductDoc(snap.id, snap.data() as Record<string, unknown>);
      if (prod.picture) urlsToClean.push(prod.picture);
      if (prod.logo) urlsToClean.push(prod.logo);
      for (const item of prod.items || []) {
        if (item.picture) urlsToClean.push(item.picture);
      }
    }

    await deleteDoc(docRef);

    if (!saver && urlsToClean.length > 0) {
      const uniqueUrls = Array.from(new Set(urlsToClean));
      await Promise.allSettled(uniqueUrls.map((url) => imagesApi.cleanupUnusedImage(url, false)));
    }
  },

  async deleteItem(itemId: string, productId?: string, saver = false): Promise<void> {
    if (!isFirebaseConfigured) {
      await mockDelay(200);
      mockDb.products = mockDb.products.map((prod) => ({
        ...prod,
        items: (prod.items || []).filter((it) => it.id !== itemId),
      }));
      return;
    }

    const targetProduct = productId
      ? await this.getById(productId)
      : (await this.getAll()).find((p) => p.items?.some((it) => it.id === itemId)) ?? null;

    if (!targetProduct || !targetProduct.items) return;

    const itemToRemove = targetProduct.items.find((it) => it.id === itemId);
    const remainingItems = targetProduct.items.filter((it) => it.id !== itemId);

    await updateDoc(doc(getDb(), 'products', targetProduct.id), {
      items: remainingItems,
      updatedAt: serverTimestamp(),
    });

    if (itemToRemove?.picture) {
      await imagesApi.cleanupUnusedImage(itemToRemove.picture, saver);
    }
  },
};

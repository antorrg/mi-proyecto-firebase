import type {
  IAbout,
  IContactMessageRecord,
  IFrontPage,
  IProduct,
  IStoredImage,
  ISystemLog,
  IUserProfile,
  ProductVideo,
} from '@mi-app/types';
import {
  aboutData,
  frontPage,
  mockContactMessages,
  mockImages,
  mockLogs,
  mockUsers,
  product,
  productVideos,
} from '../../../../packages/mockData';

const clone = <T,>(data: T): T => JSON.parse(JSON.stringify(data));

export const mockDelay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

export const generateMockId = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).substring(2, 10)}`;

/**
 * Base de datos en memoria para desarrollo sin backend.
 * Cuando se conecte Firestore/Storage, cada featureApi reemplazará estas referencias
 * por llamadas reales al SDK de Firebase.
 */
export const mockDb = {
  frontPages: clone<IFrontPage[]>(frontPage),
  products: clone<IProduct[]>(product),
  aboutList: clone<IAbout[]>(aboutData),
  videoGroups: clone<ProductVideo[]>(productVideos),
  images: clone<IStoredImage[]>(mockImages),
  users: clone<IUserProfile[]>(mockUsers),
  logs: clone<ISystemLog[]>(mockLogs),
  messages: clone<IContactMessageRecord[]>(mockContactMessages),
};

/**
 * Replica la sincronización atómica de `productsPreview` dentro de `frontPage`
 * cada vez que se crea, edita o elimina un producto.
 */
export const syncProductsPreviewInFrontPage = () => {
  const previews = mockDb.products.map((p) => ({
    id: p.id,
    title: p.title,
    shortDescription: p.shortDescription,
    logo: p.logo,
    enabled: p.enabled,
  }));

  mockDb.frontPages = mockDb.frontPages.map((fp) => ({
    ...fp,
    productsPreview: previews,
  }));
};

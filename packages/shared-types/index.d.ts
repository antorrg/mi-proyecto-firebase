export interface Usuario {
  id: string;
  nombre: string;
}

export type UserRoleType = 'USER' | 'ADMIN' | 'OWNER';

export interface IUserProfile {
  id: string;
  email: string;
  role: UserRoleType;
  name: string;
  nickname: string;
  picture: string;
  enabled: boolean;
  createdAt?: string;
}

export interface Item {
  id: string;
  picture: string;
  text: string;
  productId: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface IProduct {
  id: string;
  title: string;
  picture: string;
  logo: string;
  metaDescription: string;
  shortDescription: string;
  description: string;
  isActive: boolean;
  url?: string;
  enabled: boolean;
  items: Item[];
  createdAt?: string;
  updatedAt?: string;
}

export type ProductsPreview = Pick<
  IProduct,
  'id' | 'title' | 'shortDescription' | 'logo' | 'enabled'
>;

export interface IFrontPage {
  id: string;
  picture: string;
  title: string;
  metaDescription: string;
  description: string;
  enabled: boolean;
  productsPreview: ProductsPreview[];
}

export interface IVideoItem {
  id: string;
  name: string;
  youtubeId: string;
  videoGroupId?: string;
  enabled?: boolean;
}

export interface ProductVideo {
  id: string;
  productId: string;
  title: string;
  productTitle: string;
  description: string;
  enabled: boolean;
  videos: IVideoItem[];
}

export interface IAbout {
  id: string;
  title: string;
  text: string;
  picture?: string;
  imgShow?: boolean;
  enabled: boolean;
}

export interface IContactMessage {
  email: string;
  issue: string;
  message: string;
  website?: string;
}

export type EmailDeliveryStatus = 'pending' | 'sent' | 'failed';

export interface IContactMessageRecord {
  id: string;
  email: string;
  issue: string;
  message: string;
  read: boolean;
  emailStatus: EmailDeliveryStatus;
  emailError?: string | null;
  createdAt: string;
  sentAt?: string | null;
}

export interface IStoredImage {
  id: string;
  imageUrl: string;
  storagePath?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type LogLevel = 'FATAL' | 'ERROR' | 'WARN' | 'INFO' | 'DEBUG' | 'TRACE';

export interface ISystemLog {
  id: string;
  levelName: LogLevel | string;
  levelCode: number;
  message: string;
  type?: string | null;
  status?: number | null;
  stack?: string | null;
  contexts?: string[];
  pid: number;
  time: number;
  hostname: string;
  keep: boolean;
  createdAt?: string;
  updatedAt?: string;
}

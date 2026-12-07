import type { IProduct, Item } from '@mi-app/types';

export type { IProduct, Item };

export interface CreateItemInProductDTO {
  picture: string;
  text: string;
}

export interface CreateProductDTO {
  title: string;
  picture: string;
  logo: string;
  metaDescription: string;
  shortDescription: string;
  description: string;
  isActive?: boolean;
  url?: string;
  items?: CreateItemInProductDTO[];
}

export interface UpdateProductDTO {
  title?: string;
  picture?: string;
  logo?: string;
  metaDescription?: string;
  shortDescription?: string;
  description?: string;
  isActive?: boolean;
  url?: string;
  enabled?: boolean;
  saver?: boolean;
}

export interface CreateItemDTO {
  productId: string;
  picture: string;
  text: string;
}

export interface UpdateItemDTO {
  picture?: string;
  text?: string;
  enabled?: boolean;
  saver?: boolean;
}

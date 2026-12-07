import type { IFrontPage } from '@mi-app/types';

export type { IFrontPage };

export interface CreateFrontPageDTO {
  title: string;
  metaDescription: string;
  description: string;
  picture: string;
}

export interface UpdateFrontPageDTO {
  title?: string;
  metaDescription?: string;
  description?: string;
  picture?: string;
  enabled?: boolean;
  saver?: boolean;
}

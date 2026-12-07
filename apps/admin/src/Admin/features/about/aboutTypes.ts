import type { IAbout } from '@mi-app/types';

export type { IAbout };

export interface CreateAboutDTO {
  title: string;
  text: string;
  picture?: string;
  imgShow?: boolean;
}

export interface UpdateAboutDTO {
  title?: string;
  text?: string;
  picture?: string;
  imgShow?: boolean;
  enabled?: boolean;
  saver?: boolean;
}

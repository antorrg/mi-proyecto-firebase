import type { IVideoItem, ProductVideo } from '@mi-app/types';

export type IVideo = IVideoItem;
export type IVideoGroup = ProductVideo;

export interface SingleVideoGroup {
  id: string;
  title: string;
  productTitle: string;
  description: string;
  productId: string;
  enabled: boolean;
}

export interface VGroupInfo {
  page: number;
  limit: number;
  totalPages: number;
}

export interface SingleVideoGroupResponse {
  info: VGroupInfo;
  data: SingleVideoGroup[];
}

export interface VGQuery {
  page?: number;
  limit?: number;
}

export interface CreateVideoDTO {
  videoGroupId?: string;
  name: string;
  youtubeId: string;
}

export interface CreateVideoGroupDTO {
  title: string;
  productTitle?: string;
  description: string;
  productId: string;
  videos: CreateVideoDTO[];
}

export interface UpdateVideoGroupDTO {
  title?: string;
  description?: string;
  enabled?: boolean;
}

export interface UpdateVideoDTO {
  name?: string;
  youtubeId?: string;
  videoGroupId?: string;
}

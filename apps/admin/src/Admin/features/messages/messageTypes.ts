import type { IContactMessageRecord } from '@mi-app/types';

export type IContactMsg = IContactMessageRecord;

export interface MessagePageInfo {
  currentPage: number;
  totalPages: number;
  totalElements: number;
}

export interface PaginatedMessagesResponse {
  info: MessagePageInfo;
  data: IContactMsg[];
}

export type MessageReadFilter = 'all' | 'unread' | 'read';

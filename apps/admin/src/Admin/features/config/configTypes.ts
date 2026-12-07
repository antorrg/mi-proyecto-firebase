import type { ISystemLog, LogLevel } from '@mi-app/types';

export type { LogLevel };
export type ILogger = ISystemLog;

export interface ILogPagesInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedLogsResponse {
  info: ILogPagesInfo;
  data: ILogger[];
}

export interface LogFilterParams {
  searchField?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'ASC' | 'DESC';
}

export type ConfigSubTab = 'logs' | 'messages';

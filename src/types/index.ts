export type UserRole = 'user' | 'admin' | 'contributor';

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarUrl?: string | null;
  bio?: string | null;
  role?: UserRole;
  termsAccepted?: boolean;
  createdAt: string;
  updatedAt?: string;
  datasetsCount?: number;
  downloadsReceived?: number;
  upvotesReceived?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

export type DatasetCategory =
  | 'economics'
  | 'health'
  | 'education'
  | 'environment'
  | 'population'
  | 'infrastructure'
  | 'agriculture'
  | 'technology'
  | 'business'
  | 'tourism'
  | 'energy'
  | 'labor'
  | 'governance';

export type FileFormat = 'csv' | 'json' | 'xlsx' | 'parquet' | 'zip' | 'txt';

export interface DatasetPreview {
  id: string;
  datasetId: string;
  headers: string[];
  rows: Record<string, unknown>[];
  columnTypes: Record<string, 'number' | 'boolean' | 'string'>;
  nullCounts: Record<string, number>;
}

export interface DatasetVersion {
  id: string;
  datasetId: string;
  versionNumber: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  format: string;
  changelog?: string;
  createdAt: string;
}

export interface Dataset {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: DatasetCategory;
  tags: string[];
  format: FileFormat | string;
  fileSize: number;
  fileUrl?: string;
  fileName?: string;
  visibility: 'public' | 'private';
  version: number;
  upvotesCount: number;
  downloadsCount: number;
  bookmarksCount: number;
  hasUpvoted?: boolean;
  hasBookmarked?: boolean;
  authorId: string;
  author?: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string | null;
  };
  preview?: DatasetPreview;
  versions?: DatasetVersion[];
  createdAt: string;
  updatedAt: string;
}

export interface PlatformStats {
  totalDatasets: number;
  totalDownloads: number;
  totalCategories: number;
  totalContributors: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

export interface AutocompleteSuggestion {
  text: string;
  type: 'title' | 'tag' | 'category';
  score?: number;
}

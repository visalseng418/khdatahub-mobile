import axios from 'axios';
import { Platform } from 'react-native';
import { api } from './client';
import {
  Dataset,
  PlatformStats,
  PaginatedResponse,
  DatasetCategory,
} from '@/types';

export interface DatasetQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  sort?: 'recent' | 'popular' | 'relevance' | 'downloads' | 'upvotes';
  tags?: string;
  format?: string;
}

export interface PopularCategoryItem {
  category: DatasetCategory;
  count: number;
}

// Fallback Cambodian mock datasets for offline resilience and demonstration
export const MOCK_CAMBODIAN_DATASETS: Dataset[] = [
  {
    id: 'ds-kh-001',
    slug: 'cambodia-paddy-rice-production-2015-2023',
    title: 'Cambodia Paddy Rice Production & Yield by Province (2015–2023)',
    description:
      'Annual paddy rice production metrics across 25 Cambodian provinces including Battambang, Prey Veng, and Takeo. Contains cultivated area in hectares, seasonal yield, and total metric tonnage collected by MAFF.',
    category: 'agriculture',
    tags: ['paddy-rice', 'battambang', 'agriculture', 'food-security'],
    format: 'csv',
    fileSize: 1468000,
    fileName: 'cambodia_paddy_rice_2015_2023.csv',
    visibility: 'public',
    version: 2,
    upvotesCount: 84,
    downloadsCount: 1420,
    bookmarksCount: 42,
    hasUpvoted: false,
    hasBookmarked: false,
    authorId: 'usr-001',
    author: {
      id: 'usr-001',
      name: 'Sovannarith Keo',
      username: 'sovannarith_k',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120',
    },
    createdAt: '2024-11-10T08:00:00.000Z',
    updatedAt: '2024-11-12T09:30:00.000Z',
  },
  {
    id: 'ds-kh-002',
    slug: 'phnom-penh-consumer-price-index-2020-2024',
    title: 'Phnom Penh Consumer Price Index (CPI) & Inflation Rates (2020–2024)',
    description:
      'Monthly basket metrics covering food, housing, electricity, transport, and communication costs across municipal Phnom Penh markets compiled by the National Institute of Statistics (NIS).',
    category: 'economics',
    tags: ['phnom-penh', 'gdp', 'inflation', 'riel', 'economics'],
    format: 'xlsx',
    fileSize: 2840000,
    fileName: 'phnom_penh_cpi_2020_2024.xlsx',
    visibility: 'public',
    version: 1,
    upvotesCount: 65,
    downloadsCount: 980,
    bookmarksCount: 29,
    hasUpvoted: true,
    hasBookmarked: true,
    authorId: 'usr-002',
    author: {
      id: 'usr-002',
      name: 'Dr. Chanthea Sok',
      username: 'chanthea_econ',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120',
    },
    createdAt: '2024-11-06T14:15:00.000Z',
    updatedAt: '2024-11-06T14:15:00.000Z',
  },
  {
    id: 'ds-kh-003',
    slug: 'national-census-demographic-distribution-2019',
    title: 'General Population Census Demographic Indicators (2019 Final Results)',
    description:
      'Comprehensive disaggregated demographic data from the 2019 General Population Census of Cambodia. Includes age cohorts, urban/rural distribution, sex ratio, and household literacy indicators.',
    category: 'population',
    tags: ['census-2019', 'demographics', 'population', 'education-index'],
    format: 'csv',
    fileSize: 4920000,
    fileName: 'cambodia_census_2019_demographics.csv',
    visibility: 'public',
    version: 3,
    upvotesCount: 112,
    downloadsCount: 2310,
    bookmarksCount: 78,
    hasUpvoted: false,
    hasBookmarked: false,
    authorId: 'usr-003',
    author: {
      id: 'usr-003',
      name: 'Rithy Meng',
      username: 'rithy_data',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120',
    },
    createdAt: '2024-10-28T09:00:00.000Z',
    updatedAt: '2024-11-01T11:20:00.000Z',
  },
  {
    id: 'ds-kh-004',
    slug: 'bakong-digital-payment-retail-transactions-2023',
    title: 'NBC Bakong National QR Payment Volume & Digital Financial Inclusion',
    description:
      'National Bank of Cambodia (NBC) quarterly statistics on Bakong payment gateway volume, KHQR merchant adoption, transaction counts in KHR vs USD, and peer-to-peer wallet transfer trends.',
    category: 'technology',
    tags: ['bakong', 'fintech', 'banking', 'riel', 'foreign-investment'],
    format: 'json',
    fileSize: 856000,
    fileName: 'bakong_retail_transactions_2023.json',
    visibility: 'public',
    version: 1,
    upvotesCount: 148,
    downloadsCount: 3120,
    bookmarksCount: 95,
    hasUpvoted: true,
    hasBookmarked: false,
    authorId: 'usr-001',
    author: {
      id: 'usr-001',
      name: 'Sovannarith Keo',
      username: 'sovannarith_k',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120',
    },
    createdAt: '2024-10-20T16:45:00.000Z',
    updatedAt: '2024-10-22T10:10:00.000Z',
  },
  {
    id: 'ds-kh-005',
    slug: 'siem-reap-angkor-tourist-arrivals-hotel-occupancy-2018-2023',
    title: 'Siem Reap Angkor Park International Arrivals & Hotel Occupancy Rates',
    description:
      'Monthly tourist ticket sales for the Angkor Archaeological Park, direct flight passenger traffic at SAI international airport, and registered hotel room occupancy across Siem Reap municipality.',
    category: 'tourism',
    tags: ['siem-reap', 'tourism', 'hospitality'],
    format: 'csv',
    fileSize: 1120000,
    fileName: 'angkor_tourist_arrivals_2018_2023.csv',
    visibility: 'public',
    version: 2,
    upvotesCount: 53,
    downloadsCount: 840,
    bookmarksCount: 22,
    hasUpvoted: false,
    hasBookmarked: false,
    authorId: 'usr-004',
    author: {
      id: 'usr-004',
      name: 'Serey Vathana',
      username: 'vathana_kh',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120',
    },
    createdAt: '2024-10-15T08:30:00.000Z',
    updatedAt: '2024-10-18T14:00:00.000Z',
  },
];

/**
 * Normalizes dataset object from backend API to client Dataset model
 */
export function normalizeDataset(raw: any): Dataset {
  return {
    id: raw.id,
    slug: raw.slug || raw.id,
    title: raw.title || 'Untitled Dataset',
    description: raw.description || '',
    category: raw.category || 'economics',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    format: raw.format || raw.fileFormat || 'csv',
    fileSize: raw.fileSize || 0,
    fileName: raw.fileName,
    fileUrl: raw.fileUrl,
    visibility: raw.visibility || (raw.isPublic ? 'public' : 'private'),
    version: raw.version || raw.currentVersion || 1,
    upvotesCount: raw.upvotesCount ?? raw.upvoteCount ?? 0,
    downloadsCount: raw.downloadsCount ?? raw.downloadCount ?? 0,
    bookmarksCount: raw.bookmarksCount ?? 0,
    hasUpvoted: Boolean(raw.hasUpvoted),
    hasBookmarked: Boolean(raw.hasBookmarked),
    authorId: raw.authorId || raw.userId || raw.author?.id || '',
    author: raw.author
      ? {
          id: raw.author.id,
          name: raw.author.name || 'Anonymous',
          username: raw.author.username || '',
          avatarUrl: raw.author.avatarUrl || null,
        }
      : undefined,
    preview: raw.preview,
    versions: raw.versions,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
  };
}

export const datasetsApi = {
  /**
   * Fetch paginated datasets with filters
   */
  async getDatasets(params: DatasetQueryParams = {}): Promise<PaginatedResponse<Dataset>> {
    try {
      // Map sort options to backend supported values ('recent' | 'popular' | 'relevance')
      let backendSort: 'recent' | 'popular' | 'relevance' | undefined = undefined;
      if (params.sort === 'recent') backendSort = 'recent';
      else if (params.sort === 'popular' || params.sort === 'downloads' || params.sort === 'upvotes') backendSort = 'popular';
      else if (params.sort === 'relevance') backendSort = 'relevance';

      const apiParams: Record<string, any> = { ...params };
      if (backendSort) {
        apiParams.sort = backendSort;
      } else {
        delete apiParams.sort;
      }
      if (!apiParams.search) delete apiParams.search;
      if (!apiParams.category) delete apiParams.category;
      if (!apiParams.tags) delete apiParams.tags;
      if (!apiParams.format) delete apiParams.format;

      const response = await api.get<any>('/datasets', {
        params: apiParams,
      });

      const rawData = response.data;
      const rawList = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.data)
        ? rawData.data
        : [];

      if (rawList.length > 0 || (rawData && typeof rawData.total === 'number')) {
        const datasets = rawList.map(normalizeDataset);
        const page = rawData?.page ?? (params.page || 1);
        const limit = rawData?.limit ?? (params.limit || 10);
        const total = rawData?.total ?? (rawData?.pagination?.total ?? datasets.length);
        const totalPages =
          rawData?.totalPages ?? rawData?.pagination?.totalPages ?? (Math.ceil(total / limit) || 1);
        const hasNextPage =
          rawData?.pagination?.hasNextPage ?? (page < totalPages);

        return {
          data: datasets,
          pagination: {
            total,
            page,
            limit,
            totalPages,
            hasNextPage,
          },
        };
      }
      return this.filterMockDatasets(params);
    } catch {
      return this.filterMockDatasets(params);
    }
  },

  /**
   * Fetch Trie autocomplete suggestions from backend
   */
  async getSuggestions(query: string): Promise<string[]> {
    const q = query.trim();
    if (!q) return [];
    try {
      const response = await api.get<{ suggestions: string[] }>('/datasets/suggest', {
        params: { q },
      });
      if (response.data && Array.isArray(response.data.suggestions)) {
        return response.data.suggestions;
      }
      return [];
    } catch {
      return [];
    }
  },

  /**
   * Health check
   */
  async checkHealth(): Promise<{ status: string; timestamp: string }> {
    try {
      const rootUrl = api.defaults.baseURL?.replace(/\/api\/?$/, '') || 'http://localhost:5000';
      const response = await axios.get<{ status: string; timestamp: string }>(`${rootUrl}/health`, {
        timeout: 3000,
      });
      return response.data;
    } catch {
      return { status: 'offline', timestamp: new Date().toISOString() };
    }
  },

  /**
   * Fetch platform statistics
   */
  async getPlatformStats(): Promise<PlatformStats> {
    try {
      const response = await api.get<any>('/datasets/stats');
      if (response.data) {
        return {
          totalDatasets: response.data.totalDatasets ?? response.data.total ?? 12,
          totalDownloads: response.data.totalDownloads ?? 0,
          totalCategories: response.data.totalCategories ?? response.data.categoryCount ?? 13,
          totalContributors: response.data.totalContributors ?? response.data.contributorCount ?? 2,
        };
      }
      return {
        totalDatasets: 184,
        totalDownloads: 12450,
        totalCategories: 13,
        totalContributors: 46,
      };
    } catch {
      return {
        totalDatasets: 184,
        totalDownloads: 12450,
        totalCategories: 13,
        totalContributors: 46,
      };
    }
  },

  /**
   * Fetch popular categories
   */
  async getPopularCategories(): Promise<PopularCategoryItem[]> {
    try {
      const response = await api.get<any>('/datasets/categories/popular');
      if (response.data) {
        const rawCats = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data.categories)
          ? response.data.categories
          : [];
        if (rawCats.length > 0) {
          return rawCats.map((c: any) => ({
            category: c.category || c.name || 'economics',
            count: c.count || 0,
          }));
        }
      }
      return [
        { category: 'agriculture', count: 34 },
        { category: 'economics', count: 28 },
        { category: 'population', count: 22 },
        { category: 'technology', count: 19 },
        { category: 'tourism', count: 16 },
        { category: 'education', count: 14 },
      ];
    } catch {
      return [
        { category: 'agriculture', count: 34 },
        { category: 'economics', count: 28 },
        { category: 'population', count: 22 },
        { category: 'technology', count: 19 },
        { category: 'tourism', count: 16 },
        { category: 'education', count: 14 },
      ];
    }
  },

  /**
   * Fetch popular tags
   */
  async getPopularTags(): Promise<string[]> {
    try {
      const response = await api.get<any>('/datasets/tags/popular');
      if (response.data) {
        const rawTags = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data.tags)
          ? response.data.tags
          : [];
        if (rawTags.length > 0) {
          return rawTags.map((t: any) => (typeof t === 'string' ? t : t.tag || String(t)));
        }
      }
      return [
        'phnom-penh',
        'census-2019',
        'paddy-rice',
        'siem-reap',
        'gdp',
        'bakong',
        'tonle-sap',
        'battambang',
      ];
    } catch {
      return [
        'phnom-penh',
        'census-2019',
        'paddy-rice',
        'siem-reap',
        'gdp',
        'bakong',
        'tonle-sap',
        'battambang',
      ];
    }
  },

  /**
   * Fetch single dataset by slug or ID with schema & preview rows
   */
  async getDatasetBySlug(slug: string): Promise<Dataset> {
    try {
      const response = await api.get<any>(`/datasets/${slug}`);
      if (response.data) {
        return normalizeDataset(response.data);
      }
      throw new Error('Dataset not found');
    } catch (error) {
      // Offline fallback: find in mock datasets
      const mock = MOCK_CAMBODIAN_DATASETS.find(
        (d) => d.slug === slug || d.id === slug
      );
      if (mock) return mock;
      throw error;
    }
  },

  /**
   * Fetch Cloudflare R2 presigned download URL
   */
  async getDatasetDownloadUrl(id: string): Promise<{ url: string; fileName: string }> {
    const response = await api.get<{ url: string; fileName: string }>(`/datasets/${id}/download`);
    return response.data;
  },

  /**
   * Fetch top platform contributors
   */
  async getTopContributors(): Promise<{
    id: string;
    name: string;
    avatarUrl: string | null;
    bio: string | null;
    username: string;
    datasetCount: number;
  }[]> {
    try {
      const response = await api.get<any[]>('/datasets/contributors/top');
      if (Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    } catch {
      return [];
    }
  },

  /**
   * Fetch file entries inside a ZIP dataset archive
   */
  async getZipEntries(id: string): Promise<{ name: string; size: number; previewable: boolean }[]> {
    try {
      const response = await api.get<{ entries: { name: string; size: number; previewable: boolean }[] }>(
        `/datasets/${id}/zip-entries`
      );
      return response.data?.entries || [];
    } catch {
      return [];
    }
  },

  /**
   * Fetch tabular preview for a file entry inside a ZIP archive
   */
  async getZipEntryPreview(id: string, entry: string): Promise<any> {
    const response = await api.get<any>(`/datasets/${id}/zip-preview`, {
      params: { entry },
    });
    return response.data;
  },

  /**
   * Fetch version history of a dataset
   */
  async getDatasetVersions(id: string): Promise<any[]> {
    try {
      const response = await api.get<any[]>(`/datasets/${id}/versions`);
      return Array.isArray(response.data) ? response.data : [];
    } catch {
      return [];
    }
  },

  /**
   * Upload and publish a new dataset
   */
  async uploadDataset(formData: FormData): Promise<Dataset> {
    const response = await api.post<any>('/datasets', formData, {
      headers: {
        // On web, let the browser set Content-Type with the multipart boundary automatically
        'Content-Type': Platform.OS === 'web' ? undefined : 'multipart/form-data',
      },
    });
    return normalizeDataset(response.data);
  },

  /**
   * Update dataset metadata (Title, description, category, tags, visibility)
   */
  async updateDataset(id: string, payload: Partial<Dataset>): Promise<Dataset> {
    const response = await api.put<any>(`/datasets/${id}`, payload);
    return normalizeDataset(response.data);
  },

  /**
   * Archive (soft-delete) dataset
   */
  async archiveDataset(id: string): Promise<void> {
    await api.post(`/datasets/${id}/archive`);
  },

  /**
   * Restore archived dataset
   */
  async unarchiveDataset(id: string): Promise<void> {
    await api.post(`/datasets/${id}/unarchive`);
  },

  /**
   * Permanently delete dataset and R2 storage objects
   */
  async deleteDataset(id: string): Promise<void> {
    await api.delete(`/datasets/${id}`);
  },

  /**
   * Fetch current user's bookmarked datasets
   */
  async getMyBookmarks(params: { page?: number; limit?: number } = {}): Promise<PaginatedResponse<Dataset>> {
    try {
      const response = await api.get<any>('/users/me/bookmarks', { params });
      const rawData = response.data;
      const rawList = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.data)
        ? rawData.data
        : [];

      if (rawList.length > 0 || (rawData && typeof rawData.total === 'number')) {
        const datasets = rawList.map(normalizeDataset);
        const page = rawData?.page ?? (params.page || 1);
        const limit = rawData?.limit ?? (params.limit || 10);
        const total = rawData?.total ?? datasets.length;
        const totalPages =
          rawData?.totalPages ?? (Math.ceil(total / limit) || 1);
        const hasNextPage = page < totalPages;

        return {
          data: datasets,
          pagination: {
            total,
            page,
            limit,
            totalPages,
            hasNextPage,
          },
        };
      }
      return {
        data: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false },
      };
    } catch {
      return {
        data: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false },
      };
    }
  },

  /**
   * Toggle dataset upvote
   */
  async toggleUpvote(id: string): Promise<{ upvoted: boolean; count: number }> {
    try {
      const response = await api.post<{ upvoted: boolean; count?: number; upvoteCount?: number }>(
        `/datasets/${id}/upvote`
      );
      return {
        upvoted: Boolean(response.data?.upvoted),
        count: response.data?.count ?? response.data?.upvoteCount ?? 0,
      };
    } catch {
      // Offline fallback toggle
      const ds = MOCK_CAMBODIAN_DATASETS.find((d) => d.id === id);
      const isUpvoted = !ds?.hasUpvoted;
      if (ds) {
        ds.hasUpvoted = isUpvoted;
        ds.upvotesCount += isUpvoted ? 1 : -1;
      }
      return { upvoted: isUpvoted, count: ds?.upvotesCount ?? 1 };
    }
  },

  /**
   * Toggle dataset bookmark
   */
  async toggleBookmark(id: string): Promise<{ bookmarked: boolean }> {
    try {
      const response = await api.post<{ bookmarked: boolean }>(`/datasets/${id}/bookmark`);
      return response.data;
    } catch {
      const ds = MOCK_CAMBODIAN_DATASETS.find((d) => d.id === id);
      const isBookmarked = !ds?.hasBookmarked;
      if (ds) {
        ds.hasBookmarked = isBookmarked;
        ds.bookmarksCount += isBookmarked ? 1 : -1;
      }
      return { bookmarked: isBookmarked };
    }
  },

  /**
   * Helper to filter mock datasets in offline mode
   */
  filterMockDatasets(params: DatasetQueryParams): PaginatedResponse<Dataset> {
    let result = [...MOCK_CAMBODIAN_DATASETS];

    if (params.search) {
      const q = params.search.toLowerCase();
      result = result.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (params.category) {
      result = result.filter((d) => d.category.toLowerCase() === params.category?.toLowerCase());
    }

    if (params.format) {
      result = result.filter(
        (d) => d.format?.toLowerCase() === params.format?.toLowerCase()
      );
    }

    if (params.tags) {
      const tagList = params.tags.split(',').map((t) => t.trim().toLowerCase());
      result = result.filter((d) => d.tags.some((t) => tagList.includes(t.toLowerCase())));
    }

    if (params.sort === 'downloads') {
      result.sort((a, b) => b.downloadsCount - a.downloadsCount);
    } else if (params.sort === 'upvotes') {
      result.sort((a, b) => b.upvotesCount - a.upvotesCount);
    } else {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const page = params.page || 1;
    const limit = params.limit || 10;
    const start = (page - 1) * limit;
    const paginated = result.slice(start, start + limit);

    return {
      data: paginated,
      pagination: {
        total: result.length,
        page,
        limit,
        totalPages: Math.ceil(result.length / limit) || 1,
        hasNextPage: start + limit < result.length,
      },
    };
  },
};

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
  sort?: 'recent' | 'downloads' | 'upvotes';
  tags?: string;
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

export const datasetsApi = {
  /**
   * Fetch paginated datasets with filters
   */
  async getDatasets(params: DatasetQueryParams = {}): Promise<PaginatedResponse<Dataset>> {
    try {
      const response = await api.get<PaginatedResponse<Dataset>>('/datasets', {
        params,
      });
      if (response.data && Array.isArray(response.data.data) && response.data.data.length > 0) {
        return response.data;
      }
      return this.filterMockDatasets(params);
    } catch {
      return this.filterMockDatasets(params);
    }
  },

  /**
   * Fetch platform statistics
   */
  async getPlatformStats(): Promise<PlatformStats> {
    try {
      const response = await api.get<PlatformStats>('/datasets/stats');
      if (response.data && response.data.totalDatasets > 0) {
        return response.data;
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
      const response = await api.get<PopularCategoryItem[]>('/datasets/categories/popular');
      if (response.data && response.data.length > 0) {
        return response.data;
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
      const response = await api.get<string[]>('/datasets/tags/popular');
      if (response.data && response.data.length > 0) {
        return response.data;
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
   * Toggle dataset upvote
   */
  async toggleUpvote(id: string): Promise<{ upvoted: boolean; count: number }> {
    try {
      const response = await api.post<{ upvoted: boolean; count: number }>(`/datasets/${id}/upvote`);
      return response.data;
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

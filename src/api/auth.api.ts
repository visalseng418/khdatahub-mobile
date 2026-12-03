import { api } from './client';
import { AuthResponse, User, Dataset, PaginatedResponse } from '@/types';
import { normalizeDataset } from './datasets.api';

export const authApi = {
  /**
   * Fetch current authenticated user's profile
   */
  async getMe(): Promise<User> {
    const response = await api.get<any>('/auth/me');
    return response.data.user || response.data;
  },

  /**
   * Validate username availability in real-time
   */
  async checkUsername(username: string): Promise<boolean> {
    try {
      const response = await api.get<{ available: boolean }>('/users/check-username', {
        params: { username },
      });
      return Boolean(response.data?.available);
    } catch {
      return false;
    }
  },

  /**
   * Fetch datasets created by the authenticated user
   */
  async getMyDatasets(params: { page?: number; limit?: number } = {}): Promise<PaginatedResponse<Dataset>> {
    try {
      const response = await api.get<any>('/users/me/datasets', { params });
      const rawData = response.data;
      const datasetContainer = rawData?.datasets ?? rawData;
      const rawList = Array.isArray(datasetContainer)
        ? datasetContainer
        : datasetContainer?.data || [];
      const datasets = rawList.map(normalizeDataset);
      const page = datasetContainer?.page ?? (params.page || 1);
      const limit = datasetContainer?.limit ?? (params.limit || 10);
      const total = datasetContainer?.total ?? rawData?.stats?.total ?? datasets.length;
      const totalPages = datasetContainer?.totalPages ?? (Math.ceil(total / limit) || 1);
      return {
        data: datasets,
        pagination: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
        },
      };
    } catch {
      return { data: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false } };
    }
  },

  /**
   * Fetch archived (soft-deleted) datasets owned by the user
   */
  async getMyArchived(params: { page?: number; limit?: number } = {}): Promise<PaginatedResponse<Dataset>> {
    try {
      const response = await api.get<any>('/users/me/archived', { params });
      const rawData = response.data;
      const rawList = Array.isArray(rawData) ? rawData : rawData?.data || [];
      const datasets = rawList.map(normalizeDataset);
      const page = rawData?.page ?? (params.page || 1);
      const limit = rawData?.limit ?? (params.limit || 10);
      const total = rawData?.total ?? datasets.length;
      return {
        data: datasets,
        pagination: {
          total,
          page,
          limit,
          totalPages: rawData?.totalPages ?? (Math.ceil(total / limit) || 1),
          hasNextPage: page < (rawData?.totalPages ?? Math.ceil(total / limit)),
        },
      };
    } catch {
      return { data: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false } };
    }
  },

  /**
   * Fetch public user profile and their published datasets by UUID or username
   */
  async getUserProfile(idOrUsername: string): Promise<{ user: User; datasets: PaginatedResponse<Dataset> }> {
    const response = await api.get<any>(`/users/${idOrUsername}`);
    const userData = response.data.user || response.data;
    const rawDatasets = response.data.datasets?.data || response.data.datasets || [];
    const datasets = Array.isArray(rawDatasets) ? rawDatasets.map(normalizeDataset) : [];

    return {
      user: {
        id: userData.id,
        name: userData.name || 'Contributor',
        username: userData.username || '',
        email: userData.email || '',
        avatarUrl: userData.avatarUrl || null,
        bio: userData.bio || null,
        datasetsCount: userData.datasetsCount ?? datasets.length,
        downloadsReceived: userData.downloadsReceived ?? 0,
        upvotesReceived: userData.upvotesReceived ?? 0,
        createdAt: userData.createdAt || new Date().toISOString(),
      },
      datasets: {
        data: datasets,
        pagination: {
          total: response.data.datasets?.total ?? datasets.length,
          page: response.data.datasets?.page ?? 1,
          limit: response.data.datasets?.limit ?? 10,
          totalPages: response.data.datasets?.totalPages ?? 1,
          hasNextPage: false,
        },
      },
    };
  },

  /**
   * Upload user avatar
   */
  async uploadAvatar(formData: FormData): Promise<{ avatarUrl: string }> {
    const response = await api.post<any>('/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Delete user account & cascade cleanup
   */
  async deleteAccount(): Promise<void> {
    await api.delete('/users/me');
  },

  /**
   * Silent token refresh
   */
  async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken?: string }> {
    const response = await api.post<{ accessToken: string; refreshToken?: string }>(
      '/auth/refresh',
      { refreshToken }
    );
    return response.data;
  },

  /**
   * Exchange Google OAuth token / auth code with backend
   */
  async exchangeOAuthToken(payload: { idToken?: string; code?: string }): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/google/mobile', payload);
    return response.data;
  },

  /**
   * Update profile information
   */
  async updateProfile(payload: { name?: string; bio?: string; username?: string; termsAccepted?: boolean }): Promise<User> {
    const response = await api.put<{ user: User }>('/users/me', payload);
    return response.data.user;
  },

  /**
   * Invalidate server session & logout
   */
  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch {
      // Continue even if server-side revocation fails
    }
  },

  /**
   * Demo / Guest login for testing & reviewer evaluation
   */
  createDemoUser(): AuthResponse {
    return {
      user: {
        id: 'demo-user-kh-001',
        name: 'Dara Chan',
        username: 'darachan_kh',
        email: 'dara.chan@example.com',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
        bio: 'Open Data Enthusiast & Data Science Researcher at AUPP Phnom Penh.',
        role: 'contributor',
        termsAccepted: true,
        createdAt: new Date().toISOString(),
        datasetsCount: 4,
        downloadsReceived: 1280,
        upvotesReceived: 95,
      },
      accessToken: 'demo_access_token_kh_datahub',
      refreshToken: 'demo_refresh_token_kh_datahub',
    };
  },
};

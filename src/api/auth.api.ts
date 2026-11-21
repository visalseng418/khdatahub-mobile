import { api } from './client';
import { AuthResponse, User } from '@/types';

export const authApi = {
  /**
   * Fetch current authenticated user's profile
   */
  async getMe(): Promise<User> {
    const response = await api.get<{ user: User }>('/users/me');
    return response.data.user;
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

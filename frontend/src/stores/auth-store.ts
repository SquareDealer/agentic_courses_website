import { create } from 'zustand';

import * as api from '../lib/api';
import { ApiError } from '../lib/api';
import type { User } from '../types';

type AuthState = {
  user: User | null;
  isLoading: boolean;
  error: string | null;
};

type AuthActions = {
  fetchMe: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  reset: () => void;
};

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
  user: null,
  isLoading: true,
  error: null,

  async fetchMe() {
    set({ isLoading: true, error: null });

    try {
      const user = await api.getMe();
      set({ user, isLoading: false });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({ user: null, isLoading: false });
      } else {
        set({ user: null, isLoading: false, error: 'Failed to fetch user' });
      }
    }
  },

  async login(email: string, password: string) {
    set({ isLoading: true, error: null });

    try {
      const user = await api.login(email, password);
      set({ user, isLoading: false });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Login failed';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  async register(email: string, password: string) {
    set({ isLoading: true, error: null });

    try {
      await api.register(email, password);
      // Auto-login after registration
      const user = await api.login(email, password);
      set({ user, isLoading: false });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Registration failed';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  async logout() {
    try {
      await api.logout();
    } finally {
      set({ user: null, isLoading: false, error: null });
    }
  },

  reset() {
    set({ user: null, isLoading: false, error: null });
  },
}));

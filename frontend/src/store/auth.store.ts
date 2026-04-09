import { create } from 'zustand';
import api from '@/lib/api';

interface User {
  id: number;
  name: string;
  name_bn: string | null;
  email: string;
  role: 'admin' | 'teacher' | 'student' | 'parent' | 'staff';
  phone: string | null;
  avatar: string | null;
}

interface AuthState {
  user: User | null;
  profile: any | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  isAuthenticated: false,
  isLoading: false,

  hydrate: () => {
    if (typeof window === 'undefined') return;
    try {
      const userStr = localStorage.getItem('user');
      const token   = localStorage.getItem('accessToken');
      if (userStr && token) {
        const user = JSON.parse(userStr);
        set({ user, isAuthenticated: true });
      }
    } catch {
      // ignore parse errors
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const { user, profile, accessToken, refreshToken } = data.data;

      localStorage.setItem('accessToken',  accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));

      set({ user, profile, isAuthenticated: true, isLoading: false });
    } catch (err: any) {
      set({ isLoading: false });
      throw new Error(err.response?.data?.message || 'Login failed');
    }
  },

  logout: async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      await api.post('/auth/logout', { refreshToken });
    } catch { /* ignore */ }

    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    set({ user: null, profile: null, isAuthenticated: false });
  },
}));

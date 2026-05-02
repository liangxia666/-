import { create } from 'zustand';
import request from '../api/request';

interface UserInfo {
  id: number;
  nickname: string;
  avatar: string;
  phone?: string;
  role?: number;
}

interface AuthState {
  token: string | null;
  userInfo: UserInfo | null;
  isLoading: boolean;
  setToken: (token: string) => void;
  clearToken: () => void;
  fetchUserInfo: () => Promise<void>;
  updateUserInfo: (info: Partial<UserInfo>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('token'),
  userInfo: null,
  isLoading: false,
  setToken: (token) => {
    localStorage.setItem('token', token);
    set({ token });
  },
  clearToken: () => {
    localStorage.removeItem('token');
    set({ token: null, userInfo: null });
  },
  fetchUserInfo: async () => {
    set({ isLoading: true });
    try {
      const res = await request.get('/user/me');
      if (res) {
        set({ userInfo: res as any });
      }
    } catch (error) {
      console.error('Failed to fetch user info', error);
    } finally {
      set({ isLoading: false });
    }
  },
  updateUserInfo: (info) => {
    set((state) => ({
      userInfo: state.userInfo ? { ...state.userInfo, ...info } : null
    }));
  },
}));

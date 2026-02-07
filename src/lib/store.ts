import { create } from "zustand";
import type { Profile } from "./types";

interface AuthState {
  user: Profile | null;
  isAuthenticated: boolean;
  setUser: (user: Profile | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));

interface UIState {
  isMuted: boolean;
  showComments: boolean;
  activeVideoId: string | null;
  toggleMute: () => void;
  setShowComments: (show: boolean) => void;
  setActiveVideoId: (id: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMuted: true,
  showComments: false,
  activeVideoId: null,
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setShowComments: (show) => set({ showComments: show }),
  setActiveVideoId: (id) => set({ activeVideoId: id }),
}));

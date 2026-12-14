"use client";

import { create } from "zustand";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "editor" | "admin";
  preferences: {
    language: "en" | "ta" | "hi";
    homeCity: string | null;
    homeCoordinates: [number, number] | null;
    dietary: "none" | "veg" | "jain" | "halal" | "vegan";
    wheelchairAccessible: boolean;
  };
  wishlistPlaceIds: string[];
}

interface AppState {
  user: AuthUser | null;
  accessToken: string | null;
  csrfToken: string | null;
  compareSlugs: string[];
  darkMode: boolean;
  homeCity: string;
  setSession: (user: AuthUser | null, accessToken: string | null, csrfToken?: string | null) => void;
  toggleCompareSlug: (slug: string) => void;
  clearCompare: () => void;
  toggleDarkMode: () => void;
  setHomeCity: (city: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  accessToken: null,
  csrfToken: null,
  compareSlugs: [],
  darkMode: false,
  homeCity: "Bengaluru",
  setSession: (user, accessToken, csrfToken = null) =>
    set({ user, accessToken, csrfToken }),
  toggleCompareSlug: (slug) =>
    set((state) => {
      if (state.compareSlugs.includes(slug)) {
        return { compareSlugs: state.compareSlugs.filter((s) => s !== slug) };
      }
      if (state.compareSlugs.length >= 4) {
        return { compareSlugs: [...state.compareSlugs.slice(1), slug] };
      }
      return { compareSlugs: [...state.compareSlugs, slug] };
    }),
  clearCompare: () => set({ compareSlugs: [] }),
  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next);
      }
      return { darkMode: next };
    }),
  setHomeCity: (homeCity) => set({ homeCity }),
}));

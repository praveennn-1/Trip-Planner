"use client";
import { create } from "zustand";
export const useAppStore = create((set) => ({
    user: null,
    accessToken: null,
    csrfToken: null,
    compareSlugs: [],
    darkMode: false,
    homeCity: "Bengaluru",
    setSession: (user, accessToken, csrfToken = null) => set({ user, accessToken, csrfToken }),
    toggleCompareSlug: (slug) => set((state) => {
        if (state.compareSlugs.includes(slug)) {
            return { compareSlugs: state.compareSlugs.filter((s) => s !== slug) };
        }
        if (state.compareSlugs.length >= 4) {
            return { compareSlugs: [...state.compareSlugs.slice(1), slug] };
        }
        return { compareSlugs: [...state.compareSlugs, slug] };
    }),
    clearCompare: () => set({ compareSlugs: [] }),
    toggleDarkMode: () => set((state) => {
        const next = !state.darkMode;
        if (typeof document !== "undefined") {
            document.documentElement.classList.toggle("dark", next);
        }
        return { darkMode: next };
    }),
    setHomeCity: (homeCity) => set({ homeCity }),
}));

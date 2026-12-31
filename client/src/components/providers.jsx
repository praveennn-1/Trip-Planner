"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getApiBaseUrl } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
export function AppProviders({ children }) {
    const { accessToken, setSession } = useAppStore();
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 60_000,
                retry: 1,
            },
        },
    }));
    // Silent session restoration via httpOnly refresh cookie + CSRF token
    useEffect(() => {
        if (accessToken)
            return;
        const base = getApiBaseUrl();
        fetch(`${base}/auth/csrf`, { credentials: "include" })
            .then((r) => (r.ok ? r.json() : null))
            .then((csrfData) => {
            if (!csrfData?.csrfToken)
                return null;
            return fetch(`${base}/auth/refresh`, {
                method: "POST",
                credentials: "include",
                headers: { "x-csrf-token": csrfData.csrfToken },
            }).then(async (res) => {
                if (!res.ok)
                    return null;
                const data = (await res.json());
                if (data.user && data.accessToken) {
                    setSession(data.user, data.accessToken, csrfData.csrfToken);
                }
                return null;
            });
        })
            .catch(() => undefined);
    }, [accessToken, setSession]);
    // Register Workbox PWA Service Worker in production
    useEffect(() => {
        if (typeof window !== "undefined" && "serviceWorker" in navigator) {
            import("workbox-window")
                .then(({ Workbox }) => {
                if (process.env.NODE_ENV === "production") {
                    const wb = new Workbox("/sw.js");
                    wb.register().catch(() => undefined);
                }
            })
                .catch(() => undefined);
        }
    }, []);
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

"use client";

import { useState } from "react";
import { Lock, Mail } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { useAppStore, type AuthUser } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAppStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: AuthUser; accessToken: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSession(res.user, res.accessToken);
      router.push(res.user.role === "admin" || res.user.role === "editor" ? "/admin" : "/account");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <Card>
        <div className="wayfind-ink-band border-b-2 border-border p-6">
          <h1 className="text-2xl font-bold tracking-tight text-hero-muted">
            Sign in to GoIndia
          </h1>
          <p className="mt-1 text-xs text-hero-muted/85">
            Plan India Smarter — open your saved India trips, wishlists, and travel preferences.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-6">
          {error && (
            <div
              role="alert"
              className="border-2 border-destructive-border bg-destructive-surface px-3 py-2 text-xs font-medium text-destructive-text"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="mb-1 block text-xs font-bold">
              Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1 block text-xs font-bold">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="pl-10"
              />
            </div>
          </div>

          <Button type="submit" size="lg" disabled={loading} className="w-full">
            {loading ? "Signing in..." : "Login"}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            New here?{" "}
            <Link
              href="/register"
              className="font-bold text-link underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Create an account
            </Link>
          </p>
        </form>
      </Card>
    </main>
  );
}

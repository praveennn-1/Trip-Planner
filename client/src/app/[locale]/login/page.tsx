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
      <Card className="overflow-hidden">
        <div className="navy-hero-gradient border-b border-[#ADC7E9]/15 p-6 text-center text-[#D8E6F7]">
          <h1 className="text-2xl font-extrabold text-[#ADC7E9]">Welcome Back</h1>
          <p className="mt-1 text-xs text-[#ADC7E9]/80">
            Your saved India trips and wishlists are waiting
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-6">
          {error && (
            <div role="alert" className="rounded-2xl border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="mb-1 block text-xs font-semibold">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-text-secondary" />
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@bharatyatra.in"
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1 block text-xs font-semibold">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-text-secondary" />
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

          <div className="flex flex-wrap justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setEmail("traveler@bharatyatra.example");
                setPassword("Traveler123!");
              }}
              className="font-semibold text-brand-teal hover:underline"
            >
              Fill demo traveler
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@bharatyatra.example");
                setPassword("Admin123!");
              }}
              className="font-semibold text-brand-saffron hover:underline"
            >
              Fill demo admin
            </button>
          </div>

          <Button type="submit" size="lg" disabled={loading} className="w-full">
            {loading ? "Signing in..." : "Login"}
          </Button>

          <p className="text-center text-xs text-text-secondary">
            New here?{" "}
            <Link href="/register" className="font-bold text-brand-saffron underline">
              Create an account
            </Link>
          </p>
        </form>
      </Card>
    </main>
  );
}
